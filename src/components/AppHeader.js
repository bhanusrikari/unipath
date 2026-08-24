import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';

export default function AppHeader({ gpsEnabled, onToggleGps, gpsStatus }) {
  const { lang, setLang, t, available } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="up-card up-header-card shadow-lg mb-4">
      <div className="card-body py-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-3 flex-grow-1" style={{ minWidth: 0 }}>
            <div className="up-logo-badge">🧭</div>
            <div style={{ minWidth: 0 }}>
              <h1 className="up-title mb-0">{t.appTitle}</h1>
              <p className="up-subtitle mb-0">{t.appSubtitle}</p>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap justify-content-center">
            <button
              onClick={onToggleGps}
              className={`up-pill-btn ${gpsEnabled ? 'up-pill-btn--active' : ''}`}
              aria-pressed={gpsEnabled}
              title={t.liveLocation}
            >
              {gpsEnabled ? '📡' : '📍'} {t.liveLocation}
              {gpsEnabled && gpsStatus === 'locating' && `… ${t.locating}`}
            </button>
            <select
              className="up-pill-select"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Language"
            >
              {available.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <button
              onClick={toggleTheme}
              className="up-pill-btn up-pill-btn--icon"
              aria-label={theme === 'light' ? t.darkMode : t.lightMode}
              title={theme === 'light' ? t.darkMode : t.lightMode}
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
