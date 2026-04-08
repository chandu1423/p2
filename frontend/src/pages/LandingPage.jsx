import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plane, Compass, Activity } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
      className="relative w-full h-full bg-gradient-to-b from-[#0f172a] to-[#020617] overflow-hidden flex flex-col justify-center items-center"
    >
      {/* Animated Stars / Particles background */}
      <div className="absolute inset-0 opacity-40">
        {Array.from({ length: 50 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute bg-white rounded-full"
            style={{
              width: Math.random() * 3 + 1 + 'px',
              height: Math.random() * 3 + 1 + 'px',
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
            }}
            animate={{
              opacity: [0.2, 0.8, 0.2],
            }}
            transition={{
              duration: Math.random() * 3 + 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        ))}
      </div>

      {/* 3D Airplane Flying Animation */}
      <motion.div
        initial={{ x: '-150vw', y: '50vh', rotate: -15, scale: 0.5 }}
        animate={{ x: '150vw', y: '-30vh', rotate: 0, scale: 1.5 }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
        className="absolute z-10 pointer-events-none drop-shadow-[0_0_30px_rgba(6,182,212,0.8)]"
      >
         <Plane size={140} className="text-electric-cyan" strokeWidth={1} fill="currentColor" />
         {/* Trail */}
         <div className="absolute top-1/2 right-1/2 w-64 h-2 bg-gradient-to-l from-electric-cyan to-transparent translate-x-full -translate-y-1/2 blur-sm rounded-full opacity-60"></div>
      </motion.div>

      {/* Hero Content */}
      <div className="z-20 text-center px-4 max-w-4xl">
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
        >
          <h1 className="text-5xl md:text-7xl font-orbitron font-black mb-6 text-transparent bg-clip-text bg-gradient-to-r from-neon-blue via-electric-cyan to-white drop-shadow-[0_0_25px_rgba(59,130,246,0.6)]">
            AIRSPACE COMMAND
          </h1>
          <h2 className="text-xl md:text-2xl font-light text-slate-300 mb-10 max-w-2xl mx-auto tracking-wide">
            Next-gen Volcanic Eruption–Aware Aviation Routing System.
            <br/>Intelligent hazard avoidance powered by AI.
          </h2>
        </motion.div>

        <motion.div 
          className="flex flex-col sm:flex-row gap-6 justify-center mt-12"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.8 }}
        >
          <button 
            onClick={() => navigate('/dashboard')} 
            className="neon-button flex items-center justify-center gap-2 group"
          >
            <Compass className="group-hover:animate-spin" size={20} />
            Start Navigation
          </button>
          
          <button 
            onClick={() => navigate('/analysis')} 
            className="glass-panel hover:bg-slate-800/80 px-6 py-3 rounded-lg font-orbitron font-bold uppercase tracking-wider text-electric-cyan transition-all flex items-center justify-center gap-2 border border-electric-cyan/30 hover:border-electric-cyan hover:shadow-[0_0_15px_rgba(6,182,212,0.4)]"
          >
            <Activity size={20} />
            View Live Map
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
