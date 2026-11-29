import React, { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { SchemeSahayakWidget } from 'scheme-sahayak-widget';
import 'scheme-sahayak-widget/styles';
import { useAuth } from '../../context/AuthContext';
import { API_BASE_URL, resolveDataMode } from '../../services/api';
import { createBenefoWidgetServices } from '../../services/benefoWidgetServices';

const HIDDEN_WIDGET_ROUTES = new Set(['/login', '/register', '/forgot-password']);

const AUTHENTICATED_ROUTE_PREFIXES = [
  '/dashboard',
  '/assistant',
  '/schemes',
  '/eligibility',
  '/profile',
  '/documents',
  '/notifications',
  '/settings',
];

/**
 * Mounts a single shared SchemeSahayakWidget instance across the public homepage (`/`)
 * and all authenticated citizen routes while keeping it hidden on auth pages.
 */
export default function SchemeSahayakHost() {
  const { pathname } = useLocation();
  const { user, isAuthenticated, getAccessToken } = useAuth();

  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const isHiddenRoute = HIDDEN_WIDGET_ROUTES.has(normalizedPath);
  const isHomepage = normalizedPath === '/';
  const isAppRoute = AUTHENTICATED_ROUTE_PREFIXES.some(
    (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
  );

  const shouldRenderWidget =
    !isHiddenRoute && (isHomepage || (isAppRoute && isAuthenticated));

  const resolvedDataProvider = resolveDataMode();
  const isMockMode = resolvedDataProvider === 'mock';
  const resolvedAiProvider = (
    import.meta.env.VITE_SCHEME_SAHAYAK_AI_PROVIDER || 'mock'
  ).trim();
  const schemeApiBaseUrl = (
    import.meta.env.VITE_SCHEME_SAHAYAK_API_BASE_URL || API_BASE_URL
  ).trim();

  const enableBackendAi =
    !isMockMode && resolvedAiProvider === 'gemini' && Boolean(schemeApiBaseUrl);

  const benefoServices = useMemo(() => {
    if (isMockMode) return null;
    return createBenefoWidgetServices({
      enableBackendAi,
      getAccessToken,
    });
  }, [isMockMode, enableBackendAi, getAccessToken]);

  if (!shouldRenderWidget) {
    return null;
  }

  return (
    <SchemeSahayakWidget
      apiBaseUrl={schemeApiBaseUrl}
      dataProvider={resolvedDataProvider}
      useMockData={isMockMode}
      aiProvider={resolvedAiProvider}
      enableBackendAi={enableBackendAi}
      transcriptionEndpoint="/voice/transcribe"
      enableBackendAsr={!isMockMode && Boolean(schemeApiBaseUrl)}
      ttsEndpoint="/voice/synthesize"
      enableBackendTts={!isMockMode && Boolean(schemeApiBaseUrl)}
      voiceResponseConfig={{
        voiceResponseEnabled: !isMockMode && Boolean(schemeApiBaseUrl),
        autoPlay: false,
      }}
      getAccessToken={getAccessToken}
      services={benefoServices}
      inlineDictation={true}
      showLanguageSelector={false}
      userId={isAuthenticated ? user?.id : undefined}
      initialLanguage="auto"
      zIndex={45}
    />
  );
}
