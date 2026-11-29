import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useVoice } from '../context/VoiceContext';
import { useDocuments } from '../context/DocumentContext';
import { api } from '../services/api';
import SchemeCard from '../components/schemes/SchemeCard';
import AiOrb from '../components/voice/AiOrb';
import {
  Mic,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Building2,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuth();
  const { profile, completionScore } = useProfile();
  const { assistantState, startListening, handleUserMessage } = useVoice();
  const { documents } = useDocuments();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.dashboard.getSummary();
      setDashboardData(res);
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, user?.id]);

  const handleOrbClick = () => {
    navigate('/assistant');
    startListening();
  };

  const displayName = profile.fullName || user?.fullName || 'Citizen';
  const effectiveScore =
    typeof dashboardData?.profileCompletion === 'number'
      ? dashboardData.profileCompletion
      : completionScore;
  const matchedSchemesCount =
    dashboardData?.matchedSchemeCount ?? dashboardData?.approvedSchemeCount ?? 0;
  const eligibleSchemesCount = dashboardData?.eligibleSchemeCount ?? 0;
  const verifiedDocsCount =
    dashboardData?.extractedDocumentCount ??
    documents.filter((d) => d.status === 'verified').length;
  const attentionCount =
    dashboardData?.needsAttentionCount ??
    documents.filter((d) => d.status !== 'verified').length;
  const recommendedSchemes = Array.isArray(dashboardData?.recommendedSchemes)
    ? dashboardData.recommendedSchemes
    : [];
  const reminders = Array.isArray(dashboardData?.reminders)
    ? dashboardData.reminders
    : [];

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome & Persona Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-violet-900 via-purple-900 to-indigo-950 text-white shadow-elevated relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-fuchsia-500/10 rounded-full filter blur-3xl pointer-events-none"></div>

        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-purple-200 border border-white/15">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>
              Citizen Profile: {profile.state || user?.state || 'India'}
              {profile.residenceType ? ` (${profile.residenceType})` : ''}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Namaste, {displayName} ji!
          </h1>
          <p className="text-xs sm:text-sm text-purple-200 max-w-xl leading-relaxed">
            Welcome to your personalized welfare dashboard. Track your verified profile readiness, eligible schemes, and document alerts.
          </p>
        </div>

        <div className="relative z-10 bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-2xl flex items-center gap-4 shrink-0">
          <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center relative">
            <span className="text-lg font-black text-white">{effectiveScore}%</span>
          </div>
          <div>
            <p className="text-xs font-bold text-white">Profile Readiness</p>
            <p className="text-[11px] text-purple-200">
              {effectiveScore >= 75
                ? 'Eligible for 1-click check'
                : 'Complete profile for best match'}
            </p>
            <Link
              to="/profile"
              className="text-[11px] text-fuchsia-300 font-semibold hover:underline flex items-center gap-1 mt-0.5"
            >
              <span>Update Details</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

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
              Tap the orb to ask in Hindi or English. Inquire about PM-KISAN payments, Ayushman Bharat health card, or education grants.
            </p>

            <div className="pt-2 flex flex-wrap gap-2 justify-center lg:justify-start">
              {[
                'Am I eligible for PM-KISAN?',
                'Can I get Ayushman Bharat golden card?',
                "What schemes exist for my daughter's education?",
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

          <div className="shrink-0 flex flex-col items-center">
            <AiOrb state={assistantState} size="lg" onClick={handleOrbClick} showWaveform={true} />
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
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {loading ? '...' : `${matchedSchemesCount} Schemes`}
          </p>
          <p className="text-[11px] text-purple-700 mt-1 font-medium">
            Matched with your citizen profile
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Confirmed Eligible</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">
            {loading ? '...' : `${eligibleSchemesCount} Schemes`}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Verified against official rules
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Verified Documents</span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {loading ? '...' : `${verifiedDocsCount} Documents`}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Stored in encrypted vault</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Needs Attention</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">
            {loading ? '...' : `${attentionCount} Action`}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Review missing fields or documents
          </p>
        </div>
      </div>

      {/* Recommended Schemes Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Recommended for {displayName}
            </h2>
            <p className="text-xs text-slate-500">
              Selected based on your current socio-economic profile and published policies.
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

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : recommendedSchemes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recommendedSchemes.slice(0, 3).map((scheme) => (
              <SchemeCard
                key={scheme.schemeId || scheme.id}
                scheme={{
                  ...scheme,
                  id: scheme.schemeId || scheme.id,
                  sector: scheme.sector || scheme.category || 'Welfare',
                  level: scheme.level || 'Central',
                  ministry: scheme.ministry || 'Government Portal',
                }}
              />
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600">
            No scheme recommendations available yet. Update your{' '}
            <Link to="/profile" className="text-purple-700 font-semibold underline">
              citizen profile
            </Link>{' '}
            to compute eligibility matches.
          </div>
        )}
      </div>

      {/* Reminders / Notifications */}
      {reminders.length > 0 && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-50/80 via-orange-50/50 to-amber-50/80 border border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0 mt-0.5">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-amber-900">
                {reminders[0].title}
              </h4>
              <p className="text-xs text-amber-800/90 mt-0.5 leading-relaxed">
                {reminders[0].description}
              </p>
            </div>
          </div>
          <Link
            to="/notifications"
            className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 shadow-sm transition-all"
          >
            View Reminders
          </Link>
        </div>
      )}
    </div>
  );
}
