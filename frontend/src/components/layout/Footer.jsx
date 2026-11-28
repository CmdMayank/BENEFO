import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';
import { ShieldCheck, ExternalLink, Heart, Globe } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-purple-100/60 pt-16 pb-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-100">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <Logo size="md" showTagline={true} />
            <p className="text-xs text-slate-500 leading-relaxed">
              BENEFO is a modern, voice-first AI platform built to empower Indian citizens in discovering, checking eligibility, and accessing government welfare benefits with dignity and ease.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg w-fit border border-emerald-200/60">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Official Policy Compliant</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4">Core Platform</h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li><Link to="/assistant" className="hover:text-purple-600 transition-colors">Voice Assistant</Link></li>
              <li><Link to="/schemes" className="hover:text-purple-600 transition-colors">Explore All Schemes</Link></li>
              <li><Link to="/profile" className="hover:text-purple-600 transition-colors">Citizen Profile & Eligibility</Link></li>
              <li><Link to="/documents" className="hover:text-purple-600 transition-colors">Document Intelligence Vault</Link></li>
            </ul>
          </div>

          {/* Key Welfare Categories */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4">Scheme Sectors</h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li><Link to="/schemes?category=Agriculture" className="hover:text-purple-600 transition-colors">Agriculture & Farmers (PM-KISAN)</Link></li>
              <li><Link to="/schemes?category=Healthcare" className="hover:text-purple-600 transition-colors">Health & Ayushman Bharat</Link></li>
              <li><Link to="/schemes?category=Housing" className="hover:text-purple-600 transition-colors">Housing & PMAY-Gramin</Link></li>
              <li><Link to="/schemes?category=Women%20%26%20Child" className="hover:text-purple-600 transition-colors">Women & Child Welfare (SSY)</Link></li>
            </ul>
          </div>

          {/* Official Resources & Disclaimer */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4">Official Sources</h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              <li>
                <a href="https://www.india.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-purple-600 transition-colors">
                  <span>National Portal of India</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
              <li>
                <a href="https://pmkisan.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-purple-600 transition-colors">
                  <span>PM-KISAN Portal</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
              <li>
                <a href="https://pmjay.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-purple-600 transition-colors">
                  <span>Ayushman Bharat PM-JAY</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
              <li>
                <a href="https://bhashini.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-purple-600 transition-colors">
                  <span>Digital India Bhashini</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Credits & Disclaimer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>
            © {new Date().getFullYear()} BENEFO Platform. Built for Digital India Hackathon.
          </p>
          <p className="text-center sm:text-right">
            Disclaimers: Scheme details are synchronized from public government publications. All benefit disbursements occur directly on official government portals.
          </p>
        </div>
      </div>
    </footer>
  );
}
