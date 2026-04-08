import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Activity, CheckCircle } from 'lucide-react';

export default function RealTimeAnalysisPage() {
  const [simulationState, setSimulationState] = useState('safe'); // 'safe' | 'warning' | 'danger'
  const [journeyPct, setJourneyPct] = useState(20);

  // Fake a live simulation for demo purposes, demonstrating cinematic dynamic UI feedback
  useEffect(() => {
    const interval = setInterval(() => {
      setJourneyPct(prev => {
        const next = Math.min(prev + 1, 100);
        if (next > 40 && next < 60) setSimulationState('warning');
        else if (next >= 60 && next < 80) setSimulationState('danger');
        else setSimulationState('safe');
        return next;
      });
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const isSafe = simulationState === 'safe';
  const isDanger = simulationState === 'danger';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.5 }}
      className="w-full h-full p-6 lg:p-10 flex flex-col items-center bg-dark-bg relative overflow-hidden"
    >
      {/* Dynamic Background Glow */}
      <motion.div
         className="absolute inset-0 z-0 opacity-20"
         animate={{ 
           background: isDanger ? 'radial-gradient(circle at 50% 50%, #f43f5e 0%, transparent 70%)' : 
                       (isSafe ? 'radial-gradient(circle at 50% 50%, #10b981 0%, transparent 70%)' : 
                       'radial-gradient(circle at 50% 50%, #f59e0b 0%, transparent 70%)')
         }}
         transition={{ duration: 1 }}
      />

      <div className="z-10 w-full max-w-5xl flex flex-col gap-6">
        <div className="flex justify-between items-center bg-slate-900/60 backdrop-blur-lg p-5 rounded-2xl border border-white/5">
           <h2 className="text-2xl font-orbitron font-bold text-slate-100 flex items-center gap-3">
             <Activity className="text-electric-cyan" /> 
             LIVE FLIGHT TELEMETRY
           </h2>
           <span className="font-mono text-electric-cyan">FLT-VAAR-909</span>
        </div>

        <AnimatePresence mode="wait">
          {isDanger ? (
             <motion.div 
               key="danger"
               initial={{ y: -20, opacity: 0 }} 
               animate={{ y: 0, opacity: 1 }} 
               exit={{ y: -20, opacity: 0 }}
               className="w-full p-6 rounded-2xl border-2 border-alert-red bg-alert-red/10 danger-pulse flex items-center justify-center gap-4 shadow-[#f43f5e_0_0_30px]"
             >
               <AlertTriangle className="text-alert-red h-10 w-10 animate-bounce" />
               <div>
                 <h3 className="text-alert-red font-orbitron font-bold text-xl uppercase tracking-widest">Hazard Detected</h3>
                 <p className="text-red-200 mt-1">Volcanic ash cloud intercept within 200nm. Rerouting sequence highly recommended.</p>
               </div>
             </motion.div>
          ) : isSafe ? (
             <motion.div 
               key="safe"
               initial={{ y: -20, opacity: 0 }} 
               animate={{ y: 0, opacity: 1 }} 
               exit={{ y: -20, opacity: 0 }}
               className="w-full p-6 rounded-2xl border border-emerald-500/50 bg-emerald-500/10 flex items-center justify-center gap-4"
             >
               <CheckCircle className="text-emerald-400 h-8 w-8" />
               <div>
                 <h3 className="text-emerald-400 font-orbitron font-bold text-lg uppercase tracking-widest">Airspace Clear</h3>
                 <p className="text-emerald-100/70 mt-1">No active hazards detected in immediate flight path.</p>
               </div>
             </motion.div>
          ) : (
             <motion.div 
               key="warning"
               initial={{ y: -20, opacity: 0 }} 
               animate={{ y: 0, opacity: 1 }} 
               exit={{ y: -20, opacity: 0 }}
               className="w-full p-6 rounded-2xl border border-amber-500/50 bg-amber-500/10 flex items-center justify-center gap-4"
             >
               <AlertTriangle className="text-amber-400 h-8 w-8" />
               <div>
                 <h3 className="text-amber-400 font-orbitron font-bold text-lg uppercase tracking-widest">Caution</h3>
                 <p className="text-amber-100/70 mt-1">Approaching active seismic zone. Monitoring telemetry.</p>
               </div>
             </motion.div>
          )}
        </AnimatePresence>

        <div className="glass-panel p-8 mt-4">
          <h4 className="font-inter text-slate-400 uppercase tracking-widest text-sm font-semibold mb-4">Journey Progress</h4>
          <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
            <motion.div 
              className={`h-full ${isDanger ? 'bg-alert-red' : (isSafe ? 'bg-emerald-500' : 'bg-amber-500')}`}
              style={{ width: `${journeyPct}%` }}
              layout
              transition={{ type: 'spring', stiffness: 50 }}
            />
          </div>
          <div className="flex justify-between mt-2 font-mono text-sm text-slate-400">
            <span>DEP (Origin)</span>
            <span>{Math.floor(journeyPct)}%</span>
            <span>ARR (Dest)</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
