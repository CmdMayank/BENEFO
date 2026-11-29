import React, { useState, useEffect } from 'react';
import { useProfile } from '../context/ProfileContext';
import {
  User,
  MapPin,
  Users,
  Briefcase,
  ShieldCheck,
  Save,
  AlertCircle,
} from 'lucide-react';

export default function ProfilePage() {
  const { profile, updateProfile, completionScore, loading, saving, error } = useProfile();
  const [formData, setFormData] = useState({ ...profile });
  const [activeTab, setActiveTab] = useState('personal');

  useEffect(() => {
    setFormData({ ...profile });
  }, [profile]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? checked
          : type === 'number'
            ? value === ''
              ? ''
              : Number(value)
            : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await updateProfile(formData);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header with Completion Meter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold border border-purple-200/80 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Encrypted Citizen Vault</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Citizen Profile Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Keep your socio-economic parameters up to date to ensure 100% accurate scheme eligibility.
          </p>
        </div>

        {/* Readiness Meter Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-100 flex items-center gap-4 shrink-0">
          <div className="w-12 h-12 rounded-full bg-violet-600 text-white font-extrabold text-sm flex items-center justify-center">
            {completionScore}%
          </div>
          <div>
            <span className="text-xs font-bold text-purple-950">Profile Completeness</span>
            <p className="text-[11px] text-purple-700">All mandatory criteria recorded</p>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl p-1 shadow-xs overflow-x-auto">
        {[
          { id: "personal", label: "Personal Information", icon: User },
          { id: "location", label: "Location & Residence", icon: MapPin },
          { id: "family", label: "Family & Income", icon: Users },
          { id: "additional", label: "Socio-Economic & Assets", icon: Briefcase }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-purple-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Form Card */}
      <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft space-y-6">
        {/* Tab 1: Personal Information */}
        {activeTab === 'personal' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Identity & Contact Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Native Name (Hindi)</label>
                <input
                  type="text"
                  name="nativeName"
                  value={formData.nativeName || ''}
                  onChange={handleChange}
                  placeholder="e.g. रमेश चंद्र पटेल"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years) *</label>
                <input
                  type="number"
                  name="age"
                  value={formData.age || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                <select
                  name="gender"
                  value={formData.gender || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="text"
                  name="mobileNumber"
                  value={formData.mobileNumber || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Location */}
        {activeTab === 'location' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Residential Geography
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
                <input
                  type="text"
                  name="district"
                  value={formData.district || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City or Village *</label>
                <input
                  type="text"
                  name="cityVillage"
                  value={formData.cityVillage || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Residence Type *</label>
                <select
                  name="residenceType"
                  value={formData.residenceType || 'Rural'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="Rural">Rural (Gram Panchayat)</option>
                  <option value="Urban">Urban (Municipality)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Family & Income */}
        {activeTab === 'family' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Household Economics
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Family Income (₹) *</label>
                <input
                  type="number"
                  name="annualFamilyIncome"
                  value={formData.annualFamilyIncome || ''}
                  onChange={handleChange}
                  placeholder="e.g. 185000"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                <p className="text-[11px] text-slate-400 mt-1">Used for low-income & EWS scheme criteria.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Family Size</label>
                <input
                  type="number"
                  name="familySize"
                  value={formData.familySize || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Occupation *</label>
                <select
                  name="primaryOccupation"
                  value={formData.primaryOccupation || 'Farmer'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="Farmer">Farmer / Agriculture</option>
                  <option value="Daily Wage Laborer">Daily Wage Laborer</option>
                  <option value="Artisan / Craftsman">Artisan / Weaver</option>
                  <option value="Small Business Owner">Small Shop / Vendor</option>
                  <option value="Student">Student</option>
                  <option value="Homemaker">Homemaker</option>
                  <option value="Salaried Employee">Salaried (Private/Govt)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Marital Status</label>
                <select
                  name="maritalStatus"
                  value={formData.maritalStatus || 'Married'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="Married">Married</option>
                  <option value="Unmarried">Unmarried</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Additional Information & Assets */}
        {activeTab === 'additional' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Socio-Economic & Asset Criteria
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Social Category</label>
                <select
                  name="socialCategory"
                  value={formData.socialCategory || 'OBC'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="General">General</option>
                  <option value="OBC">OBC (Other Backward Class)</option>
                  <option value="SC">SC (Scheduled Caste)</option>
                  <option value="ST">ST (Scheduled Tribe)</option>
                  <option value="Minority">Minority Community</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Land Holding (Acres)</label>
                <input
                  type="number"
                  step="0.1"
                  name="landHoldingAcres"
                  value={formData.landHoldingAcres || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                <p className="text-[11px] text-slate-400 mt-1">Required for PM-KISAN & farm subsidies.</p>
              </div>
            </div>

            <div className="pt-2 space-y-2.5 border-t border-slate-100">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  name="hasCultivableLand"
                  checked={formData.hasCultivableLand || false}
                  onChange={handleChange}
                  className="rounded text-purple-600 focus:ring-purple-400"
                />
                <span>Holds active cultivable agricultural land</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  name="hasPuccaHouse"
                  checked={formData.hasPuccaHouse || false}
                  onChange={handleChange}
                  className="rounded text-purple-600 focus:ring-purple-400"
                />
                <span>Family owns a permanent pucca house (Uncheck if living in kutcha house)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  name="isIncomeTaxPayee"
                  checked={formData.isIncomeTaxPayee || false}
                  onChange={handleChange}
                  className="rounded text-purple-600 focus:ring-purple-400"
                />
                <span>Pays personal income tax (Exclusion criterion for several welfare schemes)</span>
              </label>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setFormData({ ...profile })}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Discard Changes
          </button>
          <button
            type="submit"
            disabled={loading || saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-60 shadow-md shadow-purple-500/20 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile Information'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
