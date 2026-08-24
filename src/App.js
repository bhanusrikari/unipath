import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { ThemeProvider } from './theme/ThemeContext';
import { campusLocations, campusPaths, getBadgeColor, PALETTE } from './data/campusData';
import { findPath, getDirection, getEdgeDistance } from './utils/pathfinding';
import { xyToLatLng, haversineMeters, findNearestLocation } from './utils/geo';
import useGeolocation from './hooks/useGeolocation';
import AppHeader from './components/AppHeader';
import LocationSearchBox from './components/LocationSearchBox';
import RoutePanel from './components/RoutePanel';
import CampusMap from './components/CampusMap';
import './App.css';

// Once the live GPS fix is within this many metres of the destination, the
// walk is considered complete.
const ARRIVAL_RADIUS_METERS = 20;

function UniPathApp() {
  const { t } = useLanguage();

  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [selectedFrom, setSelectedFrom] = useState(null);
  const [selectedTo, setSelectedTo] = useState(null);
  const [route, setRoute] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [arrived, setArrived] = useState(false);

  const { position: gpsPosition, status: gpsStatus } = useGeolocation(gpsEnabled);

  // The node closest to the live GPS fix — once GPS is on, this becomes the
  // route's actual starting point instead of whatever was manually picked.
  const liveNearest = useMemo(
    () => (gpsEnabled && gpsPosition ? findNearestLocation(gpsPosition.lat, gpsPosition.lng, campusLocations) : null),
    [gpsEnabled, gpsPosition]
  );
  const effectiveFrom = liveNearest ? liveNearest.location : selectedFrom;

  // Tracks which node the currently-drawn route was last computed from, so
  // the reroute effect below only fires when the walker has actually reached
  // a new node rather than on every GPS jitter.
  const lastRoutedFromIdRef = useRef(null);

  const filteredLocationsFrom = campusLocations.filter((loc) =>
    loc.name.toLowerCase().includes(searchFrom.toLowerCase())
  );
  const filteredLocationsTo = campusLocations.filter((loc) =>
    loc.name.toLowerCase().includes(searchTo.toLowerCase())
  );

  const handleFindRoute = () => {
    if (effectiveFrom && selectedTo) {
      const result = findPath(effectiveFrom.id, selectedTo.id, campusLocations, campusPaths);
      setRoute(result);
      lastRoutedFromIdRef.current = effectiveFrom.id;
      setArrived(false);
      if (result) setTimeout(() => speakDirections(result), 500);
    }
  };

  const handleUseMyLocation = () => setGpsEnabled(true);

  const liveDistanceToDestination = useMemo(() => {
    if (!gpsEnabled || !gpsPosition || !selectedTo) return null;
    const { lat, lng } = xyToLatLng(selectedTo.x, selectedTo.y);
    return haversineMeters(gpsPosition.lat, gpsPosition.lng, lat, lng);
  }, [gpsEnabled, gpsPosition, selectedTo]);

  // Re-path from wherever the walker actually is whenever GPS says they've
  // reached a different node than the one the current route started from.
  useEffect(() => {
    if (!gpsEnabled || !route || !selectedTo || !effectiveFrom || arrived) return;
    if (effectiveFrom.id === lastRoutedFromIdRef.current) return;
    if (effectiveFrom.id === selectedTo.id) return;
    lastRoutedFromIdRef.current = effectiveFrom.id;
    const result = findPath(effectiveFrom.id, selectedTo.id, campusLocations, campusPaths);
    setRoute(result);
  }, [gpsEnabled, effectiveFrom, route, selectedTo, arrived]);

  // Fresh destination -> fresh navigation state.
  useEffect(() => {
    setArrived(false);
    lastRoutedFromIdRef.current = null;
  }, [selectedTo?.id]);

  // Arrival detection: once within range of the destination, announce it
  // once (guarded by `arrived`) instead of continuing to reroute.
  useEffect(() => {
    if (!gpsEnabled || !selectedTo || liveDistanceToDestination == null || arrived) return;
    if (liveDistanceToDestination > ARRIVAL_RADIUS_METERS) return;
    setArrived(true);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        `${t.voice.youHaveArrived(selectedTo.name)} ${t.voice.haveSafeJourney}`
      );
      utterance.rate = 0.9;
      utterance.lang = t.langCode;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  }, [gpsEnabled, selectedTo, liveDistanceToDestination, arrived, t]);

  const speakDirections = (routeData = route) => {
    if (!routeData) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();

      const locations = routeData.path.map((locId) => campusLocations.find((l) => l.id === locId));
      const walkingTime = Math.ceil(routeData.distance / 60);
      const v = t.voice;

      let directions = `${v.navigationStarted(locations[0].name, locations[locations.length - 1].name)} `;
      directions += `${v.totalDistance(routeData.distance)} `;
      directions += `${v.walkingTime(walkingTime)} `;
      directions += `${v.letsBegin} `;

      for (let i = 0; i < locations.length - 1; i++) {
        const currentLoc = locations[i];
        const nextLoc = locations[i + 1];
        const direction = t.directions[getDirection(currentLoc, nextLoc)];
        const distance = getEdgeDistance(currentLoc, nextLoc, campusPaths);

        if (i === 0) {
          directions += `${v.startingFrom(currentLoc.name)} `;
          directions += `${v.headTowards(direction, nextLoc.name)} `;
          directions += `${v.walkFor(distance)} `;
        } else {
          directions += `${v.continueTowards(direction, nextLoc.name)} `;
          directions += `${v.distanceColon(distance)} `;
        }
      }

      directions += `${v.youHaveArrived(locations[locations.length - 1].name)} ${v.haveSafeJourney}`;

      const utterance = new SpeechSynthesisUtterance(directions);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.lang = t.langCode;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <div className="up-page">
      <div className="container">
        <AppHeader
          gpsEnabled={gpsEnabled}
          onToggleGps={() => setGpsEnabled((v) => !v)}
          gpsStatus={gpsStatus}
        />

        <div className="row g-4">
          <div className="col-lg-4">
            <LocationSearchBox
              label={t.startingPoint}
              icon="📍"
              accentColor={PALETTE.start}
              badgeColorFn={getBadgeColor}
              searchValue={searchFrom}
              onSearchChange={(v) => setSearchFrom(v)}
              filtered={filteredLocationsFrom}
              onSelect={(loc) => { setSelectedFrom(loc); setSearchFrom(loc.name); }}
              selected={effectiveFrom}
              placeholder={gpsEnabled ? t.livePlaceholder : t.searchStart}
              noMatchesText={t.noMatches}
              liveMode={gpsEnabled}
              extraAction={
                <button
                  onClick={handleUseMyLocation}
                  className="up-pill-btn up-pill-btn--sm"
                  title={t.useMyLocation}
                >
                  📡 {t.useMyLocation}
                </button>
              }
            />

            <LocationSearchBox
              label={t.destination}
              icon="🎯"
              accentColor={PALETTE.end}
              badgeColorFn={getBadgeColor}
              searchValue={searchTo}
              onSearchChange={(v) => setSearchTo(v)}
              filtered={filteredLocationsTo}
              onSelect={(loc) => { setSelectedTo(loc); setSearchTo(loc.name); }}
              selected={selectedTo}
              placeholder={t.searchDestination}
              noMatchesText={t.noMatches}
            />

            <button
              onClick={handleFindRoute}
              disabled={!effectiveFrom || !selectedTo}
              className="btn btn-lg w-100 mb-4 shadow-lg text-white fw-bold up-primary-btn"
            >
              🧭 {t.findRoute}
            </button>

            <RoutePanel
              route={route}
              locations={campusLocations}
              paths={campusPaths}
              isSpeaking={isSpeaking}
              onSpeak={() => speakDirections()}
              onStop={stopSpeaking}
              liveDistanceToDestination={liveDistanceToDestination}
              liveTrackingActive={gpsEnabled && !!route}
              arrived={arrived}
              destinationName={selectedTo?.name}
            />
          </div>

          <div className="col-lg-8">
            <CampusMap
              locations={campusLocations}
              paths={campusPaths}
              route={route}
              selectedFrom={effectiveFrom}
              selectedTo={selectedTo}
              gpsEnabled={gpsEnabled}
              gpsStatus={gpsStatus}
              gpsPosition={gpsPosition}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <UniPathApp />
      </LanguageProvider>
    </ThemeProvider>
  );
}
