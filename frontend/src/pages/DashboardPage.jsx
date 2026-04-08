import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, ShieldAlert, GitMerge } from 'lucide-react';

import MapComponent from '../components/MapComponent';
import LiveTelemetryPanel from '../components/LiveTelemetryPanel';
import HazardControlPanel from '../components/HazardControlPanel';

export default function DashboardPage() {
  const [appConfig, setAppConfig] = useState(null);
  const [routeId, setRouteId] = useState('');
  const [routePoints, setRoutePoints] = useState([]);
  
  // Unified State
  const [isFlightActive, setIsFlightActive] = useState(false);
  const [journeyPct, setJourneyPct] = useState(0);
  const [riskState, setRiskState] = useState('safe'); 
  
  const [hazardParams, setHazardParams] = useState({
    eq: 3.2,
    so2: 50,
    thermal: 200,
    uplift: 5
  });

  const [previewRoutes, setPreviewRoutes] = useState([]);
  const [optimizedRoute, setOptimizedRoute] = useState(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/config')
      .then(r => r.json())
      .then(setAppConfig)
      .catch(e => console.error("Config fetch error:", e));
  }, []);

  // Simulation Loop
  useEffect(() => {
    let interval;
    if (isFlightActive && journeyPct < 100) {
      interval = setInterval(() => setJourneyPct(p => Math.min(p + 0.5, 100)), 500);
    }
    return () => clearInterval(interval);
  }, [isFlightActive, journeyPct]);

  // Hazard Detection Logic (ML Based prediction)
  useEffect(() => {
    if (!isFlightActive) return;

    const fetchPrediction = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/predict_sensor_risk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(hazardParams)
        });
        const data = await res.json();
        const state = data.risk_state;

        if (state === 'danger') {
          setRiskState('danger');
          generateMockRerouteOptions();
        } else if (state === 'warning') {
          setRiskState('warning');
          setPreviewRoutes([]);
          setOptimizedRoute(null);
        } else {
          setRiskState('safe');
          setPreviewRoutes([]);
          setOptimizedRoute(null);
        }
      } catch (err) {
        console.error("Error predicting risk:", err);
      }
    };

    fetchPrediction();
  }, [hazardParams, isFlightActive]);

  const generateMockRerouteOptions = () => {
    if (!routePoints || routePoints.length === 0 || previewRoutes.length > 0) return;
    
    // Branch from approximately where the plane is now, or slightly ahead
    const numSegments = routePoints.length - 1;
    const branchFloat = Math.min((journeyPct / 100) * numSegments + 0.5, numSegments);
    const branchIndex = Math.floor(branchFloat);
    
    if (branchIndex >= routePoints.length - 1) return;
    
    const branchPoint = routePoints[branchIndex];
    const end = routePoints[routePoints.length - 1];
    const midLon = branchPoint.lon + (end.lon - branchPoint.lon) / 2;

    setPreviewRoutes([
      {
        risk_score: 24,
        distance_add: 120,
        delay_mins: 15,
        points: [branchPoint, { lat: branchPoint.lat - 6, lon: midLon + 3 }, end]
      },
      {
        risk_score: 12,
        distance_add: 340,
        delay_mins: 40,
        points: [branchPoint, { lat: branchPoint.lat + 8, lon: midLon - 2 }, end]
      }
    ]);
  };

  const handleAnalyze = async () => {
    if (!routeId) return;
    try {
      const res = await fetch('http://localhost:8000/api/analyze_route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ route_id: routeId })
      });
      const data = await res.json();
      setRoutePoints(data.points);
      setIsFlightActive(true);
      setJourneyPct(0);
      setRiskState('safe');
      setOptimizedRoute(null);
      setPreviewRoutes([]);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectPreview = (rt) => {
    setOptimizedRoute(rt.points);
    setPreviewRoutes([]); // Hide the options once selected
    setRiskState('safe'); // Path is now safe
    setJourneyPct(0); // Reset journey simulation to follow the new path from the current position
  };

  return (
    <div className="w-full h-full relative bg-black">
      {/* Permanent Fullscreen Map */}
      <div className="absolute inset-0 z-0">
         <MapComponent 
           routePoints={routePoints} 
           previewRoutes={previewRoutes}
           optimizedRoute={optimizedRoute}
           volcanoes={appConfig?.volcanoes}
           journeyPct={journeyPct}
           riskState={riskState}
           onSelectPreview={handleSelectPreview}
         />
      </div>

      {/* UI Overlays */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col p-6">
        
        <div className="flex justify-between items-start">
          {/* Top Left: Command Control */}
          <motion.div 
            initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            className="w-80 glass-panel p-5 pointer-events-auto"
          >
            <h2 className="text-xl font-orbitron font-bold text-electric-cyan mb-1">COMMAND CENTER</h2>
            <p className="text-xs text-slate-400 mb-4">Select route to initialize simulation.</p>
            
            <select 
              className="w-full bg-slate-900/50 border border-electric-cyan/30 rounded px-3 py-2 text-slate-200 text-sm mb-3 focus:outline-none focus:border-electric-cyan"
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
            >
              <option value="">-- Set Base Route --</option>
              {appConfig?.routes?.map(r => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            
            <button 
              className="neon-button w-full text-xs py-2 flex justify-center gap-2"
              onClick={handleAnalyze}
            >
              <Compass size={14} /> Initialize
            </button>
          </motion.div>

          {/* Top Right: Telemetry */}
          <AnimatePresence>
            {isFlightActive && (
              <motion.div className="pointer-events-auto">
                 <LiveTelemetryPanel 
                   journeyPct={journeyPct} 
                   riskState={riskState} 
                   routeId={routeId}
                 />
                 
                 {/* Reroute Warning Widget directly underneath Telemetry */}
                 <AnimatePresence>
                    {riskState === 'danger' && !optimizedRoute && (
                      <motion.div
                         style={{ transformOrigin: "top left" }}
                         initial={{ height: 0, opacity: 0, rotateX: -90, z: -100, transformPerspective: 800 }}
                         animate={{ height: 'auto', opacity: 1, rotateX: 0, z: 0, marginTop: '1rem', transition: { type: "spring", stiffness: 150, damping: 15 } }}
                         exit={{ height: 0, opacity: 0, rotateX: 90, margin: 0, transition: { duration: 0.2 } }}
                         className="glass-panel p-4 bg-slate-900/90 border border-amber-500 overflow-hidden shadow-[0_10px_30px_rgba(245,158,11,0.2)]"
                      >
                         <h4 className="font-orbitron font-bold text-amber-500 flex items-center gap-2 mb-2">
                           <GitMerge size={16} /> OptReroute AI
                         </h4>
                         <p className="text-slate-300 text-xs mb-3">
                           Hazards detected on primary vector. Alternate trajectory overlays plotted on map. Click highlighted path to authorize.
                         </p>
                      </motion.div>
                    )}
                    {optimizedRoute && (
                      <motion.div
                         style={{ transformOrigin: "top left" }}
                         initial={{ height: 0, opacity: 0, rotateX: -90, z: -100, transformPerspective: 800 }}
                         animate={{ height: 'auto', opacity: 1, rotateX: 0, z: 0, marginTop: '1rem', transition: { type: "spring", stiffness: 150, damping: 15 } }}
                         exit={{ height: 0, opacity: 0, rotateX: 90, margin: 0, transition: { duration: 0.2 } }}
                         className="glass-panel p-4 bg-slate-900/90 border border-emerald-500 overflow-hidden shadow-[0_10px_30px_rgba(16,185,129,0.3)]"
                      >
                         <h4 className="font-orbitron font-bold text-emerald-400 flex items-center gap-2 mb-2">
                           <GitMerge size={16} /> OptReroute AI
                         </h4>
                         <p className="text-slate-300 text-xs mb-1">
                           🔄 Reroute Selected – Adjusting Flight Path
                         </p>
                         <p className="text-emerald-500 text-xs font-semibold mt-2">
                           Aircraft auto-aligning to secondary trajectory.
                         </p>
                      </motion.div>
                    )}
                 </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Left: Hazard Controls */}
        <AnimatePresence>
          {isFlightActive && (
            <div className="mt-auto pointer-events-auto pb-4">
               <HazardControlPanel 
                 hazardParams={hazardParams} 
                 setHazardParams={setHazardParams} 
               />
            </div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
