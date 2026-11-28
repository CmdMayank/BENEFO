import React, { createContext, useContext, useState } from 'react';
import { initialCitizenProfile, calculateProfileScore } from '../data/mockProfile';

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(initialCitizenProfile);
  const [toastMessage, setToastMessage] = useState(null);

  const updateProfile = (updatedFields) => {
    setProfile(prev => ({
      ...prev,
      ...updatedFields
    }));
    showToast("Profile information updated successfully.");
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const completionScore = calculateProfileScore(profile);

  return (
    <ProfileContext.Provider value={{ profile, updateProfile, completionScore, toastMessage, showToast }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used within ProfileProvider");
  return context;
}
