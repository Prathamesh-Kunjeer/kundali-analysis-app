import React from 'react';
import { useLanguage } from '../context/LanguageContext';

interface LanguageToggleProps {
  compact?: boolean;
}

export default function LanguageToggle({ compact = false }: LanguageToggleProps) {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={`lang-toggle ${compact ? 'lang-toggle--compact' : ''}`}
      role="group"
      aria-label="Language switcher"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`lang-btn ${language === 'en' ? 'active' : ''}`}
        aria-pressed={language === 'en'}
        title="Switch to English"
      >
        {compact ? 'EN' : 'English'}
      </button>

      <button
        type="button"
        onClick={() => setLanguage('mr')}
        className={`lang-btn lang-btn--mr ${language === 'mr' ? 'active' : ''}`}
        aria-pressed={language === 'mr'}
        title="मराठीमध्ये बदला"
      >
        मराठी
      </button>
    </div>
  );
}
