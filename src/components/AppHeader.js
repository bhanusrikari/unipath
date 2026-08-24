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
          <div className="text-center text-md-start flex-grow-1">
            <h1 className="display-5 fw-bold text-white mb-0" style={{ letterSpacing: '2px' }}>
              🧭 {t.appTitle}
            </h1>
            <p className="text-white-50 mb-0 mt-1">{t.appSubtitle}</p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap justify-content-center">
            <button
              onClick={onToggleGps}
              className={`btn btn-sm fw-bold up-pill-btn ${gpsEnabled ? 'btn-light' : 'btn-outline-light'}`}
              aria-pressed={gpsEnabled}
              title={t.liveLocation}
            >
              {gpsEnabled ? '📡' : '📍'} {t.liveLocation}
              {gpsEnabled && gpsStatus === 'locating' && `… ${t.locating}`}
            </button>
            <select
              className="form-select form-select-sm up-pill-select"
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
              className="btn btn-sm btn-outline-light up-pill-btn"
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
