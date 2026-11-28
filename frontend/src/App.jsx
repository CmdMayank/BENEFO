import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProfileProvider } from './context/ProfileContext';
import { DocumentProvider } from './context/DocumentContext';
import { VoiceProvider } from './context/VoiceContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProfileProvider>
          <DocumentProvider>
            <VoiceProvider>
              <AppRoutes />
            </VoiceProvider>
          </DocumentProvider>
        </ProfileProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
