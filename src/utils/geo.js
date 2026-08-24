// Converts between the campus map's local x/y space (metres) and real-world
// GPS coordinates, anchored to one known point.
//
// NOTE: ANCHOR.lat/lng below is an approximate real-world coordinate for the
// VNR VJIET Main Entrance (Bachupally, Hyderabad). Recalibrate it with an
// on-site GPS reading at that gate for pinpoint-accurate live tracking.
export const ANCHOR = {
  x: 600,
  y: 80,
  lat: 17.5407,
  lng: 78.3489,
};

// Map space is built so 1 unit ≈ 1 metre, so we only need standard
// metres-per-degree constants (accurate for small campus-scale areas).
const METERS_PER_DEGREE_LAT = 111320;

function metersPerDegreeLng(lat) {
  return 111320 * Math.cos((lat * Math.PI) / 180);
}

export function xyToLatLng(x, y) {
  const lat = ANCHOR.lat - (y - ANCHOR.y) / METERS_PER_DEGREE_LAT;
  const lng = ANCHOR.lng + (x - ANCHOR.x) / metersPerDegreeLng(ANCHOR.lat);
  return { lat, lng };
}

export function latLngToXY(lat, lng) {
  const y = ANCHOR.y - (lat - ANCHOR.lat) * METERS_PER_DEGREE_LAT;
  const x = ANCHOR.x + (lng - ANCHOR.lng) * metersPerDegreeLng(ANCHOR.lat);
  return { x, y };
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Generous bounding box (map viewBox is 0..700 on each axis) used to decide
// whether a live GPS fix should be considered "on campus".
const MAP_MARGIN = 150;
export function isWithinCampus(x, y) {
  return x >= -MAP_MARGIN && x <= 700 + MAP_MARGIN && y >= -MAP_MARGIN && y <= 700 + MAP_MARGIN;
}

// Finds whichever campus location a live GPS fix is currently closest to,
// used to drive "you are here" auto-routing.
export function findNearestLocation(lat, lng, locations) {
  let best = null;
  let bestDistance = Infinity;
  locations.forEach((loc) => {
    const locLatLng = xyToLatLng(loc.x, loc.y);
    const distance = haversineMeters(lat, lng, locLatLng.lat, locLatLng.lng);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = loc;
    }
  });
  return best ? { location: best, distance: bestDistance } : null;
}
