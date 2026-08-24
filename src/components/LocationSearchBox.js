import React from 'react';

export default function LocationSearchBox({
  label,
  icon,
  labelColorClass,
  badgeIconColorClass,
  alertClass,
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
          <label className={`form-label fw-bold ${labelColorClass} mb-0`}>{icon} {label}</label>
          {extraAction}
        </div>
        <div className="input-group mb-2">
          <span className={`input-group-text ${badgeIconColorClass} text-white border-0`}>🔍</span>
          <input
            type="text"
            className="form-control border-0 shadow-sm"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            aria-label={label}
            style={{ fontSize: '14px' }}
          />
        </div>
        {searchValue && (
          <div className="list-group mt-2 up-suggestion-list" style={{ maxHeight: '200px', overflowY: 'auto', borderRadius: '10px' }}>
            {filtered.map((loc) => (
              <button
                key={loc.id}
                onClick={() => onSelect(loc)}
                className="list-group-item list-group-item-action border-0 mb-1"
                style={{ fontSize: '13px', borderRadius: '8px' }}
              >
                📌 {loc.name}
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="text-muted small p-2">{noMatchesText}</div>
            )}
          </div>
        )}
        {selected && (
          <div className={`alert ${alertClass} mt-2 mb-0`} style={{ borderRadius: '10px' }}>
            <div className="d-flex justify-content-between align-items-center">
              <small className="fw-bold mb-0">{selected.name}</small>
              <span className={`badge bg-${badgeColorFn(selected.type)}`}>{selected.type}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
