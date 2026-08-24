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
}) {
  return (
    <div className="up-card shadow-lg mb-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <label className="up-field-label mb-0" style={{ color: accentColor }}>{icon} {label}</label>
          {extraAction}
        </div>
        <div className="up-input-wrap mb-2">
          <span className="up-input-icon" style={{ backgroundColor: accentColor }}>🔍</span>
          <input
            type="text"
            className="form-control up-glass-input"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            aria-label={label}
          />
        </div>
        {searchValue && (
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
            <small className="fw-bold mb-0">{selected.name}</small>
            <span className={`badge bg-${badgeColorFn(selected.type)}`}>{selected.type}</span>
          </div>
        )}
      </div>
    </div>
  );
}
