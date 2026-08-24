// VNR VJIET Campus Locations. Coordinates are in an abstract map-space where
// 1 unit ≈ 1 metre (campusPaths distances line up with pixel distances).
export const campusLocations = [
  { id: 0, name: "Main Entrance", x: 600, y: 80, type: "gate" },
  { id: 1, name: "VIJM Block", x: 450, y: 100, type: "academic" },
  { id: 2, name: "Sports Complex", x: 300, y: 180, type: "sports" },
  { id: 3, name: "Basketball Court", x: 380, y: 200, type: "sports" },
  { id: 4, name: "PEB Block", x: 550, y: 180, type: "academic" },
  { id: 5, name: "Cricket Court", x: 200, y: 280, type: "sports" },
  { id: 6, name: "Basketball Court 2", x: 250, y: 300, type: "sports" },
  { id: 7, name: "Canteen", x: 300, y: 320, type: "facility" },
  { id: 8, name: "Student Activity Centre", x: 220, y: 340, type: "facility" },
  { id: 9, name: "GDLC", x: 280, y: 380, type: "facility" },
  { id: 10, name: "E Block", x: 400, y: 360, type: "academic" },
  { id: 11, name: "B Block", x: 250, y: 450, type: "academic" },
  { id: 12, name: "A Block", x: 320, y: 480, type: "academic" },
  { id: 13, name: "CR Block", x: 420, y: 460, type: "academic" },
  { id: 14, name: "D Block", x: 380, y: 520, type: "academic" },
  { id: 15, name: "P/G Block", x: 280, y: 520, type: "academic" },
  { id: 16, name: "Gym", x: 310, y: 550, type: "sports" },
  { id: 17, name: "Theatre", x: 360, y: 560, type: "facility" },
  { id: 18, name: "Silicon Bhavan", x: 320, y: 620, type: "academic" }
];

export const campusPaths = [
  { from: 0, to: 1, distance: 150 }, { from: 0, to: 4, distance: 100 },
  { from: 1, to: 2, distance: 180 }, { from: 1, to: 4, distance: 150 },
  { from: 2, to: 3, distance: 100 }, { from: 3, to: 4, distance: 180 },
  { from: 4, to: 10, distance: 200 }, { from: 2, to: 5, distance: 150 },
  { from: 5, to: 6, distance: 80 }, { from: 6, to: 7, distance: 70 },
  { from: 7, to: 8, distance: 80 }, { from: 8, to: 9, distance: 100 },
  { from: 9, to: 10, distance: 140 }, { from: 7, to: 10, distance: 150 },
  { from: 9, to: 11, distance: 100 }, { from: 11, to: 12, distance: 80 },
  { from: 12, to: 13, distance: 120 }, { from: 13, to: 14, distance: 100 },
  { from: 11, to: 15, distance: 90 }, { from: 15, to: 16, distance: 80 },
  { from: 16, to: 17, distance: 70 }, { from: 14, to: 17, distance: 60 },
  { from: 10, to: 13, distance: 120 }, { from: 17, to: 18, distance: 100 },
  { from: 15, to: 18, distance: 120 }, { from: 14, to: 18, distance: 150 },
  { from: 12, to: 18, distance: 180 }, { from: 3, to: 10, distance: 160 },
  { from: 5, to: 11, distance: 180 }, { from: 6, to: 8, distance: 70 },
  { from: 8, to: 11, distance: 120 }, { from: 10, to: 14, distance: 160 },
  { from: 13, to: 17, distance: 110 }, { from: 11, to: 16, distance: 120 },
  { from: 2, to: 7, distance: 140 }, { from: 1, to: 3, distance: 120 }
];

// Jewel-tone palette shared by the map, route timeline and Bootstrap theme
// overrides (see App.css) so every colored element in the app agrees.
export const PALETTE = {
  start: '#10b981', // emerald
  end: '#f43f5e', // rose
  route: '#6366f1', // indigo
  gps: '#06b6d4', // cyan
};

export const getBadgeColor = (type) => {
  const colors = { gate: 'success', academic: 'primary', facility: 'warning', sports: 'danger' };
  return colors[type] || 'secondary';
};

export const getLocationColor = (type) => {
  const colors = { gate: '#10b981', academic: '#6366f1', facility: '#f59e0b', sports: '#f43f5e' };
  return colors[type] || '#64748b';
};
