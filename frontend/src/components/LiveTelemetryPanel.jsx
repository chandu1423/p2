import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Activity, CheckCircle, Navigation } from 'lucide-react';

export default function LiveTelemetryPanel({ 
  journeyPct, 
  riskState, // 'safe' | 'warning' | 'danger' 
  routeId 
}) {
  const isSafe = riskState === 'safe';
  const isDanger = riskState === 'danger';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="w-96 glass-panel p-5 overflow-hidden relative"
    >
      {/* Background glow matching state */}
      <div 
        className={`absolute inset-0 opacity-20 pointer-events-none transition-colors duration-1000 ${
          isDanger ? 'bg-alert-red' : isSafe ? 'bg-emerald-500' : 'bg-amber-500'
        }`}
      ></div>
      
      <div className="relative z-10">
        <div className="flex justify-between items-center mb-4">
           <h3 className="text-lg font-orbitron font-bold text-slate-100 flex items-center gap-2">
             <Activity className="text-electric-cyan" size={20} /> 
             LIVE TELEMETRY
           </h3>
           <span className="font-mono text-electric-cyan text-xs px-2 py-1 bg-electric-cyan/10 rounded border border-electric-cyan/30">
             VAAR-{routeId?.toUpperCase() || 'SYS'}
           </span>
        </div>

        <AnimatePresence mode="wait">
          {isDanger ? (
             <motion.div 
               key="danger"
               initial={{ opacity: 0, y: -10 }} 
               animate={{ opacity: 1, y: 0 }} 
               exit={{ opacity: 0, y: 10 }}
               className="w-full p-4 rounded-xl border-2 border-alert-red bg-alert-red/20 danger-pulse flex items-start gap-3 shadow-[#f43f5e_0_0_20px] mb-5"
             >
               <AlertTriangle className="text-alert-red animate-bounce shrink-0 mt-1" size={24} />
               <div>
                 <h4 className="text-alert-red font-orbitron font-bold uppercase tracking-widest text-sm">Hazard Intercept</h4>
                 <p className="text-red-200 text-xs mt-1">Volcanic ash parameters exceeded. Route integrity compromised. Rerouting required immediately.</p>
               </div>
             </motion.div>
          ) : isSafe ? (
             <motion.div 
               key="safe"
               initial={{ opacity: 0, y: -10 }} 
               animate={{ opacity: 1, y: 0 }} 
               exit={{ opacity: 0, y: 10 }}
               className="w-full p-4 rounded-xl border border-emerald-500/50 bg-emerald-500/10 flex items-start gap-3 mb-5"
             >
               <CheckCircle className="text-emerald-400 shrink-0 mt-1" size={24} />
               <div>
                 <h4 className="text-emerald-400 font-orbitron font-bold uppercase tracking-widest text-sm">Airspace Clear</h4>
                 <p className="text-emerald-100/70 text-xs mt-1">No active environmental hazards detected on primary operational vector.</p>
               </div>
             </motion.div>
          ) : (
             <motion.div 
               key="warning"
               initial={{ opacity: 0, y: -10 }} 
               animate={{ opacity: 1, y: 0 }} 
               exit={{ opacity: 0, y: 10 }}
               className="w-full p-4 rounded-xl border border-amber-500/50 bg-amber-500/10 flex items-start gap-3 mb-5"
             >
               <AlertTriangle className="text-amber-400 shrink-0 mt-1" size={24} />
               <div>
                 <h4 className="text-amber-400 font-orbitron font-bold uppercase tracking-widest text-sm">Caution</h4>
                 <p className="text-amber-100/70 text-xs mt-1">Approaching active seismic variables. Increased monitoring enabled.</p>
               </div>
             </motion.div>
          )}
        </AnimatePresence>

        {/* Progress Bar */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <h4 className="font-inter text-slate-400 uppercase tracking-widest text-[10px] font-bold flex items-center gap-1">
              <Navigation size={12} /> Flight Progress
            </h4>
            <span className="font-mono text-electric-cyan text-xs">{Math.floor(journeyPct)}%</span>
          </div>
          <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] border border-white/5">
            <motion.div 
              className={`h-full ${
                isDanger ? 'bg-gradient-to-r from-red-600 to-alert-red' : 
                isSafe ? 'bg-gradient-to-r from-emerald-600 to-emerald-400' : 'bg-gradient-to-r from-amber-600 to-amber-400'
              }`}
              style={{ width: `${journeyPct}%` }}
              layout
              transition={{ type: 'spring', stiffness: 50, damping: 20 }}
            >
               {/* Highlight glare */}
               <div className="w-full h-1/2 bg-white/20"></div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
