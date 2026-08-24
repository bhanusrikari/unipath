import { useEffect, useRef, useState } from 'react';

// Wraps navigator.geolocation.watchPosition into a small live-tracking hook.
// `enabled` toggles the watch on/off so the app only asks for/consumes
// location while the user has turned on "Live Location".
export default function useGeolocation(enabled) {
  const [position, setPosition] = useState(null); // { lat, lng, accuracy }
  const [status, setStatus] = useState('idle'); // idle | locating | active | denied | unavailable | unsupported
  const watchId = useRef(null);

  useEffect(() => {
    if (!enabled) {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
      setStatus('idle');
      return;
    }

    if (!('geolocation' in navigator)) {
      setStatus('unsupported');
      return;
    }

    setStatus('locating');
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        setStatus('active');
        setPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
      },
      (err) => {
        setStatus(err.code === 1 ? 'denied' : err.code === 2 ? 'unavailable' : 'locating');
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
    );

    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
    };
  }, [enabled]);

  return { position, status };
}
