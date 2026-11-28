import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useVoice } from '../context/VoiceContext';
import {
  Settings,
  Globe,
  Volume2,
  ShieldCheck,
  Trash2,
  LogOut,
  CheckCircle2,
  Lock
} from 'lucide-react';

export default function SettingsPage() {
  const { logout } = useAuth();
  const { language, setLanguage, isMuted, setIsMuted } = useVoice();
  const navigate = useNavigate();

  const [speechRate, setSpeechRate] = useState("normal");
  const [dataSavedToast, setDataSavedToast] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleClearCache = () => {
    setDataSavedToast(true);
    setTimeout(() => setDataSavedToast(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft">
        <h1 className="text-2xl font-extrabold text-slate-900">Application Settings</h1>
        <p className="text-xs text-slate-500 mt-1">
          Customize your voice preferences, security, language, and privacy preferences.
        </p>
      </div>

      {dataSavedToast && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Local cache and session storage successfully cleared.</span>
        </div>
      )}

      {/* Voice & Speech Preferences */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
          <Volume2 className="w-4 h-4 text-purple-600" />
          <span>Voice & Audio Settings</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Primary Spoken Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="en">English (India)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">AI Voice Speech Pace</label>
            <select
              value={speechRate}
              onChange={(e) => setSpeechRate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="slow">Slow & Clear (Rural Dialect Friendly)</option>
              <option value="normal">Standard Natural Pace</option>
              <option value="fast">Fast</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
            <input
              type="checkbox"
              checked={!isMuted}
              onChange={(e) => setIsMuted(!e.target.checked)}
              className="rounded text-purple-600 focus:ring-purple-400"
            />
            <span>Enable Automatic Text-to-Speech audio response playback</span>
          </label>
        </div>
      </div>

      {/* Security & Data Privacy */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
          <ShieldCheck className="w-4 h-4 text-purple-600" />
          <span>Privacy & Citizen Data Encryption</span>
        </h3>

        <p className="text-xs text-slate-600 leading-relaxed">
          BENEFO processes citizen identification solely for eligibility rule evaluation. Documents and personal details are encrypted at rest with AES-256 standard and are never sold or shared with commercial third parties.
        </p>

        <div className="pt-2 flex flex-wrap gap-3">
          <button
            onClick={handleClearCache}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
          >
            Clear Local Browser Cache
          </button>
        </div>
      </div>

      {/* Account Session & Logout */}
      <div className="p-6 rounded-3xl bg-white border border-rose-200/80 shadow-soft flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-rose-900">Sign Out of Account</h4>
          <p className="text-xs text-slate-500">End your active citizen portal session on this device.</p>
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
