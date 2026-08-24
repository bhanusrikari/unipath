import React, { createContext, useContext, useEffect, useState } from 'react';
import translations from './translations';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('unipath_lang') || 'en');

  useEffect(() => {
    localStorage.setItem('unipath_lang', lang);
  }, [lang]);

  const t = translations[lang] || translations.en;
  const available = Object.keys(translations).map((code) => ({
    code,
    name: translations[code].langName,
  }));

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, available }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
