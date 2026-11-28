import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle,
  ExternalLink,
  ArrowRight,
  Sparkles,
  Calendar,
  Building2,
  Users
} from 'lucide-react';

export default function SchemeCard({ scheme, userEligibleStatus }) {
  const sectorColors = {
    Agriculture: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Healthcare: 'bg-sky-50 text-sky-700 border-sky-200',
    'Women & Child': 'bg-pink-50 text-pink-700 border-pink-200',
    Housing: 'bg-amber-50 text-amber-700 border-amber-200',
    Education: 'bg-purple-50 text-purple-700 border-purple-200',
  };

  const badgeClass = sectorColors[scheme.sector] || 'bg-slate-50 text-slate-700 border-slate-200';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-soft hover:shadow-elevated transition-all duration-300 flex flex-col justify-between group hover:border-purple-300/80">
      <div>
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeClass}`}>
              {scheme.sector}
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              {scheme.level} Scheme
            </span>
            {scheme.state !== "All India" && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                {scheme.state}
              </span>
            )}
          </div>

          {/* Official Verification Pill */}
          {scheme.isVerified && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-3 h-3" />
              Verified Ingestion
            </span>
          )}
        </div>

        {/* Scheme Title & Ministry */}
        <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-purple-700 transition-colors line-clamp-2">
          {scheme.name}
        </h3>
        {scheme.nativeName && (
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {scheme.nativeName}
          </p>
        )}
        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-2">
          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">{scheme.ministry}</span>
        </p>

        {/* Short Description */}
        <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
          {scheme.shortDescription}
        </p>

        {/* Financial Benefit Callout Box */}
        {scheme.financialBenefit && (
          <div className="mt-4 p-3 rounded-xl bg-purple-50/70 border border-purple-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
              <span className="text-xs font-semibold text-purple-900">Key Benefit</span>
            </div>
            <span className="text-xs font-extrabold text-purple-700 font-sans">
              {scheme.financialBenefit}
            </span>
          </div>
        )}

        {/* Eligible Audience Summary */}
        <div className="mt-3.5 text-[11px] text-slate-500 flex items-start gap-1.5">
          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <span className="line-clamp-2">Target: {scheme.eligibleAudience}</span>
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <Link
          to={`/schemes/${scheme.id}`}
          className="text-xs font-semibold text-slate-600 hover:text-purple-700 transition-colors py-1.5"
        >
          View Details
        </Link>

        <Link
          to={`/eligibility/${scheme.id}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-sm hover:shadow transition-all group-hover:scale-[1.02]"
        >
          <span>Check Eligibility</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
