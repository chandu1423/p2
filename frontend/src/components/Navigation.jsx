import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plane, Map, ShieldAlert } from 'lucide-react';

export default function Navigation() {
  const location = useLocation();
  
  if (location.pathname === '/') return null;

  const links = [
    { path: '/dashboard', label: 'Command Center', icon: <Map size={18} /> },
    { path: '/intelligence', label: 'Threat Intel', icon: <ShieldAlert size={18} /> },
  ];

  return (
    <nav className="px-6 py-4 bg-slate-900/80 backdrop-blur-md border-b border-white/10 z-50 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Plane className="text-electric-cyan" size={24} />
        <span className="font-orbitron font-bold text-lg tracking-widest text-slate-100">
          VAAR<span className="text-electric-cyan">.</span>SYS
        </span>
      </div>
      
      <div className="flex gap-6">
        {links.map((v) => (
          <Link 
            key={v.path} 
            to={v.path} 
            className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-electric-cyan ${
              location.pathname === v.path ? 'text-electric-cyan drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]' : 'text-slate-400'
            }`}
          >
            {v.icon}
            <span>{v.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
