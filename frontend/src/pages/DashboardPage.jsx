import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useVoice } from '../context/VoiceContext';
import { useDocuments } from '../context/DocumentContext';
import { mockSchemes } from '../data/mockSchemes';
import SchemeCard from '../components/schemes/SchemeCard';
import AiOrb from '../components/voice/AiOrb';
import {
  Mic,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Sparkles,
  TrendingUp,
  Building2,
  ChevronRight
} from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const { profile, completionScore } = useProfile();
  const { assistantState, startListening, stopListening, handleUserMessage } = useVoice();
  const { documents } = useDocuments();
  const navigate = useNavigate();

  const handleOrbClick = () => {
    navigate('/assistant');
    startListening();
  };

  const verifiedDocsCount = documents.filter(d => d.status === 'verified').length;
  const pendingDocsCount = documents.filter(d => d.status !== 'verified').length;

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome & Persona Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-violet-900 via-purple-900 to-indigo-950 text-white shadow-elevated relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-fuchsia-500/10 rounded-full filter blur-3xl pointer-events-none"></div>

        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-purple-200 border border-white/15">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Citizen Profile: {profile.state} ({profile.residenceType})</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Namaste, {profile.fullName} ji!
          </h1>
          <p className="text-xs sm:text-sm text-purple-200 max-w-xl leading-relaxed">
            Welcome to your personalized welfare dashboard. We have matched your 1.8-acre farm profile with central and state schemes.
          </p>
        </div>

        {/* Quick Profile Readiness Badge */}
        <div className="relative z-10 bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-2xl flex items-center gap-4 shrink-0">
          <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center relative">
            <span className="text-lg font-black text-white">{completionScore}%</span>
          </div>
          <div>
            <p className="text-xs font-bold text-white">Profile Readiness</p>
            <p className="text-[11px] text-purple-200">
              {completionScore >= 75 ? "Eligible for 1-click check" : "Complete profile for best match"}
            </p>
            <Link to="/profile" className="text-[11px] text-fuchsia-300 font-semibold hover:underline flex items-center gap-1 mt-0.5">
              <span>Update Details</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Primary Highlight: Talk to BENEFO Section */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-purple-100 shadow-soft relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex-1 space-y-3 text-center lg:text-left">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200/60">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>Voice-First AI Assistant</span>
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Have a Question About Your Benefits?
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
              Tap the orb to ask in Hindi or English. Inquire about PM-KISAN payments, Ayushman Bharat health card, or school grants for your children.
            </p>

            <div className="pt-2 flex flex-wrap gap-2 justify-center lg:justify-start">
              {[
                "Am I eligible for PM-KISAN?",
                "Can I get Ayushman Bharat golden card?",
                "What schemes exist for my daughter's education?"
              ].map((query, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    handleUserMessage(query);
                    navigate('/assistant');
                  }}
                  className="text-xs text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/80 rounded-xl px-3 py-1.5 transition-colors"
                >
                  "{query}"
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Voice Orb */}
          <div className="shrink-0 flex flex-col items-center">
            <AiOrb
              state={assistantState}
              size="lg"
              onClick={handleOrbClick}
              showWaveform={true}
            />
            <button
              onClick={handleOrbClick}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md shadow-purple-500/20 transition-all"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Open Voice Studio</span>
            </button>
          </div>
        </div>
      </div>

      {/* Eligibility Overview & Document Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Matched Schemes</span>
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700"><Building2 className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">6 Schemes</p>
          <p className="text-[11px] text-purple-700 mt-1 font-medium">Matched with UP rural farmer profile</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Confirmed Eligible</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700"><CheckCircle2 className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">3 Schemes</p>
          <p className="text-[11px] text-slate-500 mt-1">PM-KISAN, PM-JAY, PMAY-G</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Verified Documents</span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700"><ShieldCheck className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{verifiedDocsCount} Documents</p>
          <p className="text-[11px] text-slate-500 mt-1">Aadhaar, Land Record & Ration Card</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Needs Attention</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700"><AlertCircle className="w-4 h-4" /></span>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">{pendingDocsCount} Action</p>
          <p className="text-[11px] text-slate-500 mt-1">Income Certificate expires in 30 days</p>
        </div>
      </div>

      {/* Recommended Schemes Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Recommended for Ramesh Patel
            </h2>
            <p className="text-xs text-slate-500">
              Selected by AI based on your 1.8-acre land holding, rural residence, and income criteria.
            </p>
          </div>
          <Link
            to="/schemes"
            className="text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mockSchemes.slice(0, 3).map((scheme) => (
            <SchemeCard key={scheme.id} scheme={scheme} />
          ))}
        </div>
      </div>

      {/* Missing Information / Document Reminders */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-50/80 via-orange-50/50 to-amber-50/80 border border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0 mt-0.5">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-amber-900">
              Action Required: Income Certificate Renewal
            </h4>
            <p className="text-xs text-amber-800/90 mt-0.5 leading-relaxed">
              Your Tehsildar Income Certificate is valid until Dec 31, 2026. Renew early to prevent application pauses for state education benefits.
            </p>
          </div>
        </div>
        <Link
          to="/documents"
          className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 shadow-sm transition-all"
        >
          View in Document Vault
        </Link>
      </div>
    </div>
  );
}
