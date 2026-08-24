import React, { useMemo } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocationColor, PALETTE } from '../data/campusData';
import { latLngToXY, isWithinCampus } from '../utils/geo';
import { computeLabelPlacements } from '../utils/labelLayout';

export default function CampusMap({
  locations,
  paths,
  route,
  selectedFrom,
  selectedTo,
  gpsEnabled,
  gpsStatus,
  gpsPosition,
}) {
  const { t } = useLanguage();
  const labelPlacements = useMemo(() => computeLabelPlacements(locations), [locations]);

  let gpsMarker = null;
  let outsideCampus = false;
  if (gpsEnabled && gpsPosition) {
    const { x, y } = latLngToXY(gpsPosition.lat, gpsPosition.lng);
    if (isWithinCampus(x, y)) {
      const accuracyRadius = Math.min(Math.max(gpsPosition.accuracy || 15, 10), 120);
      gpsMarker = { x, y, accuracyRadius };
    } else {
      outsideCampus = true;
    }
  }

  return (
    <div className="up-card shadow-lg">
      <div className="card-body">
        <h5 className="card-title fw-bold mb-3 up-accent-text">🗺️ {t.campusMap}</h5>

        {gpsEnabled && gpsStatus === 'denied' && (
          <div className="alert up-glass-alert py-2 small mb-3" style={{ borderRadius: '12px' }}>{t.gpsDenied}</div>
        )}
        {gpsEnabled && gpsStatus === 'unsupported' && (
          <div className="alert up-glass-alert py-2 small mb-3" style={{ borderRadius: '12px' }}>{t.gpsUnsupported}</div>
        )}
        {gpsEnabled && gpsStatus === 'unavailable' && (
          <div className="alert up-glass-alert py-2 small mb-3" style={{ borderRadius: '12px' }}>{t.gpsUnavailable}</div>
        )}
        {gpsEnabled && outsideCampus && (
          <div className="alert up-glass-alert py-2 small mb-3" style={{ borderRadius: '12px' }}>{t.outsideCampus}</div>
        )}

        <div className="up-map-surface" style={{ height: '700px', position: 'relative' }}>
          <svg width="100%" height="100%" viewBox="0 0 700 700">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--up-map-grid-stroke)" strokeWidth="1" />
              </pattern>
              <filter id="shadow">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.35" />
              </filter>
            </defs>

            <rect width="700" height="700" fill="url(#grid)" />

            {paths.map((path, idx) => {
              const fromLoc = locations.find((l) => l.id === path.from);
              const toLoc = locations.find((l) => l.id === path.to);
              const isInRoute =
                route &&
                route.path.includes(path.from) &&
                route.path.includes(path.to) &&
                Math.abs(route.path.indexOf(path.from) - route.path.indexOf(path.to)) === 1;

              return (
                <line
                  key={idx}
                  x1={fromLoc.x}
                  y1={fromLoc.y}
                  x2={toLoc.x}
                  y2={toLoc.y}
                  stroke={isInRoute ? PALETTE.route : 'rgba(148,163,184,0.55)'}
                  strokeWidth={isInRoute ? '6' : '3'}
                  strokeDasharray={isInRoute ? '' : '8,4'}
                  opacity="1"
                />
              );
            })}

            {locations.map((loc) => {
              const isInRoute = route && route.path.includes(loc.id);
              const isStart = selectedFrom && loc.id === selectedFrom.id;
              const isEnd = selectedTo && loc.id === selectedTo.id;
              const size = loc.type === 'gate' ? 18 : loc.type === 'academic' ? 16 : 14;
              const fillColor = isStart ? PALETTE.start : isEnd ? PALETTE.end : isInRoute ? PALETTE.route : getLocationColor(loc.type);

              return (
                <g key={loc.id} filter="url(#shadow)">
                  {loc.type === 'gate' ? (
                    <rect
                      x={loc.x - size / 2}
                      y={loc.y - size / 2}
                      width={size}
                      height={size}
                      fill={isStart ? PALETTE.start : isEnd ? PALETTE.end : getLocationColor(loc.type)}
                      stroke="white"
                      strokeWidth="3"
                      rx="3"
                    />
                  ) : loc.type === 'academic' ? (
                    <rect
                      x={loc.x - size / 2}
                      y={loc.y - size / 2}
                      width={size}
                      height={size}
                      fill={fillColor}
                      stroke="white"
                      strokeWidth="3"
                      rx="3"
                    />
                  ) : loc.type === 'sports' ? (
                    <circle
                      cx={loc.x}
                      cy={loc.y}
                      r={size / 2}
                      fill={fillColor}
                      stroke="white"
                      strokeWidth="3"
                    />
                  ) : (
                    <polygon
                      points={`${loc.x},${loc.y - size / 2} ${loc.x + size / 2},${loc.y + size / 2} ${loc.x - size / 2},${loc.y + size / 2}`}
                      fill={fillColor}
                      stroke="white"
                      strokeWidth="3"
                    />
                  )}

                  {(() => {
                    const p = labelPlacements[loc.id];
                    return (
                      <>
                        <rect x={p.rectX} y={p.rectY} width={p.rectW} height={p.rectH} fill="white" opacity="0.95" rx="4" />
                        <text
                          x={p.textX}
                          y={p.textY}
                          textAnchor={p.textAnchor}
                          dominantBaseline="central"
                          fontSize="11"
                          fontWeight="800"
                          fill="#1f2937"
                        >
                          {loc.name}
                        </text>
                      </>
                    );
                  })()}
                </g>
              );
            })}

            {gpsMarker && (
              <g>
                <circle
                  cx={gpsMarker.x}
                  cy={gpsMarker.y}
                  r={gpsMarker.accuracyRadius}
                  fill="rgba(6,182,212,0.15)"
                  stroke="rgba(6,182,212,0.4)"
                  strokeWidth="1"
                />
                <circle cx={gpsMarker.x} cy={gpsMarker.y} r="9" fill={PALETTE.gps} stroke="white" strokeWidth="3">
                  <animate attributeName="r" values="9;13;9" dur="2s" repeatCount="indefinite" />
                </circle>
                <text x={gpsMarker.x} y={gpsMarker.y - 16} textAnchor="middle" fontSize="10" fontWeight="700" fill={PALETTE.gps}>
                  {t.youAreHere}
                </text>
              </g>
            )}
          </svg>

          <div className="up-legend-card">
            <div className="fw-bold mb-2">🎨 {t.legend}</div>
            <div className="d-flex align-items-center gap-2 mb-2">
              <div style={{ width: '18px', height: '18px', backgroundColor: PALETTE.start, borderRadius: '3px' }} />
              <span>{t.startPointLegend}</span>
            </div>
            <div className="d-flex align-items-center gap-2 mb-2">
              <div style={{ width: '18px', height: '18px', backgroundColor: PALETTE.end, borderRadius: '3px' }} />
              <span>{t.destinationLegend}</span>
            </div>
            <div className="d-flex align-items-center gap-2 mb-2">
              <div style={{ width: '18px', height: '18px', backgroundColor: getLocationColor('academic'), borderRadius: '3px' }} />
              <span>{t.academicBlock}</span>
            </div>
            <div className="d-flex align-items-center gap-2 mb-2">
              <div style={{ width: '18px', height: '18px', backgroundColor: getLocationColor('sports'), borderRadius: '50%' }} />
              <span>{t.sportsFacility}</span>
            </div>
            <div className="d-flex align-items-center gap-2">
              <svg width="18" height="18" viewBox="0 0 18 18">
                <polygon points="9,2 16,16 2,16" fill={getLocationColor('facility')} />
              </svg>
              <span>{t.otherFacility}</span>
            </div>
            {gpsEnabled && gpsStatus === 'active' && (
              <div className="d-flex align-items-center gap-2 mt-2">
                <div style={{ width: '14px', height: '14px', backgroundColor: PALETTE.gps, borderRadius: '50%', border: '2px solid white' }} />
                <span>{t.youAreHere}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
