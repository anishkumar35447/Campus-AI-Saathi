import { useRef, useState } from 'react';
import {
  FileText,
  FolderPlus,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  UserCheck,
  X,
  BrainCircuit,
} from 'lucide-react';
import { SAMPLE_STUDY_PACKS } from '../data/sampleStudyPacks';
import { t } from '../i18n/translations';

export function Sidebar({
  isOpen,
  onCloseMobile,
  language,
  profile,
  onOpenProfileModal,
  documents,
  isUploadingPdf,
  onUploadPdf,
  onLoadSamplePack,
  onRemoveDocument,
  activeTopic,
  messageCount,
  onClearSession,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelected = async (file) => {
    if (!file) return;
    await onUploadPdf(file);
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await handleFileSelected(file);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`study-sidebar ${isOpen ? 'open' : ''}`}
        aria-label="Study context and documents"
      >
        <div className="mobile-drawer-header">
          <strong>{t(language, 'appName')}</strong>
          <button
            type="button"
            className="icon-btn"
            style={{ minWidth: 34, minHeight: 34 }}
            onClick={onCloseMobile}
            aria-label="Close study panel"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Study Profile Card */}
        <section className="sidebar-card" aria-labelledby="profile-heading">
          <div className="sidebar-card-header">
            <h2 id="profile-heading" className="sidebar-card-title">
              <UserCheck size={15} aria-hidden="true" />
              <span>{t(language, 'studyProfile')}</span>
            </h2>
            <button
              type="button"
              className="text-link-btn"
              onClick={onOpenProfileModal}
            >
              {t(language, 'customize')}
            </button>
          </div>
          <div className="profile-tags">
            <span className="meta-chip">{profile.major}</span>
            <span className="meta-chip">{profile.year}</span>
            <span className="meta-chip">{profile.goal}</span>
          </div>
        </section>

        {/* PDF Upload & Grounded Library */}
        <section className="sidebar-card" aria-labelledby="docs-heading">
          <div className="sidebar-card-header">
            <h2 id="docs-heading" className="sidebar-card-title">
              <FileText size={15} aria-hidden="true" />
              <span>{t(language, 'documentsTitle')}</span>
            </h2>
          </div>

          <div
            className={`upload-dropzone ${isDragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              aria-label={t(language, 'uploadPdf')}
              onChange={(e) => {
                const file = e.target.files?.[0];
                handleFileSelected(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="primary-btn"
              disabled={isUploadingPdf}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploadingPdf ? (
                <>
                  <Loader2 size={16} aria-hidden="true" />
                  <span>{t(language, 'uploadingPdf')}</span>
                </>
              ) : (
                <>
                  <FolderPlus size={16} aria-hidden="true" />
                  <span>{t(language, 'uploadPdf')}</span>
                </>
              )}
            </button>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {t(language, 'uploadHint')}
            </span>
          </div>

          {documents.length === 0 ? (
            <p
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                margin: '10px 0 4px',
              }}
            >
              {t(language, 'noDocsYet')}
            </p>
          ) : (
            <div className="doc-list" aria-label="Loaded study documents">
              {documents.map((doc) => (
                <div key={doc.docId} className="doc-item">
                  <div className="doc-item-info">
                    <p className="doc-item-name" title={doc.docName}>
                      {doc.docName}
                    </p>
                    <p className="doc-item-meta">
                      {doc.pageCount} pages · {doc.chunkCount} chunks
                    </p>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ minWidth: 32, minHeight: 32, padding: 0 }}
                    aria-label={`Remove ${doc.docName}`}
                    onClick={() => onRemoveDocument(doc.docId)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="sample-pack-list">
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginTop: 4,
              }}
            >
              {t(language, 'samplePacksTitle')}
            </span>
            {SAMPLE_STUDY_PACKS.map((pack) => {
              const alreadyLoaded = documents.some((d) => d.docId === pack.docId);
              return (
                <button
                  key={pack.docId}
                  type="button"
                  className="sample-pack-btn"
                  disabled={alreadyLoaded}
                  onClick={() => onLoadSamplePack(pack)}
                >
                  <span>{pack.label}</span>
                  <span style={{ color: 'var(--accent-primary)', fontSize: '0.74rem' }}>
                    {alreadyLoaded ? 'Loaded' : <Plus size={14} aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Session Memory Card */}
        <section className="sidebar-card" aria-labelledby="memory-heading">
          <div className="sidebar-card-header">
            <h2 id="memory-heading" className="sidebar-card-title">
              <BrainCircuit size={15} aria-hidden="true" />
              <span>{t(language, 'sessionMemory')}</span>
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.8rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>{t(language, 'activeTopic')}: </span>
              <strong>{activeTopic || '—'}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                {messageCount} {t(language, 'turnsCount')}
              </span>
              <button
                type="button"
                className="secondary-btn"
                style={{ minHeight: 32, padding: '4px 10px', fontSize: '0.78rem' }}
                disabled={messageCount === 0}
                onClick={onClearSession}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>{t(language, 'clearSession')}</span>
              </button>
            </div>
          </div>
        </section>
      </aside>
    </>
  );
}
