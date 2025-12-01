import React, { useEffect, useRef, useState } from "react";

/* ---------- Campus data (modified per your requests) ---------- */
const campusLocations = [
  { id: 0, name: "Main Entrance", x: 600, y: 80, type: "gate" },
  { id: 1, name: "VJIM Block", x: 450, y: 100, type: "academic" }, // renamed (existing VIJM -> VJIM)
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
  { id: 12, name: "A Block (Silicon Bhavan)", x: 320, y: 480, type: "academic" }, // Option 1 label
  { id: 13, name: "D Block", x: 380, y: 520, type: "academic" },
  { id: 14, name: "P/G Block", x: 280, y: 520, type: "academic" }
];

const campusPaths = [
  { from: 0, to: 1, distance: 150 }, { from: 0, to: 4, distance: 100 },
  { from: 1, to: 2, distance: 180 }, { from: 1, to: 4, distance: 150 },
  { from: 2, to: 3, distance: 100 }, { from: 3, to: 4, distance: 180 },
  { from: 4, to: 10, distance: 200 }, { from: 2, to: 5, distance: 150 },
  { from: 5, to: 6, distance: 80 }, { from: 6, to: 7, distance: 70 },
  { from: 7, to: 8, distance: 80 }, { from: 8, to: 9, distance: 100 },
  { from: 9, to: 10, distance: 140 }, { from: 7, to: 10, distance: 150 },
  { from: 9, to: 11, distance: 100 }, { from: 11, to: 12, distance: 80 },
  { from: 12, to: 13, distance: 120 }, { from: 13, to: 14, distance: 100 },
  { from: 11, to: 14, distance: 90 }, { from: 14, to: 12, distance: 200 },
  { from: 10, to: 13, distance: 120 }, { from: 3, to: 10, distance: 160 },
  { from: 5, to: 11, distance: 180 }, { from: 6, to: 8, distance: 70 },
  { from: 8, to: 11, distance: 120 }, { from: 10, to: 13, distance: 160 }
];

/* ---------- Pathfinding (Dijkstra / A* style with Euclidean heuristic) ---------- */
function findPath(startId, endId) {
  if (startId === endId) return { path: [startId], distance: 0 };
  const graph = {};
  campusLocations.forEach(loc => (graph[loc.id] = []));
  campusPaths.forEach(p => {
    graph[p.from].push({ id: p.to, distance: p.distance });
    graph[p.to].push({ id: p.from, distance: p.distance });
  });

  const open = [{ id: startId, g: 0, f: 0, parent: null }];
  const gScores = { [startId]: 0 };
  const closed = new Set();

  const heuristic = (a, b) => {
    const la = campusLocations.find(x => x.id === a);
    const lb = campusLocations.find(x => x.id === b);
    return Math.hypot(lb.x - la.x, lb.y - la.y);
  };

  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    if (cur.id === endId) {
      const path = [];
      let total = 0;
      let node = cur;
      while (node) {
        path.unshift(node.id);
        if (node.parent) {
          const edge = campusPaths.find(ep => (ep.from === node.parent.id && ep.to === node.id) || (ep.to === node.parent.id && ep.from === node.id));
          total += edge ? edge.distance : 0;
        }
        node = node.parent;
      }
      return { path, distance: total };
    }

    closed.add(cur.id);
    for (const nb of graph[cur.id] || []) {
      if (closed.has(nb.id)) continue;
      const tentative = cur.g + nb.distance;
      if (tentative < (gScores[nb.id] ?? Infinity)) {
        gScores[nb.id] = tentative;
        const f = tentative + heuristic(nb.id, endId);
        const existing = open.find(o => o.id === nb.id);
        if (existing) { existing.g = tentative; existing.f = f; existing.parent = cur; }
        else open.push({ id: nb.id, g: tentative, f, parent: cur });
      }
    }
  }
  return null;
}

/* ---------- Utility helpers ---------- */
const getLocationById = (id) => campusLocations.find(l => l.id === id);
const vectorBearing = (from, to) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
};
const normalizeDeg = (d) => ((d % 360) + 360) % 360;
const angleDifference = (a, b) => {
  let diff = normalizeDeg(a) - normalizeDeg(b);
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
};

/* ---------- Main Component ---------- */
export default function InteractiveNav() {
  // UI states
  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [selectedFrom, setSelectedFrom] = useState(null);
  const [selectedTo, setSelectedTo] = useState(null);
  const [route, setRoute] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // ========== ADD MISSING state for instruction text ==========
  const [instructionText, setInstructionText] = useState("");

  // ========== automatic navigation (no UI changes) ==========
  const [navigating, setNavigating] = useState(false);
  const [segmentIndex, setSegmentIndex] = useState(0);
  const stepsCountRef = useRef(0);
  const targetStepsRef = useRef(0);
  const [mode, setMode] = useState("sensors"); // sensors mode only in final
  const [stepLength, setStepLength] = useState(0.7);
  const [heading, setHeading] = useState(null);
  const motionHandlerRef = useRef(null);
  const orientHandlerRef = useRef(null);
  const [sensorAvailable, setSensorAvailable] = useState({ motion: false, orientation: false });
  const accelBufferRef = useRef([]);
  const accelLastPeakTime = useRef(0);

  // step detection tuning
  const MIN_STEP_GAP = 300;
  const PEAK_THRESHOLD = 1.1;

  // ============== filtered lists (existing) ==============
  const filteredLocationsFrom = campusLocations.filter(loc =>
    loc.name.toLowerCase().includes(searchFrom.toLowerCase())
  );
  const filteredLocationsTo = campusLocations.filter(loc =>
    loc.name.toLowerCase().includes(searchTo.toLowerCase())
  );

  // ============== existing helpers ==============
  const getBadgeColor = (type) => {
    const colors = { gate: 'success', academic: 'primary', facility: 'warning', sports: 'danger' };
    return colors[type] || 'secondary';
  };

  const getLocationColor = (type) => {
    const colors = { gate: '#198754', academic: '#0d6efd', facility: '#ffc107', sports: '#dc3545' };
    return colors[type] || '#6c757d';
  };

  const getDirection = (fromLoc, toLoc) => {
    const dx = toLoc.x - fromLoc.x;
    const dy = toLoc.y - fromLoc.y;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    
    if (angle >= -22.5 && angle < 22.5) return "East";
    if (angle >= 22.5 && angle < 67.5) return "Southeast";
    if (angle >= 67.5 && angle < 112.5) return "South";
    if (angle >= 112.5 && angle < 157.5) return "Southwest";
    if (angle >= 157.5 || angle < -157.5) return "West";
    if (angle >= -157.5 && angle < -112.5) return "Northwest";
    if (angle >= -112.5 && angle < -67.5) return "North";
    if (angle >= -67.5 && angle < -22.5) return "Northeast";
    return "straight";
  };

  const getDistance = (fromLoc, toLoc) => {
    const path = campusPaths.find(p => 
      (p.from === fromLoc.id && p.to === toLoc.id) || 
      (p.to === fromLoc.id && p.from === toLoc.id)
    );
    return path ? path.distance : Math.round(Math.hypot(toLoc.x - fromLoc.x, toLoc.y - fromLoc.y));
  };

  // ============== speech functions ==============
  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.lang = 'en-US';
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech failed", e);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  // ============== SENSOR LOGIC ==============
  const startSensors = async () => {
    try {
      if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
        const perm = await DeviceMotionEvent.requestPermission();
        setSensorAvailable(s => ({ ...s, motion: perm === "granted" }));
      } else {
        setSensorAvailable(s => ({ ...s, motion: "DeviceMotionEvent" in window }));
      }
    } catch (e) {
      setSensorAvailable(s => ({ ...s, motion: false }));
    }

    try {
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        const perm = await DeviceOrientationEvent.requestPermission();
        setSensorAvailable(s => ({ ...s, orientation: perm === "granted" }));
      } else {
        setSensorAvailable(s => ({ ...s, orientation: "DeviceOrientationEvent" in window }));
      }
    } catch (e) {
      setSensorAvailable(s => ({ ...s, orientation: false }));
    }

    if (!motionHandlerRef.current && ("DeviceMotionEvent" in window)) {
      const onMotion = (ev) => {
        const acc = ev.acceleration || ev.accelerationIncludingGravity;
        if (!acc) return;
        const ax = acc.x || 0;
        const ay = acc.y || 0;
        const az = acc.z || 0;
        const mag = Math.sqrt(ax*ax + ay*ay + az*az);
        accelBufferRef.current.push({ t: Date.now(), v: mag });
        if (accelBufferRef.current.length > 12) accelBufferRef.current.shift();

        const last = accelBufferRef.current[accelBufferRef.current.length - 1];
        const prev = accelBufferRef.current[accelBufferRef.current.length - 2];
        if (!prev) return;

        const now = Date.now();
        if (prev.v < PEAK_THRESHOLD && last.v >= PEAK_THRESHOLD && now - accelLastPeakTime.current > MIN_STEP_GAP) {
          accelLastPeakTime.current = now;
          if (navigating) {
            stepsCountRef.current += 1;
            if (stepsCountRef.current >= targetStepsRef.current) {
              advanceSegment();
            }
          }
        }
      };
      window.addEventListener("devicemotion", onMotion);
      motionHandlerRef.current = onMotion;
    }

    if (!orientHandlerRef.current && ("DeviceOrientationEvent" in window)) {
      const onOrient = (ev) => {
        const alpha = ev.alpha;
        if (alpha != null) {
          setHeading(normalizeDeg(alpha));
        }
      };
      window.addEventListener("deviceorientation", onOrient);
      orientHandlerRef.current = onOrient;
    }
  };

  const stopSensors = () => {
    if (motionHandlerRef.current) {
      try { window.removeEventListener("devicemotion", motionHandlerRef.current); } catch(e) {}
      motionHandlerRef.current = null;
    }
    if (orientHandlerRef.current) {
      try { window.removeEventListener("deviceorientation", orientHandlerRef.current); } catch(e) {}
      orientHandlerRef.current = null;
    }
    accelBufferRef.current = [];
    accelLastPeakTime.current = 0;
    setHeading(null);
  };

  // ============== NAVIGATION FLOW ==============
  const metersToSteps = (meters) => Math.max(1, Math.ceil(meters / stepLength));

  const computeSegmentBearing = (fromLoc, toLoc) => {
    const dx = toLoc.x - fromLoc.x;
    const dy = toLoc.y - fromLoc.y;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    return deg;
  };

  const signedDiff = (target, current) => {
    let diff = normalizeDeg(target) - normalizeDeg(current);
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  };

  const headingToPhrase = (segBearing, curHeading) => {
    if (curHeading == null) return "Walk straight";
    const diff = signedDiff(segBearing, curHeading);
    const absd = Math.abs(diff);
    if (absd <= 30) return "Walk straight";
    if (diff > 30 && diff <= 150) return "Turn right";
    if (diff < -30 && diff >= -150) return "Turn left";
    return "Make a U-turn";
  };

  const beginSegment = (i, pathResult = route) => {
    if (!pathResult) return;
    if (i >= pathResult.path.length - 1) {
      const dest = getLocationById(pathResult.path[pathResult.path.length - 1]);
      setInstructionText(`You have arrived at ${dest.name}.`);
      speak(`You have arrived at ${dest.name}. Have a safe day!`);
      setNavigating(false);
      stopSensors();
      return;
    }

    const fromId = pathResult.path[i];
    const toId = pathResult.path[i + 1];
    const fromLoc = getLocationById(fromId);
    const toLoc = getLocationById(toId);

    const segObj = campusPaths.find(p => (p.from === fromId && p.to === toId) || (p.to === fromId && p.from === toId));
    const segMeters = segObj ? segObj.distance : Math.round(Math.hypot(toLoc.x - fromLoc.x, toLoc.y - fromLoc.y));
    const neededSteps = metersToSteps(segMeters);

    stepsCountRef.current = 0;
    targetStepsRef.current = neededSteps;

    const segBearing = computeSegmentBearing(fromLoc, toLoc);
    const instrWord = headingToPhrase(segBearing, heading);
    const spoken = `${instrWord}. Walk for about ${segMeters} meters towards ${toLoc.name}.`;
    setInstructionText(spoken);
    speak(spoken);

    setSegmentIndex(i);
  };

  const advanceSegment = () => {
    speak("Okay — proceeding to next instruction.");
    setTimeout(() => {
      const nextIndex = segmentIndex + 1;
      setSegmentIndex(nextIndex);
      beginSegment(nextIndex, route);
    }, 600);
  };

  // ============== REPLACE handleFindRoute (auto nav start) ==============
  const handleFindRoute = async () => {
    if (selectedFrom && selectedTo) {
      const result = findPath(selectedFrom.id, selectedTo.id);
      setRoute(result);

      if (!result) {
        speak("Route not found.");
        return;
      }

      const startName = getLocationById(result.path[0]).name;
      const endName = getLocationById(result.path[result.path.length - 1]).name;
      speak(`Navigation started. Route from ${startName} to ${endName}.`);

      setNavigating(true);
      setSegmentIndex(0);
      stepsCountRef.current = 0;
      targetStepsRef.current = 0;

      await startSensors();

      setTimeout(() => beginSegment(0, result), 500);
    }
  };

  // ============== existing speakDirections (unchanged) ==============
  const speakDirections = (routeData = route) => {
    if (!routeData) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();

      const locations = routeData.path.map(locId =>
        campusLocations.find(l => l.id === locId)
      );

      const walkingTime = Math.ceil(routeData.distance / 60);

      let directions = `Navigation started. Route from ${locations[0].name} to ${locations[locations.length - 1].name}. `;
      directions += `Total distance is ${routeData.distance} meters. `;
      directions += `Estimated walking time is ${walkingTime} ${walkingTime === 1 ? 'minute' : 'minutes'}. `;
      directions += `Let's begin. `;

      for (let i = 0; i < locations.length - 1; i++) {
        const currentLoc = locations[i];
        const nextLoc = locations[i + 1];
        const direction = getDirection(currentLoc, nextLoc);
        const distance = getDistance(currentLoc, nextLoc);

        if (i === 0) {
          directions += `Starting from ${currentLoc.name}. `;
          directions += `Head ${direction} towards ${nextLoc.name}. `;
          directions += `Walk for ${distance} meters. `;
        } else {
          directions += `Continue ${direction} towards ${nextLoc.name}. `;
          directions += `Distance: ${distance} meters. `;
        }
      }

      directions += `You have arrived at your destination: ${locations[locations.length - 1].name}. Have a safe journey!`;

      const utterance = new SpeechSynthesisUtterance(directions);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.lang = 'en-US';
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeakingLocal = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  // ============== cleanup on unmount ==============
  useEffect(() => {
    return () => {
      stopSensors();
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============== UI (unchanged) ==============
  const filteredLocationsFromList = campusLocations.filter(loc =>
    loc.name.toLowerCase().includes(searchFrom.toLowerCase())
  );
  const filteredLocationsToList = campusLocations.filter(loc =>
    loc.name.toLowerCase().includes(searchTo.toLowerCase())
  );

  return (
    <div style={{ 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
      minHeight: '100vh',
      paddingTop: '20px',
      paddingBottom: '20px'
    }}>
      <div className="container">
        {/* Header */}
        <div className="card shadow-lg mb-4" style={{ 
          borderRadius: '15px',
          border: 'none',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        }}>
          <div className="card-body text-center py-4">
            <h1 className="display-4 fw-bold text-white mb-0" style={{ letterSpacing: '2px' }}>
              🧭 UNIPATH
            </h1>
            <p className="text-white-50 mb-0 mt-2">VNR VJIET Campus Navigation</p>
          </div>
        </div>

        <div className="row g-4">
          {/* Search Panel */}
          <div className="col-lg-4">
            {/* From Location */}
            <div className="card shadow-lg mb-3" style={{ borderRadius: '15px', border: 'none' }}>
              <div className="card-body">
                <label className="form-label fw-bold text-primary mb-3">📍 Starting Point</label>
                <div className="input-group mb-2">
                  <span className="input-group-text bg-primary text-white border-0">🔍</span>
                  <input
                    type="text"
                    className="form-control border-0 shadow-sm"
                    value={searchFrom}
                    onChange={(e) => setSearchFrom(e.target.value)}
                    placeholder="Search starting location..."
                    style={{ fontSize: '14px' }}
                  />
                </div>
                {searchFrom && (
                  <div className="list-group mt-2" style={{ maxHeight: '200px', overflowY: 'auto', borderRadius: '10px' }}>
                    {filteredLocationsFromList.map(loc => (
                      <button
                        key={loc.id}
                        onClick={() => { setSelectedFrom(loc); setSearchFrom(loc.name); }}
                        className="list-group-item list-group-item-action border-0 mb-1"
                        style={{ fontSize: '13px', borderRadius: '8px' }}
                      >
                        📌 {loc.name}
                      </button>
                    ))}
                  </div>
                )}
                {selectedFrom && (
                  <div className="alert alert-success mt-2 mb-0" style={{ borderRadius: '10px' }}>
                    <div className="d-flex justify-content-between align-items-center">
                      <small className="fw-bold mb-0">✅ {selectedFrom.name}</small>
                      <span className={`badge bg-${getBadgeColor(selectedFrom.type)}`}>{selectedFrom.type}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* To Location */}
            <div className="card shadow-lg mb-3" style={{ borderRadius: '15px', border: 'none' }}>
              <div className="card-body">
                <label className="form-label fw-bold text-danger mb-3">🎯 Destination</label>
                <div className="input-group mb-2">
                  <span className="input-group-text bg-danger text-white border-0">🔍</span>
                  <input
                    type="text"
                    className="form-control border-0 shadow-sm"
                    value={searchTo}
                    onChange={(e) => setSearchTo(e.target.value)}
                    placeholder="Search destination..."
                    style={{ fontSize: '14px' }}
                  />
                </div>
                {searchTo && (
                  <div className="list-group mt-2" style={{ maxHeight: '200px', overflowY: 'auto', borderRadius: '10px' }}>
                    {filteredLocationsToList.map(loc => (
                      <button
                        key={loc.id}
                        onClick={() => { setSelectedTo(loc); setSearchTo(loc.name); }}
                        className="list-group-item list-group-item-action border-0 mb-1"
                        style={{ fontSize: '13px', borderRadius: '8px' }}
                      >
                        📌 {loc.name}
                      </button>
                    ))}
                  </div>
                )}
                {selectedTo && (
                  <div className="alert alert-danger mt-2 mb-0" style={{ borderRadius: '10px' }}>
                    <div className="d-flex justify-content-between align-items-center">
                      <small className="fw-bold mb-0">🎯 {selectedTo.name}</small>
                      <span className={`badge bg-${getBadgeColor(selectedTo.type)}`}>{selectedTo.type}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Find Route Button */}
            <button
              onClick={handleFindRoute}
              disabled={!selectedFrom || !selectedTo}
              className="btn btn-lg w-100 mb-3 shadow-lg text-white fw-bold"
              style={{ 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                borderRadius: '12px',
                padding: '15px'
              }}
            >
              🧭 Find Best Route
            </button>

            {/* Route Info */}
            {route && (
              <div className="card shadow-lg" style={{ borderRadius: '15px', border: 'none' }}>
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="mb-0 fw-bold text-primary">🗺️ Route Details</h6>
                    {isSpeaking ? (
                      <button onClick={stopSpeakingLocal} className="btn btn-danger btn-sm" style={{ borderRadius: '8px' }}>
                        ⏹️ Stop
                      </button>
                    ) : (
                      <button onClick={() => speakDirections()} className="btn btn-success btn-sm" style={{ borderRadius: '8px' }}>
                        🔊 Speak
                      </button>
                    )}
                  </div>
                  <div className="mb-3">
                    <div className="d-flex align-items-center gap-2 mb-2 p-2 bg-light rounded">
                      <span>⏱️</span>
                      <span className="small">~{Math.ceil(route.distance / 60)} min walk</span>
                    </div>
                    <div className="d-flex align-items-center gap-2 p-2 bg-light rounded">
                      <span>📏</span>
                      <span className="small">{route.distance}m distance</span>
                    </div>
                  </div>
                  <hr />
                  <p className="small fw-bold text-muted mb-2">🛤️ YOUR ROUTE:</p>
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {route.path.map((locId, idx) => {
                      const loc = campusLocations.find(l => l.id === locId);
                      let directionText = '';
                      
                      if (idx < route.path.length - 1) {
                        const nextLoc = campusLocations.find(l => l.id === route.path[idx + 1]);
                        const direction = getDirection(loc, nextLoc);
                        const distance = getDistance(loc, nextLoc);
                        directionText = `→ ${direction} (${distance}m)`;
                      }
                      
                      return (
                        <div key={locId} className="mb-3">
                          <div className="d-flex align-items-start gap-2">
                            <div className="d-flex flex-column align-items-center">
                              <div
                                style={{
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  backgroundColor: idx === 0 ? '#198754' : idx === route.path.length - 1 ? '#dc3545' : '#0d6efd',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: 'white',
                                  fontSize: '10px',
                                  fontWeight: 'bold'
                                }}
                              >
                                {idx + 1}
                              </div>
                              {idx < route.path.length - 1 && (
                                <div style={{ width: '3px', height: '30px', backgroundColor: '#dee2e6', borderRadius: '2px' }} />
                              )}
                            </div>
                            <div className="pt-1">
                              <small><strong>{loc.name}</strong></small>
                              {directionText && (
                                <div className="text-muted" style={{ fontSize: '11px', marginTop: '2px' }}>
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
            )}
          </div>

          {/* Map Panel */}
          <div className="col-lg-8">
            <div className="card shadow-lg" style={{ borderRadius: '15px', border: 'none' }}>
              <div className="card-body">
                <h5 className="card-title fw-bold mb-3 text-primary">🗺️ Campus Map</h5>
                <div style={{
                  background: 'linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  height: '700px',
                  position: 'relative',
                  boxShadow: 'inset 0 2px 15px rgba(0,0,0,0.1)'
                }}>
                  <svg width="100%" height="100%" viewBox="0 0 700 700">
                    <defs>
                      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1"/>
                      </pattern>
                      <filter id="shadow">
                        <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.4"/>
                      </filter>
                    </defs>
                    
                    <rect width="700" height="700" fill="url(#grid)"/>
                    
                    {campusPaths.map((path, idx) => {
                      const fromLoc = campusLocations.find(l => l.id === path.from);
                      const toLoc = campusLocations.find(l => l.id === path.to);
                      const isInRoute = route && route.path.includes(path.from) && route.path.includes(path.to) &&
                        Math.abs(route.path.indexOf(path.from) - route.path.indexOf(path.to)) === 1;
                      
                      return (
                        <line
                          key={idx}
                          x1={fromLoc.x}
                          y1={fromLoc.y}
                          x2={toLoc.x}
                          y2={toLoc.y}
                          stroke={isInRoute ? '#667eea' : 'rgba(255,255,255,0.5)'}
                          strokeWidth={isInRoute ? '6' : '3'}
                          strokeDasharray={isInRoute ? '' : '8,4'}
                          opacity="1"
                        />
                      );
                    })}

                    {campusLocations.map(loc => {
                      const isInRoute = route && route.path.includes(loc.id);
                      const isStart = selectedFrom && loc.id === selectedFrom.id;
                      const isEnd = selectedTo && loc.id === selectedTo.id;
                      const size = loc.type === 'gate' ? 18 : (loc.type === 'academic' ? 16 : 14);
                      
                      return (
                        <g key={loc.id} filter="url(#shadow)">
                          {loc.type === 'gate' ? (
                            <rect
                              x={loc.x - size/2}
                              y={loc.y - size/2}
                              width={size}
                              height={size}
                              fill={isStart ? '#198754' : isEnd ? '#dc3545' : getLocationColor(loc.type)}
                              stroke="white"
                              strokeWidth="3"
                              rx="3"
                            />
                          ) : loc.type === 'academic' ? (
                            <rect
                              x={loc.x - size/2}
                              y={loc.y - size/2}
                              width={size}
                              height={size}
                              fill={isStart ? '#198754' : isEnd ? '#dc3545' : isInRoute ? '#667eea' : getLocationColor(loc.type)}
                              stroke="white"
                              strokeWidth="3"
                              rx="3"
                            />
                          ) : loc.type === 'sports' ? (
                            <circle
                              cx={loc.x}
                              cy={loc.y}
                              r={size/2}
                              fill={isStart ? '#198754' : isEnd ? '#dc3545' : isInRoute ? '#667eea' : getLocationColor(loc.type)}
                              stroke="white"
                              strokeWidth="3"
                            />
                          ) : (
                            <polygon
                              points={`${loc.x},${loc.y - size/2} ${loc.x + size/2},${loc.y + size/2} ${loc.x - size/2},${loc.y + size/2}`}
                              fill={isStart ? '#198754' : isEnd ? '#dc3545' : isInRoute ? '#667eea' : getLocationColor(loc.type)}
                              stroke="white"
                              strokeWidth="3"
                            />
                          )}
                          
                          <rect
                            x={loc.x - loc.name.length * 3}
                            y={loc.y - 28}
                            width={loc.name.length * 6}
                            height={16}
                            fill="white"
                            opacity="0.95"
                            rx="4"
                          />
                          <text
                            x={loc.x}
                            y={loc.y - 17}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="800"
                            fill="#1f2937"
                          >
                            {loc.name}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  <div className="card position-absolute bottom-0 start-0 m-3 p-3 shadow" style={{ fontSize: '12px', borderRadius: '12px' }}>
                    <div className="fw-bold mb-2">🎨 Legend</div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div style={{ width: '18px', height: '18px', backgroundColor: '#198754', borderRadius: '3px' }}></div>
                      <span>Start Point</span>
                    </div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div style={{ width: '18px', height: '18px', backgroundColor: '#dc3545', borderRadius: '3px' }}></div>
                      <span>Destination</span>
                    </div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div style={{ width: '18px', height: '18px', backgroundColor: '#0d6efd', borderRadius: '3px' }}></div>
                      <span>Academic Block</span>
                    </div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div style={{ width: '18px', height: '18px', backgroundColor: '#dc3545', borderRadius: '50%' }}></div>
                      <span>Sports Facility</span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <svg width="18" height="18" viewBox="0 0 18 18">
                        <polygon points="9,2 16,16 2,16" fill="#ffc107" />
                      </svg>
                      <span>Other Facility</span>
                    </div>

                    <div style={{ marginTop: 8 }}>
                      <small className="text-muted">Automatic navigation: {navigating ? 'active' : 'inactive'}</small>
                      <div className="small text-muted">Sensors: {sensorAvailable.motion ? 'motion ✓' : 'motion ✕'}, {sensorAvailable.orientation ? 'orientation ✓' : 'orientation ✕'}</div>
                      <div className="small text-muted">Instruction: {instructionText || '—'}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div> 
    </div>
  );
}
