import React, { useMemo, useState } from 'react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { ThemeProvider } from './theme/ThemeContext';
import { campusLocations, campusPaths, getBadgeColor } from './data/campusData';
import { findPath, getDirection, getEdgeDistance } from './utils/pathfinding';
import { xyToLatLng, haversineMeters } from './utils/geo';
import useGeolocation from './hooks/useGeolocation';
import AppHeader from './components/AppHeader';
import LocationSearchBox from './components/LocationSearchBox';
import RoutePanel from './components/RoutePanel';
import CampusMap from './components/CampusMap';
import './App.css';

function UniPathApp() {
  const { t } = useLanguage();

  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [selectedFrom, setSelectedFrom] = useState(null);
  const [selectedTo, setSelectedTo] = useState(null);
  const [route, setRoute] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(false);

  const { position: gpsPosition, status: gpsStatus } = useGeolocation(gpsEnabled);

  const filteredLocationsFrom = campusLocations.filter((loc) =>
    loc.name.toLowerCase().includes(searchFrom.toLowerCase())
  );
  const filteredLocationsTo = campusLocations.filter((loc) =>
    loc.name.toLowerCase().includes(searchTo.toLowerCase())
  );

  const handleFindRoute = () => {
    if (selectedFrom && selectedTo) {
      const result = findPath(selectedFrom.id, selectedTo.id, campusLocations, campusPaths);
      setRoute(result);
      if (result) setTimeout(() => speakDirections(result), 500);
    }
  };

  const nearestLocationToGps = () => {
    if (!gpsPosition) return null;
    let best = null;
    let bestDist = Infinity;
    campusLocations.forEach((loc) => {
      const { lat, lng } = xyToLatLng(loc.x, loc.y);
      const d = haversineMeters(gpsPosition.lat, gpsPosition.lng, lat, lng);
      if (d < bestDist) {
        bestDist = d;
        best = loc;
      }
    });
    return best;
  };

  const handleUseMyLocation = () => {
    setGpsEnabled(true);
    const nearest = nearestLocationToGps();
    if (nearest) {
      setSelectedFrom(nearest);
      setSearchFrom(nearest.name);
    }
  };

  const liveDistanceToDestination = useMemo(() => {
    if (!gpsEnabled || !gpsPosition || !selectedTo) return null;
    const { lat, lng } = xyToLatLng(selectedTo.x, selectedTo.y);
    return haversineMeters(gpsPosition.lat, gpsPosition.lng, lat, lng);
  }, [gpsEnabled, gpsPosition, selectedTo]);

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
              labelColorClass="up-accent-text"
              badgeIconColorClass="bg-primary"
              alertClass="alert-success"
              badgeColorFn={getBadgeColor}
              searchValue={searchFrom}
              onSearchChange={(v) => setSearchFrom(v)}
              filtered={filteredLocationsFrom}
              onSelect={(loc) => { setSelectedFrom(loc); setSearchFrom(loc.name); }}
              selected={selectedFrom}
              placeholder={t.searchStart}
              noMatchesText={t.noMatches}
              extraAction={
                <button
                  onClick={handleUseMyLocation}
                  className="btn btn-sm btn-outline-primary"
                  style={{ borderRadius: '20px', fontSize: '11px' }}
                  title={t.useMyLocation}
                >
                  📡 {t.useMyLocation}
                </button>
              }
            />

            <LocationSearchBox
              label={t.destination}
              icon="🎯"
              labelColorClass="text-danger"
              badgeIconColorClass="bg-danger"
              alertClass="alert-danger"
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
              disabled={!selectedFrom || !selectedTo}
              className="btn btn-lg w-100 mb-3 shadow-lg text-white fw-bold up-primary-btn"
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
            />
          </div>

          <div className="col-lg-8">
            <CampusMap
              locations={campusLocations}
              paths={campusPaths}
              route={route}
              selectedFrom={selectedFrom}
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
