import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mountain, AlertOctagon, Info } from 'lucide-react';

export default function VolcanoIntelligencePage() {
  const [volcanoes, setVolcanoes] = useState([]);

  useEffect(() => {
    fetch('http://localhost:8000/api/config')
      .then(r => r.json())
      .then(data => {
        if (data.volcanoes) {
          // sort by threat level
          setVolcanoes(data.volcanoes.sort((a,b) => b.probability - a.probability));
        }
      });
  }, []);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100 } }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="w-full h-full p-6 lg:p-12 bg-dark-bg overflow-y-auto relative"
    >
      {/* Grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between">
          <div>
            <h2 className="text-3xl font-orbitron font-bold text-slate-100 flex items-center gap-3">
              <AlertOctagon className="text-alert-red" size={32} /> 
              THREAT INTELLIGENCE
            </h2>
            <p className="text-slate-400 mt-2 font-light">Global seismic and volcanic activity matrix for aviation hazard correlation.</p>
          </div>
          <div className="mt-4 md:mt-0 text-electric-cyan font-mono text-sm uppercase flex items-center gap-2 bg-electric-cyan/10 px-4 py-2 rounded-full border border-electric-cyan/30">
            <span className="w-2 h-2 rounded-full bg-electric-cyan animate-pulse"></span> 
            Active Network Sync
          </div>
        </div>

        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {volcanoes.map((v) => (
            <motion.div 
              key={v.id || v.name}
              variants={item}
              whileHover={{ scale: 1.02, y: -5 }}
              className="glass-panel p-6 relative overflow-hidden group"
            >
               <div className={`absolute top-0 left-0 w-full h-1 ${v.probability >= 0.7 ? 'bg-alert-red shadow-[0_0_10px_#f43f5e]' : 'bg-neon-blue'} transition-colors`}></div>
               
               <div className="flex justify-between items-start mb-4">
                 <div>
                   <h3 className="text-xl font-orbitron font-bold text-slate-100 group-hover:text-electric-cyan transition-colors">{v.name}</h3>
                   <p className="text-slate-400 text-sm uppercase tracking-widest">{v.country}</p>
                 </div>
                 <Mountain className={v.probability >= 0.7 ? 'text-alert-red' : 'text-slate-500'} />
               </div>

               <div className="bg-slate-900/50 rounded-lg p-4 mb-4 border border-white/5">
                 <div className="flex justify-between text-sm mb-2">
                   <span className="text-slate-400">Eruption Threat</span>
                   <span className={`font-mono font-bold ${v.probability >= 0.7 ? 'text-alert-red' : 'text-emerald-400'}`}>
                      {(v.probability * 100).toFixed(0)}%
                   </span>
                 </div>
                 <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                   <div 
                     className={`h-full ${v.probability >= 0.7 ? 'bg-alert-red' : 'bg-emerald-400'}`}
                     style={{ width: `${v.probability * 100}%` }}
                   ></div>
                 </div>
               </div>

               <div className="grid grid-cols-2 gap-4 text-sm">
                 <div>
                   <p className="text-slate-500 text-xs uppercase">Volcano Type</p>
                   <p className="text-slate-200 capitalize">{v.type || 'Unknown'}</p>
                 </div>
                 <div>
                   <p className="text-slate-500 text-xs uppercase">Calculated Ash Radius</p>
                   <p className="text-slate-200 font-mono">~{v.ash_radius_km?.toFixed(0)} km</p>
                 </div>
               </div>

               {/* Hover Overlay Details */}
               <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-center items-center p-6 text-center">
                 <Info size={32} className="text-electric-cyan mb-4" />
                 <h4 className="font-orbitron font-bold text-lg mb-2 text-white">System Directive</h4>
                 <p className="text-sm text-slate-300">
                   {v.probability >= 0.7 
                     ? "CRITICAL: Mandatory 150nm offset around this ash projection. Maintain FL350+ if traversing outer bands."
                     : "Monitor parameters. Standard routing authorized."
                   }
                 </p>
               </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
}
