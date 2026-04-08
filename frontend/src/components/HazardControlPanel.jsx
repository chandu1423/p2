import React from 'react';
import { motion } from 'framer-motion';
import { Sliders, AlertOctagon } from 'lucide-react';

export default function HazardControlPanel({ hazardParams, setHazardParams }) {
  const handleChange = (key, value) => {
    setHazardParams(prev => ({ ...prev, [key]: Number(value) }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      className="w-80 glass-panel p-5 overflow-hidden"
    >
      <h3 className="text-sm uppercase tracking-widest text-slate-200 font-bold mb-4 flex items-center gap-2 border-b border-white/10 pb-3">
        <AlertOctagon size={16} className="text-alert-red" />
        Sensor Array Controls
      </h3>
      
      <div className="space-y-4">
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-mono text-slate-400 uppercase">Seismic (EQ)</label>
            <span className="text-xs text-electric-cyan font-bold">{hazardParams.eq} M</span>
          </div>
          <input 
            type="range" min="0" max="9" step="0.1"
            value={hazardParams.eq} 
            onChange={(e) => handleChange('eq', e.target.value)}
            className="w-full accent-electric-cyan h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-mono text-slate-400 uppercase">SO₂ Emissions</label>
            <span className="text-xs text-amber-400 font-bold">{hazardParams.so2} kt</span>
          </div>
          <input 
            type="range" min="0" max="500" step="10"
            value={hazardParams.so2} 
            onChange={(e) => handleChange('so2', e.target.value)}
            className="w-full accent-amber-400 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-mono text-slate-400 uppercase">Thermal Index</label>
            <span className="text-xs text-alert-red font-bold">{hazardParams.thermal} °C</span>
          </div>
          <input 
            type="range" min="0" max="1000" step="10"
            value={hazardParams.thermal} 
            onChange={(e) => handleChange('thermal', e.target.value)}
            className="w-full accent-alert-red h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
          />
        </div>
        
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-mono text-slate-400 uppercase">Ground Uplift</label>
            <span className="text-xs text-emerald-400 font-bold">{hazardParams.uplift} cm</span>
          </div>
          <input 
            type="range" min="0" max="50" step="1"
            value={hazardParams.uplift} 
            onChange={(e) => handleChange('uplift', e.target.value)}
            className="w-full accent-emerald-400 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
    </motion.div>
  );
}
