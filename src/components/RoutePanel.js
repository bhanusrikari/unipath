import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { getDirection, getEdgeDistance } from '../utils/pathfinding';
import { PALETTE } from '../data/campusData';

export default function RoutePanel({
  route,
  locations,
  paths,
  isSpeaking,
  onSpeak,
  onStop,
  liveDistanceToDestination,
  liveTrackingActive,
  arrived,
  destinationName,
}) {
  const { t } = useLanguage();
  if (!route) return null;

  return (
    <div className="up-card shadow-lg">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h6 className="mb-0 fw-bold up-accent-text">🗺️ {t.routeDetails}</h6>
          {isSpeaking ? (
            <button onClick={onStop} className="btn btn-danger btn-sm" style={{ borderRadius: '8px' }}>
              ⏹️ {t.stop}
            </button>
          ) : (
            <button onClick={onSpeak} className="btn btn-success btn-sm" style={{ borderRadius: '8px' }}>
              🔊 {t.speak}
            </button>
          )}
        </div>
        {arrived ? (
          <div className="up-inset-panel-accent rounded p-3 mb-3 text-center fw-bold">
            {t.arrivedBanner(destinationName)}
          </div>
        ) : (
          liveTrackingActive && (
            <div className="d-flex align-items-center gap-2 mb-3 small up-text-muted">
              <span className="up-live-dot" /> {t.liveTrackingHint}
            </div>
          )
        )}
        <div className="mb-3">
          <div className="d-flex align-items-center gap-2 mb-2 p-2 up-inset-panel rounded">
            <span>⏱️</span>
            <span className="small">~{Math.ceil(route.distance / 60)} {t.minWalk}</span>
          </div>
          <div className="d-flex align-items-center gap-2 p-2 up-inset-panel rounded">
            <span>📏</span>
            <span className="small">{route.distance}m {t.distanceLabel}</span>
          </div>
          {liveDistanceToDestination != null && (
            <div className="d-flex align-items-center gap-2 mt-2 p-2 up-inset-panel-accent rounded">
              <span>📡</span>
              <span className="small fw-bold">
                {Math.round(liveDistanceToDestination)}m {t.distanceToDestination}
              </span>
            </div>
          )}
        </div>
        <hr style={{ borderColor: 'var(--up-divider)', opacity: 1 }} />
        <p className="small fw-bold up-text-muted mb-2">🛤️ {t.yourRoute}:</p>
        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
          {route.path.map((locId, idx) => {
            const loc = locations.find((l) => l.id === locId);
            let directionText = '';

            if (idx < route.path.length - 1) {
              const nextLoc = locations.find((l) => l.id === route.path[idx + 1]);
              const direction = getDirection(loc, nextLoc);
              const distance = getEdgeDistance(loc, nextLoc, paths);
              directionText = `→ ${t.directions[direction]} (${distance}m)`;
            }

            return (
              <div key={locId} className="mb-3">
                <div className="d-flex align-items-start gap-2">
                  <div className="d-flex flex-column align-items-center">
                    <div
                      className="up-route-dot"
                      style={{
                        backgroundColor:
                          idx === 0 ? PALETTE.start : idx === route.path.length - 1 ? PALETTE.end : PALETTE.route,
                      }}
                    >
                      {idx + 1}
                    </div>
                    {idx < route.path.length - 1 && <div className="up-route-line" />}
                  </div>
                  <div className="pt-1">
                    <small><strong>{loc.name}</strong></small>
                    {directionText && (
                      <div className="up-text-muted" style={{ fontSize: '11px', marginTop: '2px' }}>
                        {directionText}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
