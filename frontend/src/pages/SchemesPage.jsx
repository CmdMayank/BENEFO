import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import SchemeCard from '../components/schemes/SchemeCard';
import {
  Compass,
  Search,
  Building2,
  MapPin,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

export default function SchemesPage() {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'All';

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedState, setSelectedState] = useState('All India');
  const [levelFilter, setLevelFilter] = useState('All');
  const [onlyEligible, setOnlyEligible] = useState(false);

  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const categories = [
    'All',
    'Agriculture',
    'Healthcare',
    'Housing',
    'Women & Child',
    'Education',
  ];

  const states = [
    'All India',
    'Uttar Pradesh',
    'Bihar',
    'Maharashtra',
    'Rajasthan',
    'Madhya Pradesh',
  ];

  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.schemes.list({
        search: searchTerm.trim(),
        category: selectedCategory,
        state: selectedState,
        eligibleOnly: onlyEligible,
      });
      setSchemes(Array.isArray(res?.schemes) ? res.schemes : []);
    } catch (err) {
      setError(err?.message || 'Unable to load government schemes.');
      setSchemes([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedCategory, selectedState, onlyEligible]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSchemes();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchSchemes]);

  const filteredSchemes = schemes.filter((scheme) => {
    if (levelFilter !== 'All' && scheme.level !== levelFilter) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold border border-purple-200/80 mb-2">
          <Compass className="w-3.5 h-3.5 text-purple-600" />
          <span>Central & State Welfare Catalog</span>
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Explore Government Schemes
        </h1>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Search across public welfare programs verified through official ministry notifications and gazettes.
        </p>

        {/* Search Input Bar */}
        <div className="mt-6 relative max-w-2xl">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by scheme name, benefits, or keywords (e.g. farmer, health, daughter)..."
            className="w-full pl-12 pr-4 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-xs sm:text-sm text-slate-800 placeholder-slate-400 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all shadow-inner"
          />
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-soft space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium"
              >
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium"
              >
                <option value="All">All Jurisdictions</option>
                <option value="Central">Central Schemes Only</option>
                <option value="State">State Schemes Only</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer font-semibold text-purple-800 bg-purple-50 px-3 py-1 rounded-xl border border-purple-200/80">
            <input
              type="checkbox"
              checked={onlyEligible}
              onChange={(e) => setOnlyEligible(e.target.checked)}
              className="rounded text-purple-600 focus:ring-purple-400"
            />
            <span>Show Only Schemes I May Qualify For</span>
          </label>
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
            onClick={fetchSchemes}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Schemes Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-64 rounded-2xl bg-white border border-slate-200/80 animate-pulse"
            />
          ))}
        </div>
      ) : filteredSchemes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSchemes.map((scheme) => (
            <SchemeCard key={scheme.id} scheme={scheme} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200/80 p-8 space-y-3">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No matching schemes found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search terms or clearing your filters to see more public initiatives.
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('All');
              setSelectedState('All India');
              setLevelFilter('All');
              setOnlyEligible(false);
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200"
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
}
