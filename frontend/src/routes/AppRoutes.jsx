import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Public & Auth Pages
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';

// Authenticated App Layout & Pages
import AppLayout from '../components/layout/AppLayout';
import DashboardPage from '../pages/DashboardPage';
import VoiceAssistantPage from '../pages/VoiceAssistantPage';
import SchemesPage from '../pages/SchemesPage';
import SchemeDetailPage from '../pages/SchemeDetailPage';
import EligibilityPage from '../pages/EligibilityPage';
import ProfilePage from '../pages/ProfilePage';
import DocumentsPage from '../pages/DocumentsPage';
import NotificationsPage from '../pages/NotificationsPage';
import SettingsPage from '../pages/SettingsPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Main Citizen Application (Nested under AppLayout with Sidebar and AppNavbar) */}
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/assistant" element={<VoiceAssistantPage />} />
        <Route path="/schemes" element={<SchemesPage />} />
        <Route path="/schemes/:id" element={<SchemeDetailPage />} />
        <Route path="/eligibility/:id" element={<EligibilityPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
