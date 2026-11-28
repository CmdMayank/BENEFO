import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { mockSchemes } from '../data/mockSchemes';
import { useProfile } from '../context/ProfileContext';
import { useDocuments } from '../context/DocumentContext';
import { api } from '../services/api';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  FileText,
  UserCheck,
  RotateCcw
} from 'lucide-react';

export default function EligibilityPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { documents } = useDocuments();

  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);

  const scheme = mockSchemes.find(s => s.id === id) || mockSchemes[0];

  useEffect(() => {
    async function runCheck() {
      setLoading(true);
      const res = await api.eligibility.check(scheme.id, profile);
      setEvaluation(res);
      setLoading(false);
    }
    runCheck();
  }, [scheme.id, profile]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-full border-4 border-purple-200 border-t-purple-600 animate-spin mx-auto"></div>
        <h2 className="text-lg font-bold text-slate-900">Evaluating Multi-Condition Eligibility...</h2>
        <p className="text-xs text-slate-500">Comparing your citizen profile and verified revenue documents with official gazette rules.</p>
      </div>
    );
  }

  const isEligible = evaluation.status === 'eligible';
  const isNotEligible = evaluation.status === 'not_eligible';
  const isMoreInfo = evaluation.status === 'more_info_required';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Scheme Context */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">Eligibility Verdict Dossier</span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{scheme.name}</h1>
        </div>
        <Link to={`/schemes/${scheme.id}`} className="text-xs text-purple-700 hover:underline font-semibold">
          Scheme Details
        </Link>
      </div>

      {/* Main Status Verdict Card */}
      <div className={`p-6 sm:p-8 rounded-3xl border shadow-soft transition-all ${
        isEligible
          ? 'bg-gradient-to-br from-emerald-50/90 via-teal-50/50 to-white border-emerald-200'
          : isNotEligible
          ? 'bg-gradient-to-br from-rose-50/90 via-orange-50/50 to-white border-rose-200'
          : 'bg-gradient-to-br from-amber-50/90 via-violet-50/50 to-white border-amber-200'
      }`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
              isEligible ? 'bg-emerald-600 text-white' : isNotEligible ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
            }`}>
              {isEligible ? <CheckCircle2 className="w-8 h-8" /> : isNotEligible ? <XCircle className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  isEligible ? 'bg-emerald-100 text-emerald-800' : isNotEligible ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {isEligible ? 'Status: Confirmed Eligible' : isNotEligible ? 'Status: Not Eligible' : 'Status: Additional Info Required'}
                </span>
              </div>
              <h2 className="text-2xl font-black text-slate-900 mt-1">
                {isEligible
                  ? `You are eligible for ${scheme.financialBenefit}!`
                  : isNotEligible
                  ? 'One or more official conditions were not satisfied'
                  : 'We need a few more details to confirm eligibility'}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Evaluation performed on citizen profile of <span className="font-semibold text-slate-800">{profile.fullName}</span> ({profile.state}).
              </p>
            </div>
          </div>

          {/* Key Benefit Summary */}
          {isEligible && (
            <div className="p-3 rounded-2xl bg-white border border-emerald-200 shrink-0 text-center sm:text-right shadow-xs">
              <span className="text-[10px] text-slate-400 block font-semibold">Confirmed Grant</span>
              <span className="text-lg font-black text-emerald-700">{scheme.financialBenefit}</span>
            </div>
          )}
        </div>
      </div>

      {/* Conditions Satisfied Breakdown */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Conditions Satisfied</span>
        </h3>
        <div className="space-y-2">
          {evaluation.satisfiedConditions.map((cond, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 text-xs text-emerald-900 flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0 mt-1.5"></span>
              <span>{cond}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Conditions Not Satisfied or Missing */}
      {(evaluation.unsatisfiedConditions.length > 0 || evaluation.missingConditions.length > 0) && (
        <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>Unsatisfied or Incomplete Criteria</span>
          </h3>
          <div className="space-y-2">
            {evaluation.unsatisfiedConditions.map((cond, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 text-xs text-rose-900 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0 mt-1.5"></span>
                <span>{cond}</span>
              </div>
            ))}
            {evaluation.missingConditions.map((cond, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-amber-50/60 border border-amber-100 text-xs text-amber-900 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0 mt-1.5"></span>
                <span>{cond}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Required Documents Readiness */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-600" />
            <span>Document Readiness for Application</span>
          </span>
          <Link to="/documents" className="text-xs text-purple-700 hover:underline">
            Manage Documents Vault
          </Link>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scheme.requiredDocuments.map((doc, idx) => {
            const isUploaded = documents.some(d => d.name.toLowerCase().includes(doc.toLowerCase()) || doc.toLowerCase().includes(d.name.toLowerCase().slice(0, 5)));
            return (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800">{doc}</span>
                {isUploaded ? (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Ready
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    Upload Needed
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Next Steps & Official Application Link */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-violet-900 to-purple-950 text-white shadow-elevated flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-base font-bold">Ready to claim this government benefit?</h4>
          <p className="text-xs text-purple-200 mt-0.5">
            Follow the official government portal link or visit your local CSC with your document bundle.
          </p>
        </div>

        <a
          href={scheme.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold text-purple-950 bg-white hover:bg-purple-50 shadow-md transition-all shrink-0"
        >
          <span>Apply on Official Portal</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
