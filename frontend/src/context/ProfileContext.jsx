import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initialCitizenProfile, calculateProfileScore } from '../data/mockProfile';
import { api, isMockDataMode } from '../services/api';
import { useAuth } from './AuthContext';

const ProfileContext = createContext(null);

const EMPTY_CITIZEN_PROFILE = {
  fullName: '',
  nativeName: '',
  dateOfBirth: '',
  age: '',
  gender: '',
  mobileNumber: '',
  email: '',
  preferredLanguage: 'en',
  state: '',
  district: '',
  cityVillage: '',
  residenceType: '',
  pincode: '',
  maritalStatus: '',
  familySize: '',
  dependentsCount: '',
  annualFamilyIncome: '',
  primaryOccupation: '',
  secondaryOccupation: '',
  employmentStatus: '',
  disabilityStatus: 'None',
  educationLevel: '',
  socialCategory: '',
  landHoldingAcres: '',
  hasCultivableLand: false,
  hasPuccaHouse: false,
  hasKisanCreditCard: false,
  isIncomeTaxPayee: false,
  isGovernmentEmployee: false,
  bankAccountLinked: false,
  aadhaarSeeded: false,
  hasRationCard: false,
  hasAyushmanCard: false,
  rationCardType: '',
};

export function ProfileProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const mockMode = isMockDataMode();

  const [profile, setProfile] = useState(() =>
    mockMode ? initialCitizenProfile : EMPTY_CITIZEN_PROFILE
  );
  const [profileVersion, setProfileVersion] = useState(1);
  const [backendScore, setBackendScore] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const fetchProfile = useCallback(async () => {
    if (mockMode) {
      setProfile(initialCitizenProfile);
      setProfileVersion(1);
      setBackendScore(null);
      setError(null);
      return { ok: true, profile: initialCitizenProfile };
    }

    if (!isAuthenticated) {
      setProfile(EMPTY_CITIZEN_PROFILE);
      setBackendScore(null);
      setError(null);
      return { ok: false };
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.profile.getMe();
      const loadedProfile = { ...EMPTY_CITIZEN_PROFILE, ...(res?.profile || {}) };
      setProfile(loadedProfile);
      setProfileVersion(res?.profileVersion ?? loadedProfile?.version ?? 1);
      if (typeof res?.completionScore === 'number') {
        setBackendScore(res.completionScore);
      }
      return { ok: true, profile: loadedProfile };
    } catch (err) {
      setError(err?.message || 'Unable to load citizen profile.');
      return { ok: false, error: err?.message };
    } finally {
      setLoading(false);
    }
  }, [mockMode, isAuthenticated]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile, user?.id]);

  const updateProfile = async (updatedFields) => {
    setSaving(true);
    setError(null);

    if (mockMode) {
      const next = { ...profile, ...updatedFields };
      setProfile(next);
      showToast('Profile information updated successfully.');
      setSaving(false);
      return { ok: true, profile: next };
    }

    try {
      const payload = {
        ...updatedFields,
        version: updatedFields?.version ?? profileVersion,
      };
      const res = await api.profile.updateMe(payload);
      const savedProfile = { ...EMPTY_CITIZEN_PROFILE, ...(res?.profile || payload) };
      setProfile(savedProfile);
      setProfileVersion(res?.profileVersion ?? savedProfile?.version ?? profileVersion + 1);
      if (typeof res?.completionScore === 'number') {
        setBackendScore(res.completionScore);
      }
      showToast('Profile information saved to BENEFO vault.');
      return { ok: true, profile: savedProfile };
    } catch (err) {
      const msg =
        err?.code === 'VERSION_CONFLICT'
          ? 'Your profile was modified elsewhere. Refreshing latest data before retrying.'
          : err?.message || 'Unable to update citizen profile.';
      setError(msg);
      if (err?.code === 'VERSION_CONFLICT') {
        await fetchProfile();
      }
      return { ok: false, error: msg };
    } finally {
      setSaving(false);
    }
  };

  const completionScore =
    !mockMode && typeof backendScore === 'number'
      ? backendScore
      : calculateProfileScore(profile);

  return (
    <ProfileContext.Provider
      value={{
        profile,
        profileVersion,
        loading,
        saving,
        error,
        refreshProfile: fetchProfile,
        updateProfile,
        completionScore,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error('useProfile must be used within ProfileProvider');
  return context;
}
