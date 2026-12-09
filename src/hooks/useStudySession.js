import { useCallback, useEffect, useMemo, useState } from 'react';

const SESSION_KEY = 'campus-saathi-session-v1';

const DEFAULT_PROFILE = {
  major: 'Computer Science',
  year: '2nd Year',
  goal: 'Understand Concepts',
};

function loadInitialSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function useStudySession() {
  const saved = useMemo(() => loadInitialSession(), []);

  const [language, setLanguage] = useState(saved?.language || 'en');
  const [mode, setMode] = useState(saved?.mode || 'tutor');
  const [messages, setMessages] = useState(Array.isArray(saved?.messages) ? saved.messages : []);
  const [documents, setDocuments] = useState(Array.isArray(saved?.documents) ? saved.documents : []);
  const [activeTopic, setActiveTopic] = useState(saved?.activeTopic || '');
  const [profile, setProfile] = useState(saved?.profile || DEFAULT_PROFILE);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          language,
          mode,
          messages: messages.slice(-24),
          documents,
          activeTopic,
          profile,
        }),
      );
    } catch {
      // Ignore sessionStorage quota issues on very large documents
    }
  }, [language, mode, messages, documents, activeTopic, profile]);

  const allChunks = useMemo(
    () => documents.flatMap((doc) => doc.chunks || []),
    [documents],
  );

  const addDocument = useCallback((doc) => {
    setDocuments((prev) => {
      if (prev.some((d) => d.docId === doc.docId || d.docName === doc.docName)) {
        return prev;
      }
      return [...prev, doc];
    });
  }, []);

  const removeDocument = useCallback((docId) => {
    setDocuments((prev) => prev.filter((d) => d.docId !== docId));
  }, []);

  const clearSession = useCallback(() => {
    setMessages([]);
    setActiveTopic('');
  }, []);

  return {
    language,
    setLanguage,
    mode,
    setMode,
    messages,
    setMessages,
    documents,
    allChunks,
    addDocument,
    removeDocument,
    activeTopic,
    setActiveTopic,
    profile,
    setProfile,
    clearSession,
  };
}
