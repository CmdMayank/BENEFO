import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { mockSchemes } from '../data/mockSchemes';
import {
  ShieldCheck,
  Building2,
  Calendar,
  Sparkles,
  CheckCircle2,
  FileText,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Users,
  Check
} from 'lucide-react';

export default function SchemeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scheme = mockSchemes.find(s => s.id === id) || mockSchemes[0];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Back Link */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-purple-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Schemes Catalog</span>
      </button>

      {/* Main Dossier Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-100 text-purple-700">
              {scheme.sector}
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              {scheme.level} Scheme ({scheme.state})
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Verified Gazette: {scheme.sourcePortal}</span>
          </div>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {scheme.name}
          </h1>
          {scheme.nativeName && (
            <p className="text-base text-purple-700 font-semibold mt-1">
              {scheme.nativeName}
            </p>
          )}
          <p className="text-xs text-slate-500 flex items-center gap-2 mt-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <span>{scheme.ministry}</span>
            <span>•</span>
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>Last Updated: {scheme.lastUpdated}</span>
          </p>
        </div>

        {/* Financial Benefit Callout */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 via-violet-50 to-purple-50 border border-purple-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-purple-900 block">Primary Entitlement</span>
            <span className="text-xl font-black text-purple-700">{scheme.financialBenefit}</span>
          </div>

          <Link
            to={`/eligibility/${scheme.id}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md shadow-purple-500/25 transition-all"
          >
            <span>Check My Eligibility</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Scheme Overview & Full Description */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Scheme Overview</h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {scheme.fullDescription}
        </p>

        <h3 className="text-sm font-bold text-slate-900 pt-3">Key Benefits Breakdown</h3>
        <ul className="space-y-2">
          {scheme.benefits.map((b, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Eligibility Criteria & Exclusions */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Eligibility Criteria</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block font-medium">Eligible Age Range</span>
            <span className="font-bold text-slate-800 text-sm">
              {scheme.eligibilityCriteria.minAge} - {scheme.eligibilityCriteria.maxAge || 'No Upper Limit'} Years
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block font-medium">Annual Family Income Ceiling</span>
            <span className="font-bold text-slate-800 text-sm">
              {scheme.eligibilityCriteria.maxAnnualIncome
                ? `Up to ₹${scheme.eligibilityCriteria.maxAnnualIncome.toLocaleString('en-IN')}`
                : 'No specific income cap'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block font-medium">Land Holding Condition</span>
            <span className="font-bold text-slate-800 text-sm">
              {scheme.eligibilityCriteria.landHoldingRequired
                ? `Max ${scheme.eligibilityCriteria.maxLandAcres || 5} Acres Cultivable Land`
                : 'Land holding not required'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 block font-medium">Eligible Target Audience</span>
            <span className="font-bold text-slate-800 text-sm line-clamp-1">
              {scheme.eligibleAudience}
            </span>
          </div>
        </div>

        {scheme.eligibilityCriteria.exclusions && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <h4 className="text-xs font-bold text-rose-800 mb-2">Exclusion Categories:</h4>
            <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
              {scheme.eligibilityCriteria.exclusions.map((ex, i) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Required Documents Checklist */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Required Documents Checklist</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scheme.requiredDocuments.map((doc, idx) => (
            <div key={idx} className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-100 flex items-center gap-3">
              <FileText className="w-4 h-4 text-purple-600 shrink-0" />
              <span className="text-xs font-semibold text-slate-800">{doc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Step-by-Step Application Procedure */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h2 className="text-lg font-bold text-slate-900">How to Apply</h2>
        <ol className="space-y-3">
          {scheme.applicationSteps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-slate-700">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>

        {/* Official Portal External Link */}
        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <a
            href={scheme.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs font-bold text-purple-700 hover:text-purple-900 underline"
          >
            <span>Visit Official Government Portal ({scheme.officialUrl})</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <Link
            to={`/eligibility/${scheme.id}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md shadow-purple-500/25 transition-all"
          >
            <span>Run Complete Eligibility Evaluation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
