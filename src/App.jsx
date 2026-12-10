import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatWorkspace } from './components/ChatWorkspace';
import { ErrorBanner } from './components/ErrorBanner';
import { Header } from './components/Header';
import { QuizLab } from './components/QuizLab';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Sidebar } from './components/Sidebar';
import { SourceDrawer } from './components/SourceDrawer';
import { StudyProfileModal } from './components/StudyProfileModal';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useSpeech } from './hooks/useSpeech';
import { useStudySession } from './hooks/useStudySession';
import { useTheme } from './hooks/useTheme';
import { t } from './i18n/translations';
import { fetchHealth, sendChatMessage, uploadPdfFile } from './services/apiClient';

const LANGUAGE_CYCLE = ['en', 'hi', 'bilingual'];

function formatTimeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Root workspace shell connecting multilingual Tutor Chat, Voice I/O, PDF RAG, and Quiz Lab.
 */
export default function App() {
  const { theme, toggleTheme } = useTheme();
  const session = useStudySession();

  const [activeView, setActiveView] = useState('tutor');
  const [inputText, setInputText] = useState('');
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [apiStatus, setApiStatus] = useState(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [inspectedSource, setInspectedSource] = useState(null);
  const [quizSeedTopic, setQuizSeedTopic] = useState('');

  const chatAbortRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((data) => {
        if (active) setApiStatus(data);
      })
      .catch(() => {
        if (active) setApiStatus({ configured: false, model: 'offline' });
      });
    return () => {
      active = false;
    };
  }, []);

  const speech = useSpeech({
    language: session.language,
    onTranscriptComplete: (transcript) => {
      setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    },
  });

  const handleSendMessage = useCallback(
    async (rawPrompt) => {
      const prompt = rawPrompt.trim();
      if (!prompt || isLoadingChat) return;

      setErrorMsg('');
      speech.setVoiceError('');

      const userMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: prompt,
        timestamp: formatTimeNow(),
      };

      const historyPayload = session.messages.slice(-12).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      session.setMessages((prev) => [...prev, userMessage]);
      setInputText('');
      setIsLoadingChat(true);

      const controller = new AbortController();
      chatAbortRef.current = controller;

      try {
        const result = await sendChatMessage(
          {
            message: prompt,
            language: session.language,
            mode: session.mode,
            history: historyPayload,
            chunks: session.allChunks.slice(0, 250),
            profile: session.profile,
          },
          controller.signal,
        );

        const aiMessage = {
          id: `m-${Date.now()}`,
          role: 'model',
          text: result.answer,
          followUps: result.followUps,
          sources: result.sources,
          detectedTopic: result.detectedTopic,
          timestamp: formatTimeNow(),
        };

        session.setMessages((prev) => [...prev, aiMessage]);
        if (result.detectedTopic) {
          session.setActiveTopic(result.detectedTopic);
        }

        if (speech.autoSpeak) {
          speech.speakMessage(aiMessage.id, aiMessage.text);
        }
      } catch (err) {
        if (err?.code !== 'ABORTED') {
          setErrorMsg(err?.message || 'Unable to reach Campus Saathi AI+.');
        }
      } finally {
        setIsLoadingChat(false);
        chatAbortRef.current = null;
      }
    },
    [isLoadingChat, session, speech],
  );

  const handleStopGenerating = useCallback(() => {
    chatAbortRef.current?.abort();
    setIsLoadingChat(false);
  }, []);

  const registerStudyDocument = useCallback(
    (doc) => {
      session.addDocument(doc);
      if (session.documents.length === 0) {
        session.setMode('document');
      }
      setIsMobileMenuOpen(false);
    },
    [session],
  );

  const handleUploadPdf = useCallback(
    async (file) => {
      setErrorMsg('');
      setIsUploadingPdf(true);
      try {
        const result = await uploadPdfFile(file);
        registerStudyDocument(result.document);
      } catch (err) {
        setErrorMsg(err?.message || 'Failed to process PDF.');
      } finally {
        setIsUploadingPdf(false);
      }
    },
    [registerStudyDocument],
  );

  const handleLoadSamplePack = useCallback(
    (pack) => {
      setErrorMsg('');
      registerStudyDocument(pack);
    },
    [registerStudyDocument],
  );

  const handleQuizFromTopic = useCallback((topic) => {
    setQuizSeedTopic(topic);
    setActiveView('quiz');
  }, []);

  const handleExplainWeakTopics = useCallback(
    (missedItems, quizTopic) => {
      const summaryList = missedItems
        .map((m, i) => `${i + 1}. ${m.question}`)
        .join('\n');
      const prompt =
        session.language === 'hi'
          ? `मैंने "${quizTopic}" क्विज़ में नीचे दिए गए प्रश्नों में गलती की। कृपया इन अवधारणाओं को सरल उदाहरणों सहित फिर से समझाएं:\n${summaryList}`
          : `I missed these questions in my "${quizTopic}" quiz. Please explain the underlying concepts clearly with examples:\n${summaryList}`;
      setActiveView('tutor');
      handleSendMessage(prompt);
    },
    [handleSendMessage, session.language],
  );

  useKeyboardShortcuts({
    onToggleMic: speech.toggleListening,
    onCycleLanguage: () => {
      const idx = LANGUAGE_CYCLE.indexOf(session.language);
      session.setLanguage(LANGUAGE_CYCLE[(idx + 1) % LANGUAGE_CYCLE.length]);
    },
    onToggleTheme: toggleTheme,
    onSwitchView: (view) => setActiveView(view),
    onOpenShortcuts: () => setIsShortcutsOpen(true),
    onEscape: () => {
      setInspectedSource(null);
      setIsProfileModalOpen(false);
      setIsShortcutsOpen(false);
      setIsMobileMenuOpen(false);
    },
  });

  const combinedBannerMessage = errorMsg || speech.voiceError;

  return (
    <div className="app-shell">
      <div className="ambient-canvas" aria-hidden="true">
        <span className="grid-overlay" />
        <span className="aurora-orb orb-1" />
        <span className="aurora-orb orb-2" />
        <span className="aurora-orb orb-3" />
      </div>

      <a href="#main-workspace" className="skip-link">
        {t(session.language, 'skipToMain')}
      </a>

      <Header
        language={session.language}
        onLanguageChange={session.setLanguage}
        activeView={activeView}
        onViewChange={setActiveView}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
        isMobileMenuOpen={isMobileMenuOpen}
        apiStatus={apiStatus}
      />

      <div className="workspace-body">
        <Sidebar
          isOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          language={session.language}
          profile={session.profile}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          documents={session.documents}
          isUploadingPdf={isUploadingPdf}
          onUploadPdf={handleUploadPdf}
          onLoadSamplePack={handleLoadSamplePack}
          onRemoveDocument={session.removeDocument}
          activeTopic={session.activeTopic}
          messageCount={session.messages.length}
          onClearSession={() => {
            speech.stopAudio();
            session.clearSession();
          }}
        />

        <main id="main-workspace" className="main-workspace" tabIndex={-1}>
          {apiStatus && !apiStatus.configured && !combinedBannerMessage && (
            <ErrorBanner
              variant="info"
              message={t(session.language, 'apiUnconfiguredHint')}
            />
          )}

          {combinedBannerMessage && (
            <ErrorBanner
              message={combinedBannerMessage}
              onDismiss={() => {
                setErrorMsg('');
                speech.setVoiceError('');
              }}
            />
          )}

          {activeView === 'tutor' ? (
            <ChatWorkspace
              language={session.language}
              mode={session.mode}
              onModeChange={session.setMode}
              messages={session.messages}
              inputText={inputText}
              onInputChange={setInputText}
              onSendMessage={handleSendMessage}
              onStopGenerating={handleStopGenerating}
              isLoading={isLoadingChat}
              speech={speech}
              onSelectSource={setInspectedSource}
              onQuizFromTopic={handleQuizFromTopic}
              documentCount={session.documents.length}
            />
          ) : (
            <QuizLab
              language={session.language}
              chunks={session.allChunks}
              documents={session.documents}
              profile={session.profile}
              initialTopic={quizSeedTopic || session.activeTopic}
              onExplainWeakTopics={handleExplainWeakTopics}
              onError={setErrorMsg}
            />
          )}
        </main>
      </div>

      <SourceDrawer
        source={inspectedSource}
        onClose={() => setInspectedSource(null)}
        onAskAboutSource={(source) => {
          setActiveView('tutor');
          setInputText(`Explain the key concept from ${source.docName} Page ${source.page} in simple terms.`);
        }}
      />

      <StudyProfileModal
        isOpen={isProfileModalOpen}
        profile={session.profile}
        onSave={session.setProfile}
        onClose={() => setIsProfileModalOpen(false)}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </div>
  );
}
