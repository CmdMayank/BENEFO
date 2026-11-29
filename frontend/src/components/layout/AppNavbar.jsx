import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useVoice } from '../../context/VoiceContext';
import { mockNotifications } from '../../data/mockNotifications';
import {
  Mic,
  Bell,
  Globe,
  Search,
  Menu,
  X,
  User,
  ShieldCheck,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export default function AppNavbar({ onToggleMobileSidebar }) {
  const { user } = useAuth();
  const { language, setLanguage, startListening, assistantState } = useVoice();
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  const unreadCount = mockNotifications.filter(n => !n.read).length;

  const handleVoiceQuickTrigger = () => {
    navigate('/assistant');
    startListening();
  };

  return (
    <header className="h-16 sm:h-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
      {/* Left: Mobile Menu Button & Search Input */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Scheme Search Bar */}
        <div className="relative hidden sm:block w-72 md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.target.value.trim()) {
                navigate(`/schemes?search=${encodeURIComponent(e.target.value)}`);
              }
            }}
            placeholder="Search schemes by name or need (e.g. farmer, health)..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-xs md:text-sm text-slate-700 placeholder-slate-400 rounded-xl border border-slate-200/70 focus:outline-none focus:ring-2 focus:ring-purple-400/50 transition-all"
          />
        </div>
      </div>

      {/* Right: Quick Voice Trigger, Notifications, Language, Profile */}
      <div className="flex items-center gap-3">
        {/* Quick Voice Assistant Pill */}
        <button
          onClick={handleVoiceQuickTrigger}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm hover:shadow-md hover:shadow-purple-500/25 transition-all group"
        >
          <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
          <Mic className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Talk to BENEFO</span>
        </button>

        {/* Language Switch */}
        <button
          onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200 transition-colors"
          title="Switch Language (English / हिन्दी)"
        >
          <Globe className="w-3.5 h-3.5 text-purple-600" />
          <span>{language === 'en' ? 'English' : 'हिन्दी'}</span>
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-violet-600 ring-2 ring-white"></span>
            )}
          </button>

          {showNotifications && (
            <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-elevated border border-slate-200/80 p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <Link
                  to="/notifications"
                  onClick={() => setShowNotifications(false)}
                  className="text-xs text-purple-600 hover:text-purple-800 font-medium"
                >
                  View all
                </Link>
              </div>

              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {mockNotifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="py-2.5 text-left">
                    <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{n.description}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Citizen Profile Icon Link */}
        <Link
          to="/profile"
          className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center">
            {user?.avatar || 'RP'}
          </div>
        </Link>
      </div>
    </header>
  );
}
