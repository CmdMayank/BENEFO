import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import AiOrb from '../components/voice/AiOrb';
import { useVoice } from '../context/VoiceContext';
import { useAuth } from '../context/AuthContext';
import { mockSchemes } from '../data/mockSchemes';
import SchemeCard from '../components/schemes/SchemeCard';
import {
  Mic,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  FileText,
  CheckCircle2,
  Users,
  Compass,
  MessageSquare,
  Search,
  Globe,
  Award
} from 'lucide-react';

export default function LandingPage() {
  const { assistantState, startListening, stopListening, handleUserMessage, language, setLanguage } = useVoice();
  const { isAuthenticated, loginAsDemo } = useAuth();
  const [inputText, setInputText] = useState("");
  const navigate = useNavigate();

  const handleOrbClick = () => {
    if (assistantState === 'listening') {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (inputText.trim()) {
      handleUserMessage(inputText);
      setInputText("");
      navigate('/assistant');
    }
  };

  const samplePrompts = [
    "Am I eligible for PM-KISAN ₹6,000 grant?",
    "How do I get ₹5 Lakh free health cover under Ayushman Bharat?",
    "What government scholarship schemes exist for my daughter?",
    "Find rural housing assistance schemes in Uttar Pradesh."
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9FD]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-32 overflow-hidden mesh-bg">
        {/* Subtle decorative background shapes */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-purple-400/10 via-violet-500/15 to-fuchsia-400/10 rounded-full filter blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            {/* Top Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80 text-xs font-semibold shadow-sm mb-6 animate-fade-in">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 animate-pulse" />
              <span>Voice-First AI for Indian Citizen Welfare</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              Government Benefits, <br className="hidden sm:inline" />
              <span className="gradient-text">Made Simple.</span>
            </h1>

            {/* Supporting Description */}
            <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed font-normal max-w-2xl mx-auto">
              Empowering Indian citizens to discover government schemes, understand multi-condition eligibility, manage documents, and receive tailored assistance through natural, spoken conversations.
            </p>

            {/* Central Interactive Voice Assistant Preview */}
            <div className="mt-10 sm:mt-12 p-6 sm:p-8 rounded-3xl glass-panel shadow-elevated border border-purple-100/80 max-w-xl mx-auto relative overflow-hidden group">
              {/* Subtle top indicator */}
              <div className="flex items-center justify-between text-xs text-slate-500 mb-4 px-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2 h-2 rounded-full bg-violet-600 animate-pulse"></span>
                  Interactive Voice Demo
                </span>
                <span className="text-purple-600 font-semibold cursor-pointer" onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}>
                  {language === 'en' ? 'English (Click for हिन्दी)' : 'हिन्दी (Click for EN)'}
                </span>
              </div>

              {/* Central Glowing AI Orb */}
              <div className="py-2">
                <AiOrb
                  state={assistantState}
                  size="hero"
                  onClick={handleOrbClick}
                  showWaveform={true}
                />
              </div>

              {/* Spoken Query Suggestions */}
              <div className="mt-6 pt-5 border-t border-purple-100/70">
                <p className="text-xs font-semibold text-slate-500 mb-2.5">
                  Try asking BENEFO (Tap to speak or click a prompt):
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {samplePrompts.slice(0, 2).map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        handleUserMessage(prompt);
                        navigate('/assistant');
                      }}
                      className="text-xs text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/80 rounded-xl px-3 py-1.5 transition-colors text-left"
                    >
                      "{prompt}"
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Input Fallback */}
              <form onSubmit={handleFormSubmit} className="mt-5 flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Prefer typing? Ask any welfare scheme question..."
                    className="w-full pl-4 pr-10 py-2.5 bg-white/90 text-xs sm:text-sm text-slate-700 placeholder-slate-400 rounded-xl border border-purple-200/80 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all shadow-inner"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  <span>Ask</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

            {/* Quick Demo Action CTA */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/schemes"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:from-violet-700 hover:to-purple-700 shadow-md shadow-purple-500/25 transition-all"
              >
                <Compass className="w-4 h-4" />
                <span>Explore 500+ Schemes</span>
              </Link>

              <button
                onClick={() => {
                  loginAsDemo();
                  navigate('/dashboard');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-purple-700 bg-white hover:bg-purple-50 border border-purple-200 shadow-sm transition-all"
              >
                <span>Demo as Ramesh Patel (Farmer, UP)</span>
                <ArrowRight className="w-4 h-4 text-purple-600" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Discovery Workflow Preview */}
      <section id="how-it-works" className="py-20 bg-white border-y border-purple-100/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-3 py-1 rounded-full border border-purple-100">
              Step-by-Step Enablement
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-3">
              How BENEFO Bridges the Welfare Gap
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              From spoken word to confirmed benefit delivery in four effortless steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: "01",
                title: "Speak in Your Dialect",
                desc: "No complicated gazette terms or English forms. Just speak naturally in Hindi or English about your family, farm, or health need.",
                icon: Mic,
                badge: "Voice-First"
              },
              {
                step: "02",
                title: "Semantic Scheme Match",
                desc: "Our AI matches your personal profile with hundreds of central and state government welfare initiatives in milliseconds.",
                icon: Search,
                badge: "Vector AI"
              },
              {
                step: "03",
                title: "Smart Document Check",
                desc: "Upload or scan your Aadhaar, land record, or income certificate. Our Document Intelligence validates compliance automatically.",
                icon: FileText,
                badge: "Vision OCR"
              },
              {
                step: "04",
                title: "Transparent Eligibility",
                desc: "Receive clear, explainable eligibility results showing exactly what benefits you get, criteria fulfilled, and direct official links.",
                icon: CheckCircle2,
                badge: "Rule Engine"
              }
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <div key={idx} className="relative p-6 rounded-2xl bg-[#FAF9FD] border border-purple-100 hover:border-purple-300 transition-all duration-300 group hover:shadow-soft">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-black text-purple-400 group-hover:text-purple-600 font-mono transition-colors">
                      {card.step}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100/70 text-purple-700">
                      {card.badge}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-purple-100/60 text-purple-700 flex items-center justify-center mb-3 group-hover:bg-purple-600 group-hover:text-white transition-all">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Schemes Showcase */}
      <section className="py-20 bg-[#FAF9FD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-3 py-1 rounded-full border border-purple-100">
                Public Schemes Catalog
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-3">
                Featured Flagship Welfare Programs
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Verified central and state government schemes available for immediate eligibility evaluation.
              </p>
            </div>

            <Link
              to="/schemes"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-900 bg-white px-4 py-2 rounded-xl border border-purple-200 shadow-sm transition-all"
            >
              <span>View All 500+ Schemes</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {mockSchemes.slice(0, 3).map((scheme) => (
              <SchemeCard key={scheme.id} scheme={scheme} />
            ))}
          </div>
        </div>
      </section>

      {/* Core Features Deep Dive */}
      <section id="about" className="py-20 bg-white border-t border-purple-100/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-slate-900">
              Why Indian Citizens Need BENEFO
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Overcoming linguistic, technological, and bureaucratic barriers through empathetic AI.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 rounded-3xl bg-gradient-to-br from-purple-50/60 to-violet-50/30 border border-purple-100 flex gap-5">
              <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
                <Mic className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Voice-First Multilingual Interaction</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  Millions of rural citizens are comfortable with spoken Hindi and regional dialects rather than typing on bureaucratic portals. BENEFO listens, speaks, and explains scheme rules in simple, everyday language.
                </p>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-gradient-to-br from-purple-50/60 to-violet-50/30 border border-purple-100 flex gap-5">
              <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Explainable Eligibility Engine</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  Instead of black-box rejections, BENEFO compares citizen attributes with official gazette rules. It clearly specifies why you qualify, what documents you need, or what criterion is missing.
                </p>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-gradient-to-br from-purple-50/60 to-violet-50/30 border border-purple-100 flex gap-5">
              <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Document Intelligence Vault</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  Helps citizens verify their Aadhaar, land records, and income proofs before visiting an official office, preventing multiple round-trips and application rejections due to expired certificates.
                </p>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-gradient-to-br from-purple-50/60 to-violet-50/30 border border-purple-100 flex gap-5">
              <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Automated Scheme Ingestion</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  Government policies update frequently with new budgetary allocations and relaxed criteria. BENEFO automatically scans and structures new guidelines so citizens never miss out on active deadlines.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="py-16 bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-800 text-white text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to Discover Benefits You Are Entitled To?
          </h2>
          <p className="mt-4 text-purple-200 text-sm sm:text-base max-w-xl mx-auto">
            Try a voice conversation with BENEFO or explore our verified schemes catalog in seconds.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold bg-white text-purple-800 hover:bg-purple-50 shadow-xl transition-all"
            >
              <Mic className="w-4 h-4 text-purple-600" />
              <span>Launch Voice Assistant</span>
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-purple-900/60 hover:bg-purple-900 border border-purple-400/40 transition-all"
            >
              <span>Create Free Citizen Account</span>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
