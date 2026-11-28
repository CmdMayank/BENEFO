import React from 'react';
import { Mic, Volume2, Sparkles, AlertCircle } from 'lucide-react';

export default function AiOrb({
  state = 'idle', // 'idle' | 'listening' | 'processing' | 'speaking' | 'error'
  size = 'md',    // 'sm' | 'md' | 'lg' | 'hero'
  onClick,
  showWaveform = true,
  transcript = ""
}) {
  const dimensions = {
    sm: 'w-24 h-24',
    md: 'w-36 h-36',
    lg: 'w-48 h-48',
    hero: 'w-56 h-56 md:w-64 md:h-64'
  };

  const getStatusLabel = () => {
    switch (state) {
      case 'listening': return 'Listening to your voice...';
      case 'processing': return 'Understanding intent & checking schemes...';
      case 'speaking': return 'Speaking response...';
      case 'error': return 'Could not capture audio. Try again.';
      default: return 'Tap to speak with BENEFO';
    }
  };

  const getStatusBadge = () => {
    switch (state) {
      case 'listening':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 animate-pulse"><span className="w-2 h-2 rounded-full bg-rose-600"></span> Live Listening</span>;
      case 'processing':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200"><Sparkles className="w-3.5 h-3.5 animate-spin" /> Processing AI</span>;
      case 'speaking':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"><Volume2 className="w-3.5 h-3.5 animate-pulse" /> Speaking</span>;
      case 'error':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200"><AlertCircle className="w-3.5 h-3.5" /> Mic Alert</span>;
      default:
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80"><span className="w-2 h-2 rounded-full bg-violet-500"></span> Voice Assistant Ready</span>;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center select-none">
      {/* Orb Container */}
      <div className="relative flex items-center justify-center p-6">
        {/* Pulsing Concentric Outer Rings (Active during listening) */}
        {state === 'listening' && (
          <>
            <div className="absolute inset-0 rounded-full border border-purple-400/40 animate-ping opacity-40"></div>
            <div className="absolute -inset-4 rounded-full border-2 border-fuchsia-400/30 animate-pulse"></div>
            <div className="absolute -inset-8 rounded-full border border-purple-300/20"></div>
          </>
        )}

        {/* Ambient Glow Aura */}
        <div className={`absolute rounded-full filter blur-2xl transition-all duration-700 ${
          state === 'listening'
            ? 'w-64 h-64 bg-fuchsia-500/30 scale-110'
            : state === 'processing'
            ? 'w-60 h-60 bg-violet-600/35 animate-spin'
            : state === 'speaking'
            ? 'w-64 h-64 bg-indigo-500/30 scale-105'
            : 'w-48 h-48 bg-purple-500/20 group-hover:bg-purple-500/30'
        }`}></div>

        {/* Core Sphere */}
        <button
          type="button"
          onClick={onClick}
          aria-label={getStatusLabel()}
          className={`relative ${dimensions[size]} rounded-full transition-transform duration-500 active:scale-95 cursor-pointer focus:outline-none focus:ring-4 focus:ring-purple-300/50 flex items-center justify-center group`}
        >
          {/* Multi-layered Glass Sphere Interior */}
          <div className="absolute inset-0 rounded-full overflow-hidden shadow-2xl p-1 bg-gradient-to-tr from-violet-600 via-purple-700 to-fuchsia-500">
            <div className="w-full h-full rounded-full bg-gradient-to-b from-[#1C0D35] via-[#2D1254] to-[#120726] relative flex items-center justify-center overflow-hidden">
              
              {/* Dynamic Inner Fluid Gradients */}
              <div className={`absolute w-32 h-32 rounded-full bg-gradient-to-tr from-purple-500/50 to-pink-500/40 filter blur-lg transition-transform duration-1000 ${
                state === 'listening' ? 'scale-125 animate-pulse' : 'scale-100'
              }`}></div>
              
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent"></div>

              {/* State-Specific Central Visual */}
              <div className="relative z-10 flex flex-col items-center justify-center text-white">
                {state === 'listening' ? (
                  <Mic className="w-10 h-10 md:w-12 md:h-12 text-white animate-bounce" />
                ) : state === 'processing' ? (
                  <Sparkles className="w-10 h-10 md:w-12 md:h-12 text-purple-200 animate-spin" />
                ) : state === 'speaking' ? (
                  <Volume2 className="w-10 h-10 md:w-12 md:h-12 text-fuchsia-200 animate-pulse" />
                ) : (
                  <Mic className="w-9 h-9 md:w-11 md:h-11 text-white/90 group-hover:scale-110 group-hover:text-white transition-all duration-300" />
                )}
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Waveform Equalizer Display */}
      {showWaveform && (
        <div className="flex items-center gap-1.5 h-9 mt-2">
          {[40, 75, 100, 60, 90, 45, 80, 50, 70, 30].map((height, i) => (
            <span
              key={i}
              style={{
                height: state === 'listening' || state === 'speaking'
                  ? `${Math.max(8, height * (0.4 + (i % 3) * 0.25))}px`
                  : '6px',
                transition: 'height 0.15s ease'
              }}
              className={`w-1 rounded-full ${
                state === 'listening'
                  ? 'bg-gradient-to-t from-fuchsia-500 to-rose-400'
                  : state === 'speaking'
                  ? 'bg-gradient-to-t from-purple-500 to-indigo-400'
                  : state === 'processing'
                  ? 'bg-purple-300 animate-pulse'
                  : 'bg-purple-200'
              }`}
            ></span>
          ))}
        </div>
      )}

      {/* Status Badge & Transcript */}
      <div className="mt-3 flex flex-col items-center text-center max-w-sm px-4">
        {getStatusBadge()}
        
        {transcript && (
          <p className="mt-2 text-sm font-medium text-purple-900 bg-purple-50/80 border border-purple-100 rounded-xl px-3.5 py-1.5 shadow-sm">
            "{transcript}"
          </p>
        )}
      </div>
    </div>
  );
}
