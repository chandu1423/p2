import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRightLeft, GitMerge } from 'lucide-react';
import MapComponent from '../components/MapComponent';

export default function ReroutingVisualizationPage() {
  // Hardcoded coordinates for cinematic visualization
  const [routeState, setRouteState] = useState('initial'); // 'initial' | 'calculating' | 'rerouted'
  
  const initialRoute = [
    { lat: 28.53, lon: 77.30 }, // DEL
    { lat: 20.00, lon: 85.00 },
    { lat: -6.12, lon: 106.65 } // CGK
  ];
  
  const reroutePath = [
    { lat: 28.53, lon: 77.30 }, // DEL
    { lat: 20.00, lon: 85.00 },
    { lat: -8.74, lon: 115.16 } // DPS (Alternate)
  ];

  const threatVolcano = [{ id: 'krakatoa', name: 'Krakatoa', type: 'Caldera', latitude: -6.10, longitude: 105.42, probability: 0.95, ash_radius_km: 150 }];

  const handleRecalculate = () => {
    setRouteState('calculating');
    setTimeout(() => setRouteState('rerouted'), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full h-full flex flex-col md:flex-row bg-dark-bg"
    >
      {/* Control Panel */}
      <div className="w-full md:w-[450px] p-6 lg:p-10 flex flex-col z-20 border-r border-white/10 bg-slate-900/50 backdrop-blur-xl">
         <h2 className="text-2xl font-orbitron font-bold text-electric-cyan mb-2">
            REROUTE SIMULATOR
         </h2>
         <p className="text-sm text-slate-400 mb-8">Model active rerouting scenarios when danger zones are intercepted.</p>

         <div className="glass-panel p-6 mb-6">
           <div className="flex items-center justify-between mb-4">
              <div className="text-center">
                <p className="font-mono text-xs text-slate-400">ORIGIN</p>
                <p className="font-orbitron font-bold text-xl text-slate-100">DEL</p>
              </div>
              <ArrowRightLeft className="text-electric-cyan opacity-50" />
              <div className="text-center">
                <p className="font-mono text-xs text-slate-400">DEST</p>
                <p className="font-orbitron font-bold text-xl text-slate-100 line-through text-alert-red opacity-80">CGK</p>
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: routeState === 'rerouted' ? 1 : 0 }}
                  className="font-orbitron font-bold text-xl text-emerald-400 mt-1"
                >DPS</motion.p>
              </div>
           </div>
           
           <button 
             onClick={handleRecalculate}
             disabled={routeState !== 'initial'}
             className="neon-button w-full flex items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
           >
             <GitMerge size={18} />
             {routeState === 'initial' ? 'Initialize Auto-Reroute' : routeState === 'calculating' ? 'Calculating Path...' : 'Path Secured'}
           </button>
         </div>

         <div className="flex-1">
            {routeState === 'calculating' && (
              <div className="h-full flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-electric-cyan border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="font-orbitron text-electric-cyan animate-pulse">Analyzing safer vectors...</p>
              </div>
            )}
            {routeState === 'rerouted' && (
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }}
                className="glass-panel p-6 border-emerald-500/30 bg-emerald-500/10"
              >
                <h3 className="text-emerald-400 font-orbitron font-bold mb-2">Reroute Authorized</h3>
                <p className="text-emerald-100/70 text-sm mb-4">New trajectory avoids critical ash radius. Distance increased by +255km. Fuel estimates adjusted.</p>
                <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                   <div className="h-full bg-emerald-400 w-full animate-pulse"></div>
                </div>
              </motion.div>
            )}
         </div>
      </div>

      {/* Map Panel */}
      <div className="flex-1 relative z-10">
         <div className="absolute inset-0 z-0">
           <MapComponent 
             routePoints={routeState === 'initial' ? initialRoute : []} 
             reroutePoints={routeState === 'rerouted' ? reroutePath : []}
             volcanoes={threatVolcano}
           />
         </div>
         {routeState === 'calculating' && (
           <div className="absolute inset-0 z-50 bg-slate-900/50 backdrop-blur-sm pointer-events-none transition-all duration-500"></div>
         )}
         <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_50px_rgba(2,6,23,1)] z-[100]"></div>
      </div>
    </motion.div>
  );
}
