import React from 'react';
import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', variant = 'default', showTagline = false }) {
  const sizeClasses = {
    sm: 'text-lg',
    md: 'text-xl md:text-2xl',
    lg: 'text-2xl md:text-3xl'
  };

  const orbSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11'
  };

  return (
    <Link to="/" className="flex items-center gap-2.5 group select-none">
      {/* Visual Identity Symbol - Animated Soundwave Spark Emblem */}
      <div className={`relative ${orbSizes[size]} rounded-xl bg-gradient-to-tr from-violet-600 via-purple-600 to-fuchsia-500 p-0.5 shadow-md shadow-purple-500/25 group-hover:shadow-purple-500/40 transition-all duration-300 flex items-center justify-center overflow-hidden`}>
        <div className="w-full h-full bg-[#1A0B2E] rounded-[10px] flex items-center justify-center relative overflow-hidden">
          {/* Subtle internal gradient glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30"></div>
          
          {/* Dynamic Voice Bars in Logo */}
          <div className="flex items-center gap-0.5 relative z-10">
            <span className="w-0.5 h-2.5 bg-violet-300 rounded-full animate-pulse"></span>
            <span className="w-0.5 h-4 bg-white rounded-full"></span>
            <span className="w-0.5 h-5 bg-fuchsia-300 rounded-full"></span>
            <span className="w-0.5 h-3 bg-white rounded-full"></span>
            <span className="w-0.5 h-2 bg-violet-300 rounded-full animate-pulse"></span>
          </div>
        </div>
      </div>

      {/* Wordmark */}
      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className={`font-bold tracking-tight text-slate-900 font-sans ${sizeClasses[size]}`}>
            BENE<span className="text-violet-600">FO</span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-700 border border-violet-200/60 hidden sm:inline-block">
            AI
          </span>
        </div>
        {showTagline && (
          <span className="text-[11px] text-slate-500 font-medium tracking-normal -mt-0.5">
            Voice-First Citizen Benefits
          </span>
        )}
      </div>
    </Link>
  );
}
