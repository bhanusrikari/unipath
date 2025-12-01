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
  { id: 12, name: "A Block", x: 320, y: 480, type: "academic" }, // A Block kept separate
  { id: 13, name: "D Block", x: 380, y: 520, type: "academic" },
  { id: 14, name: "P/G Block", x: 280, y: 520, type: "academic" },
  // removed CR Block, Gym, Theatre as requested
  { id: 15, name: "Silicon Bhavan", x: 320, y: 620, type: "academic" } // separate from A Block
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
  { from: 11, to: 14, distance: 90 }, { from: 14, to: 15, distance: 120 },
  { from: 10, to: 13, distance: 120 }, { from: 14, to: 15, distance: 110 },
  // extra connectors to keep navigation flexible
  { from: 3, to: 10, distance: 160 }, { from: 5, to: 11, distance: 180 },
  { from: 6, to: 8, distance: 70 }, { from: 8, to: 11, distance: 120 },
  { from: 10, to: 13, distance: 160 }, { from: 11, to: 15, distance: 200 }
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
const getLocationById = (id) => campusLocations.find(c => c.id === id);
const vectorBearing = (from, to) => {
  // return bearing in degrees (0..360) where 0 east, 90 south etc. We'll convert to compass later
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // atan2(y,x) returns radians; convert to degrees
  let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg; // 0..360, 0 = east, 90 = south
};
const normalizeDeg = (d) => {
  d = d % 360;
  if (d < 0) d += 360;
  return d;
};
const angleDifference = (a, b) => {
  // smallest signed difference a - b in range -180..180
  let diff = normalizeDeg(a) - normalizeDeg(b);
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
};

/* ---------- Main Component ---------- */
export default function InteractiveNav() {
  // UI states
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [route, setRoute] = useState(null); // {path: [ids], distance}
  const [segmentIndex, setSegmentIndex] = useState(0); // which edge in path we're currently navigating
  const [instructionText, setInstructionText] = useState("");
  const [navigating, setNavigating] = useState(false);

  // sensor & simulation
  const [mode, setMode] = useState("simulated"); // "simulated" or "sensors"
  const [stepLength, setStepLength] = useState(0.7); // meters per step default
  const stepsCountRef = useRef(0);
  const targetStepsRef = useRef(0);
  const [lastStepTime, setLastStepTime] = useState(0);
  const [heading, setHeading] = useState(null);
  const motionHandlerRef = useRef(null);
  const orientHandlerRef = useRef(null);
  const [sensorAvailable, setSensorAvailable] = useState({ motion: false, orientation: false });

  // step detection config
  const accelBufferRef = useRef([]);
  const accelLastPeakTime = useRef(0);
  const minStepGap = 300; // ms between steps to avoid double counting
  const peakThreshold = 1.1; // m/s^2 threshold for Z accel peaks (tune if noisy)

  // speech helper
  const speak = (text) => {
    try {
      if (!text) return;
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {
      console.warn("Speech failed", e);
    }
  };

  // vibration helper
  const vibrate = (ms = 200) => {
    if (navigator.vibrate) navigator.vibrate(ms);
  };

  // start sensors (request permission on iOS if needed)
  const startSensors = async () => {
    // DeviceMotion
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      // iOS 13+ requires permission via user gesture
      try {
        const perm = await DeviceMotionEvent.requestPermission();
        if (perm === "granted") {
          setSensorAvailable(s => ({ ...s, motion: true }));
        } else {
          setSensorAvailable(s => ({ ...s, motion: false }));
        }
      } catch (e) {
        setSensorAvailable(s => ({ ...s, motion: false }));
      }
    } else if (typeof window !== "undefined" && "DeviceMotionEvent" in window) {
      setSensorAvailable(s => ({ ...s, motion: true }));
    } else setSensorAvailable(s => ({ ...s, motion: false }));

    // DeviceOrientation
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm === "granted") {
          setSensorAvailable(s => ({ ...s, orientation: true }));
        } else setSensorAvailable(s => ({ ...s, orientation: false }));
      } catch (e) {
        setSensorAvailable(s => ({ ...s, orientation: false }));
      }
    } else if (typeof window !== "undefined" && "DeviceOrientationEvent" in window) {
      setSensorAvailable(s => ({ ...s, orientation: true }));
    } else setSensorAvailable(s => ({ ...s, orientation: false }));

    // attach handlers if allowed
    if (sensorAvailable.motion || "DeviceMotionEvent" in window) {
      const onMotion = (ev) => {
        // use accelerationIncludingGravity or acceleration if available
        const acc = ev.acceleration || ev.accelerationIncludingGravity;
        if (!acc) return;
        const ax = acc.x || 0;
        const ay = acc.y || 0;
        const az = acc.z || 0;
        const mag = Math.sqrt(ax * ax + ay * ay + az * az);

        // push into small buffer for smoothing
        accelBufferRef.current.push({ t: Date.now(), v: mag });
        if (accelBufferRef.current.length > 10) accelBufferRef.current.shift();

        // simple peak detection on magnitude
        const last = accelBufferRef.current[accelBufferRef.current.length - 1];
        const prev = accelBufferRef.current[accelBufferRef.current.length - 2];
        if (!prev) return;

        // detect upward peak crossing threshold
        if (prev.v < peakThreshold && last.v >= peakThreshold) {
          const now = Date.now();
          if (now - accelLastPeakTime.current > minStepGap) {
            accelLastPeakTime.current = now;
            // count step only if navigating real mode
            if (navigating && mode === "sensors") {
              stepsCountRef.current += 1;
              // if we've reached required steps for the segment:
              if (stepsCountRef.current >= targetStepsRef.current) {
                // mark segment as reached
                onSegmentReached();
              }
            }
          }
        }
      };
      window.addEventListener("devicemotion", onMotion);
      motionHandlerRef.current = onMotion;
    }

    if (sensorAvailable.orientation || "DeviceOrientationEvent" in window) {
      const onOrient = (ev) => {
        // alpha: rotation around z axis (0..360) but orientation varies by device.
        // We'll use alpha as heading (may require device to be held flat).
        const alpha = ev.alpha;
        if (alpha != null) {
          // convert alpha to "heading" in degrees where 0..360
          // Some devices give alpha relative to magnetic north; this is approximate.
          setHeading(normalizeDeg(alpha));
        }
      };
      window.addEventListener("deviceorientation", onOrient);
      orientHandlerRef.current = onOrient;
    }
  };

  // stop sensors
  const stopSensors = () => {
    if (motionHandlerRef.current) {
      window.removeEventListener("devicemotion", motionHandlerRef.current);
      motionHandlerRef.current = null;
    }
    if (orientHandlerRef.current) {
      window.removeEventListener("deviceorientation", orientHandlerRef.current);
      orientHandlerRef.current = null;
    }
    setHeading(null);
  };

  // cleanup sensors on unmount
  useEffect(() => {
    return () => {
      stopSensors();
    };
  }, []);

  // find route when user clicks start
  const handleStartNavigation = () => {
    if (!start || !end) {
      alert("Pick start and destination.");
      return;
    }
    const pathResult = findPath(Number(start), Number(end));
    if (!pathResult) {
      speak("No route found between those points.");
      return;
    }
    setRoute(pathResult);
    setSegmentIndex(0);
    stepsCountRef.current = 0;
    targetStepsRef.current = 0;
    setNavigating(true);

    // if user requests sensors mode, start sensors
    if (mode === "sensors") startSensors();

    // begin first segment after small delay
    setTimeout(() => beginSegment(0, pathResult), 400);
  };

  // compute meters -> steps estimate using stepLength
  const metersToSteps = (meters) => Math.max(1, Math.ceil(meters / stepLength));

  // called to start navigating a segment (index i = which edge: path[i] -> path[i+1])
  const beginSegment = (i, pathResult = route) => {
    if (!pathResult) return;
    if (i >= pathResult.path.length - 1) {
      // arrived (no more segments)
      speak("You have arrived at your destination.");
      setInstructionText("🎉 You have arrived.");
      vibrate(300);
      setNavigating(false);
      stopSensors();
      return;
    }

    const fromId = pathResult.path[i];
    const toId = pathResult.path[i + 1];
    const from = getLocationById(fromId);
    const to = getLocationById(toId);
    const segEdge = campusPaths.find(p => (p.from === fromId && p.to === toId) || (p.to === fromId && p.from === toId));
    const segMeters = segEdge ? segEdge.distance : Math.round(Math.hypot(to.x - from.x, to.y - from.y));
    const stepsNeeded = metersToSteps(segMeters);

    // compute bearing of segment in degrees (0..360)
    const segBearing = vectorBearing(from, to); // 0 = east, 90 = south
    // convert segment bearing to a "forward heading" in the same system as device alpha:
    // Device alpha interpretation differs across devices; we will compare relative angles only.
    const humanDirection = (headingDeg) => {
      // compute angle difference between where user is facing (headingDeg) and required segment bearing
      const diff = angleDifference(segBearing, headingDeg || 0); // signed
      // decide instruction words
      const absDiff = Math.abs(diff);
      if (absDiff <= 30) return "Go straight";
      if (diff > 30 && diff <= 150) return "Turn right";
      if (diff < -30 && diff >= -150) return "Turn left";
      if (absDiff > 150) return "Make a U-turn";
      return "Continue";
    };

    // reset step counters for this segment
    stepsCountRef.current = 0;
    targetStepsRef.current = stepsNeeded;

    // produce an instruction using heading if we have it
    const dirText = heading ? humanDirection(heading) : "Walk";
    const spoken = `${dirText} for about ${segMeters} meters towards ${to.name}.`;
    setInstructionText(spoken);
    speak(spoken);
    vibrate(120);

    // In simulated mode we don't rely on sensors; simulated button will advance by one segment
    if (mode === "simulated") {
      // set targetSteps so simulate button knows how many "virtual" steps to show
      targetStepsRef.current = stepsNeeded;
    } else {
      // in sensor mode, sensors will increment stepsCountRef; if device orientation exists we may prompt user to face direction
      if (!heading) {
        // ask user to align phone if heading unknown
        speak("Please hold your phone flat and face the direction you want to walk.");
      } else {
        const alignText = humanDirection(heading) === "Go straight" ? "You are facing the direction — start walking." : `Please turn ${humanDirection(heading).replace("Turn ", "")} to face the route and then start walking.`;
        speak(alignText);
      }
    }

    // save current segment index
    setSegmentIndex(i);
  };

  // called when sensors (or simulation) detect the segment is reached
  const onSegmentReached = () => {
    // brief confirmation, advance to next segment
    vibrate(200);
    speak("Segment complete.");
    setInstructionText("Segment complete. Preparing next instruction...");
    // advance after small delay
    setTimeout(() => {
      const nextIndex = segmentIndex + 1;
      setSegmentIndex(nextIndex);
      beginSegment(nextIndex, route);
    }, 700);
  };

  // simulate a step or finishing a segment in simulated mode
  const simulateStep = () => {
    if (!route || !navigating) {
      speak("Start navigation first to simulate steps.");
      return;
    }
    if (mode !== "simulated") {
      speak("Switch to Simulated mode to use the simulate button.");
      return;
    }
    // increment a virtual step count; when it reaches targetSteps move to next segment
    stepsCountRef.current += 1;
    const remaining = Math.max(0, targetStepsRef.current - stepsCountRef.current);
    setInstructionText(`Simulated steps: ${stepsCountRef.current}/${targetStepsRef.current} — ${remaining} steps remaining`);
    if (stepsCountRef.current >= targetStepsRef.current) {
      onSegmentReached();
    }
  };

  // stop navigation
  const cancelNavigation = () => {
    setNavigating(false);
    setRoute(null);
    setInstructionText("");
    stepsCountRef.current = 0;
    targetStepsRef.current = 0;
    setSegmentIndex(0);
    stopSensors();
    speak("Navigation cancelled.");
  };

  // UI helpers for lists
  const locationOptions = campusLocations.map(l => ({ id: l.id, name: l.name }));

  // render
  return (
    <div style={{ padding: 18, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h2 style={{ marginBottom: 6 }}>UNIPATH — Interactive Navigation (Anchor Steps)</h2>
      <p style={{ marginTop: 0, color: "#444" }}>Choose start & destination, then pick mode (Simulated or Sensors). The voice will guide you step-by-step and wait for you to reach each segment.</p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <div>
          <label className="form-label small">Start</label>
          <select className="form-select" value={start} onChange={(e) => setStart(e.target.value)}>
            <option value="">Select start</option>
            {locationOptions.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>

        <div>
          <label className="form-label small">Destination</label>
          <select className="form-select" value={end} onChange={(e) => setEnd(e.target.value)}>
            <option value="">Select destination</option>
            {locationOptions.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>

        <div>
          <label className="form-label small">Mode</label>
          <select className="form-select" value={mode} onChange={(e) => {
            const m = e.target.value;
            if (m === "sensors") {
              // attempt to enable sensors
              startSensors();
            } else stopSensors();
            setMode(m);
          }}>
            <option value="simulated">Simulated (demo)</option>
            <option value="sensors">Sensors (real walking)</option>
          </select>
        </div>

        <div style={{ minWidth: 200 }}>
          <label className="form-label small">Step length (meters) — calibrate for you</label>
          <input type="number" step="0.05" min="0.4" max="1.2" value={stepLength} onChange={(e) => setStepLength(Number(e.target.value) || 0.7)} className="form-control" />
          <div className="small text-muted">Default 0.7m. Increase if you have long strides.</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button className="btn btn-primary" onClick={handleStartNavigation} disabled={!start || !end || navigating}>Start Navigation</button>
        <button className="btn btn-outline-secondary" onClick={cancelNavigation} disabled={!navigating}>Cancel</button>
        {mode === "simulated" && <button className="btn btn-success" onClick={simulateStep} disabled={!navigating}>Simulate Step</button>}
      </div>

      <div style={{ borderRadius: 8, padding: 12, background: "#fff", boxShadow: "0 4px 14px rgba(0,0,0,0.06)" }}>
        <div style={{ marginBottom: 8, fontWeight: 700 }}>Instruction</div>
        <div style={{ minHeight: 44 }}>{instructionText || "No active instruction"}</div>

        <div style={{ marginTop: 12 }}>
          <div className="small text-muted">Current segment index: {segmentIndex} {route ? ` / ${route.path.length - 1}` : ""}</div>
          {route && (
            <div style={{ marginTop: 8 }}>
              <div className="small fw-bold">Route:</div>
              <div className="small">{route.path.map(id => getLocationById(id).name).join(" → ")}</div>
              <div className="small text-muted">Total distance: {route.distance} meters</div>
            </div>
          )}
        </div>

        <div style={{ marginTop: 8 }}>
          <div className="small fw-bold">Sensors status:</div>
          <div className="small text-muted">Motion: {sensorAvailable.motion ? "available" : "not available"} • Orientation: {sensorAvailable.orientation ? "available" : "not available"}</div>
          <div className="small text-muted">Mode: {mode}</div>
        </div>
      </div>

      {/* Optional small campus map preview (static, your existing svg can be plugged in) */}
      <div style={{ marginTop: 18 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Campus Preview (static)</div>
        <div style={{ borderRadius: 8, overflow: "hidden", border: "1px solid #eee", height: 420 }}>
          <svg width="100%" height="100%" viewBox="0 0 700 700">
            <rect width="700" height="700" fill="#f4f7fb" />
            {/* paths */}
            {campusPaths.map((p, i) => {
              const a = campusLocations.find(l => l.id === p.from);
              const b = campusLocations.find(l => l.id === p.to);
              return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#cbd5e1" strokeWidth="3" strokeDasharray="6,4" />;
            })}
            {/* nodes */}
            {campusLocations.map(loc => (
              <g key={loc.id}>
                <circle cx={loc.x} cy={loc.y} r={10} fill="#2563eb" stroke="#fff" strokeWidth="2" />
                <text x={loc.x} y={loc.y - 16} fontSize="11" textAnchor="middle" fill="#0f172a">{loc.name}</text>
              </g>
            ))}
            {/* highlight start / end if selected */}
            {start !== "" && (() => {
              const s = campusLocations.find(l => l.id === Number(start));
              return <circle cx={s.x} cy={s.y} r={14} fill="rgba(16,185,129,0.18)" stroke="#10b981" strokeWidth="2" />;
            })()}
            {end !== "" && (() => {
              const e = campusLocations.find(l => l.id === Number(end));
              return <circle cx={e.x} cy={e.y} r={14} fill="rgba(239,68,68,0.12)" stroke="#ef4444" strokeWidth="2" />;
            })()}
          </svg>
        </div>
      </div>
    </div>
  );
}
