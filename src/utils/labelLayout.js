// Greedy label placement: for each campus marker, picks whichever side
// (top/right/left/bottom) keeps its name-plate clear of every other
// marker, every already-placed plate, and the map bounds. Falls back to
// "top" (the original fixed layout) when nothing is fully clear.
const CHAR_WIDTH = 7; // approx rendered width of an 11px bold character
const PAD = 8; // horizontal padding inside the name-plate
const PLATE_H = 16;
const GAP = 9; // clearance between a marker's edge and its plate

function markerHalfSize(type) {
  const size = type === 'gate' ? 18 : type === 'academic' ? 16 : 14;
  return size / 2;
}

function rectFor(loc, side, plateWidth) {
  const half = markerHalfSize(loc.type);
  switch (side) {
    case 'top':
      return { x1: loc.x - plateWidth / 2, y1: loc.y - half - GAP - PLATE_H, x2: loc.x + plateWidth / 2, y2: loc.y - half - GAP };
    case 'bottom':
      return { x1: loc.x - plateWidth / 2, y1: loc.y + half + GAP, x2: loc.x + plateWidth / 2, y2: loc.y + half + GAP + PLATE_H };
    case 'right':
      return { x1: loc.x + half + GAP, y1: loc.y - PLATE_H / 2, x2: loc.x + half + GAP + plateWidth, y2: loc.y + PLATE_H / 2 };
    case 'left':
      return { x1: loc.x - half - GAP - plateWidth, y1: loc.y - PLATE_H / 2, x2: loc.x - half - GAP, y2: loc.y + PLATE_H / 2 };
    default:
      return null;
  }
}

function markerBox(loc) {
  const half = markerHalfSize(loc.type);
  return { x1: loc.x - half, y1: loc.y - half, x2: loc.x + half, y2: loc.y + half };
}

function rectsOverlap(a, b) {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
}

function inBounds(r, mapSize) {
  return r.x1 >= 2 && r.y1 >= 2 && r.x2 <= mapSize - 2 && r.y2 <= mapSize - 2;
}

const SIDE_ORDER = ['top', 'right', 'left', 'bottom'];

export function computeLabelPlacements(locations, mapSize = 700) {
  const placedRects = [];
  const placements = {};

  locations.forEach((loc) => {
    const plateWidth = loc.name.length * CHAR_WIDTH + PAD;
    const candidates = SIDE_ORDER.map((side) => ({ side, rect: rectFor(loc, side, plateWidth) }));

    const isFree = (rect, requireBounds) =>
      (!requireBounds || inBounds(rect, mapSize)) &&
      !locations.some((other) => other.id !== loc.id && rectsOverlap(rect, markerBox(other))) &&
      !placedRects.some((r) => rectsOverlap(rect, r));

    let chosen =
      candidates.find((c) => isFree(c.rect, true)) ||
      candidates.find((c) => isFree(c.rect, false)) ||
      candidates[0];

    placedRects.push(chosen.rect);

    const { side, rect } = chosen;
    const textY = (rect.y1 + rect.y2) / 2;
    const textAnchor = side === 'right' ? 'start' : side === 'left' ? 'end' : 'middle';
    const textX = side === 'right' ? rect.x1 + PAD / 2 : side === 'left' ? rect.x2 - PAD / 2 : (rect.x1 + rect.x2) / 2;

    placements[loc.id] = {
      rectX: rect.x1,
      rectY: rect.y1,
      rectW: rect.x2 - rect.x1,
      rectH: rect.y2 - rect.y1,
      textX,
      textY,
      textAnchor,
    };
  });

  return placements;
}
