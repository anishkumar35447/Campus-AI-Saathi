import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Menu,
  Moon,
  Sparkles,
  Sun,
  AlertCircle,
} from 'lucide-react';
import { t } from '../i18n/translations';

const LANGUAGE_OPTIONS = [
  { id: 'en', label: 'EN' },
  { id: 'hi', label: 'हिंदी' },
  { id: 'bilingual', label: 'Hinglish' },
];

export function Header({
  language,
  onLanguageChange,
  activeView,
  onViewChange,
  theme,
  onToggleTheme,
  onOpenShortcuts,
  onToggleMobileMenu,
  isMobileMenuOpen,
  apiStatus,
}) {
  return (
    <header className="app-header">
      <div className="header-brand-wrap">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-label={isMobileMenuOpen ? 'Close study panel' : 'Open study panel'}
          aria-expanded={isMobileMenuOpen}
        >
          <Menu size={18} aria-hidden="true" />
        </button>

        <div className="brand-mark" aria-hidden="true">
          <GraduationCap size={21} />
        </div>

        <div className="brand-title-group">
          <h1 className="brand-title">
            <span>{t(language, 'appName')}</span>
            {apiStatus && (
              <span
                className={`status-pill ${apiStatus.configured ? 'ready' : 'warn'}`}
                title={
                  apiStatus.configured
                    ? `Model: ${apiStatus.model}`
                    : t(language, 'apiUnconfiguredHint')
                }
              >
                {apiStatus.configured ? (
                  <CheckCircle2 size={13} aria-hidden="true" />
                ) : (
                  <AlertCircle size={13} aria-hidden="true" />
                )}
                <span className="status-pill-text">
                  {apiStatus.configured
                    ? t(language, 'apiStatusReady')
                    : t(language, 'apiStatusUnconfigured')}
                </span>
              </span>
            )}
          </h1>
          <p className="brand-subtitle">{t(language, 'tagline')}</p>
        </div>
      </div>

      <div className="header-controls">
        <nav aria-label="Workspace views" className="segmented-group">
          <button
            type="button"
            className="segmented-btn"
            aria-pressed={activeView === 'tutor'}
            onClick={() => onViewChange('tutor')}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>{t(language, 'navTutor')}</span>
          </button>
          <button
            type="button"
            className="segmented-btn"
            aria-pressed={activeView === 'quiz'}
            onClick={() => onViewChange('quiz')}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{t(language, 'navQuiz')}</span>
          </button>
        </nav>

        <div className="segmented-group" role="group" aria-label={t(language, 'languageLabel')}>
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="segmented-btn"
              aria-pressed={language === opt.id}
              onClick={() => onLanguageChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? t(language, 'themeLight') : t(language, 'themeDark')}
          title={theme === 'dark' ? t(language, 'themeLight') : t(language, 'themeDark')}
        >
          {theme === 'dark' ? (
            <Sun size={17} aria-hidden="true" />
          ) : (
            <Moon size={17} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenShortcuts}
          aria-label={t(language, 'shortcutsTitle')}
          title={`${t(language, 'shortcutsTitle')} (?)`}
        >
          <HelpCircle size={17} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
