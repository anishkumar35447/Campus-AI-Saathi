import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createSpeechRecognizer,
  isSttSupported,
  isTtsSupported,
  speakText,
  stopSpeaking,
} from '../services/speechService';

export function useSpeech({ language, onTranscriptComplete }) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speechRate, setSpeechRate] = useState(1);
  const [voiceError, setVoiceError] = useState('');

  const recognizerRef = useRef(null);
  const sttSupported = isSttSupported();
  const ttsSupported = isTtsSupported();

  const stopListening = useCallback(() => {
    if (recognizerRef.current) {
      try {
        recognizerRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognizerRef.current = null;
    }
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    setVoiceError('');
    if (!sttSupported) {
      setVoiceError('Voice input requires a browser with Web Speech API (Chrome or Edge).');
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    try {
      const recognitionLang = language === 'hi' ? 'hi-IN' : 'en-IN';
      let latestText = '';
      const recognizer = createSpeechRecognizer({
        lang: recognitionLang,
        onResult: (text, isFinal) => {
          latestText = text;
          setInterimTranscript(text);
          if (isFinal && text) {
            onTranscriptComplete?.(text);
            setInterimTranscript('');
          }
        },
        onError: (errCode) => {
          if (errCode === 'not-allowed') {
            setVoiceError('Microphone permission denied. Enable mic access in browser settings.');
          } else if (errCode !== 'aborted' && errCode !== 'no-speech') {
            setVoiceError(`Voice recognition issue (${errCode}). Please try again.`);
          }
          setIsListening(false);
          setInterimTranscript('');
        },
        onEnd: () => {
          setIsListening(false);
          if (latestText) {
            setInterimTranscript('');
          }
        },
      });
      recognizerRef.current = recognizer;
      setIsListening(true);
      recognizer.start();
    } catch (err) {
      setVoiceError(err?.message || 'Could not start voice input.');
      setIsListening(false);
    }
  }, [isListening, language, onTranscriptComplete, stopListening, sttSupported]);

  const speakMessage = useCallback(
    (messageId, text) => {
      setVoiceError('');
      if (!ttsSupported) {
        setVoiceError('Spoken responses are not supported in this browser.');
        return;
      }
      if (speakingMessageId === messageId) {
        stopSpeaking();
        setSpeakingMessageId(null);
        return;
      }
      speakText({
        text,
        preferredLang: language,
        rate: speechRate,
        onStart: () => setSpeakingMessageId(messageId),
        onEnd: () => setSpeakingMessageId(null),
        onError: (msg) => {
          setSpeakingMessageId(null);
          setVoiceError(msg);
        },
      });
    },
    [language, speakingMessageId, speechRate, ttsSupported],
  );

  const stopAudio = useCallback(() => {
    stopSpeaking();
    setSpeakingMessageId(null);
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening]);

  return {
    sttSupported,
    ttsSupported,
    isListening,
    interimTranscript,
    speakingMessageId,
    autoSpeak,
    setAutoSpeak,
    speechRate,
    setSpeechRate,
    voiceError,
    setVoiceError,
    toggleListening,
    speakMessage,
    stopAudio,
  };
}
