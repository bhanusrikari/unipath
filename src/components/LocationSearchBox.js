import React from 'react';

export default function LocationSearchBox({
  label,
  icon,
  accentColor,
  badgeColorFn,
  searchValue,
  onSearchChange,
  filtered,
  onSelect,
  selected,
  placeholder,
  noMatchesText,
  extraAction,
  liveMode,
}) {
  return (
    <div className="up-card shadow-lg mb-4">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <label className="up-field-label mb-0" style={{ color: accentColor }}>{icon} {label}</label>
          {extraAction}
        </div>
        <div className="up-input-wrap mb-2">
          <span className="up-input-icon" style={{ backgroundColor: accentColor }}>{liveMode ? '📡' : '🔍'}</span>
          <input
            type="text"
            className="form-control up-glass-input"
            value={liveMode ? '' : searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            aria-label={label}
            disabled={liveMode}
          />
        </div>
        {!liveMode && searchValue && (
          <div className="list-group mt-2 up-suggestion-list" style={{ maxHeight: '200px', overflowY: 'auto', borderRadius: '10px' }}>
            {filtered.map((loc) => (
              <button
                key={loc.id}
                onClick={() => onSelect(loc)}
                className="list-group-item list-group-item-action up-suggestion-item mb-1"
              >
                📌 {loc.name}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="up-text-muted small p-2">{noMatchesText}</div>
            )}
          </div>
        )}
        {selected && (
          <div className="up-chip mt-2" style={{ borderLeftColor: accentColor }}>
            <small className="up-chip-name fw-bold mb-0" title={selected.name}>{selected.name}</small>
            <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0 }}>
              {liveMode && <span className="up-live-dot" title="Live" />}
              <span className={`badge up-chip-badge bg-${badgeColorFn(selected.type)}`}>{selected.type}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
