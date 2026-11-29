import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api, configureApiAuth, isMockDataMode } from '../services/api';

const AuthContext = createContext(null);
const SESSION_STORAGE_KEY = 'benefo.auth.session.v1';

const DEMO_CITIZEN_USER = {
  id: 'usr-ramesh-patel',
  fullName: 'Ramesh Chandra Patel',
  email: 'ramesh.patel.farmer@gmail.com',
  phone: '+91 98765 43210',
  state: 'Uttar Pradesh',
  district: 'Gorakhpur',
  role: 'citizen',
  avatar: 'RP',
  isAuthenticated: true,
  isDemoUser: true,
};

function buildAvatar(fullName) {
  const clean = String(fullName || '').trim();
  if (!clean) return 'BN';
  return clean
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function readStoredSession() {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.accessToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistSession(sessionData) {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    if (!sessionData) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
  } catch {
    // Ignore storage quota errors
  }
}

export function AuthProvider({ children }) {
  const mockMode = isMockDataMode();

  const [session, setSession] = useState(() => (mockMode ? null : readStoredSession()));
  const [user, setUser] = useState(() => {
    if (mockMode) return DEMO_CITIZEN_USER;
    const stored = readStoredSession();
    return stored?.user ? { ...stored.user, isAuthenticated: true } : null;
  });
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const clearSessionState = useCallback(() => {
    sessionRef.current = null;
    setSession(null);
    setUser(null);
    persistSession(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const currentRefreshToken = sessionRef.current?.refreshToken;
    if (mockMode || !currentRefreshToken) {
      return { ok: false };
    }
    try {
      const res = await api.auth.refresh(currentRefreshToken);
      const nextAccessToken = res?.session?.accessToken;
      if (!nextAccessToken) {
        clearSessionState();
        return { ok: false };
      }
      const nextSession = {
        accessToken: nextAccessToken,
        refreshToken: res.session.refreshToken || currentRefreshToken,
        tokenType: res.session.tokenType || 'bearer',
        expiresIn: res.session.expiresIn || 3600,
        user: sessionRef.current?.user || null,
      };
      sessionRef.current = nextSession;
      setSession(nextSession);
      persistSession(nextSession);
      return { ok: true, accessToken: nextAccessToken };
    } catch {
      clearSessionState();
      return { ok: false };
    }
  }, [mockMode, clearSessionState]);

  const getAccessToken = useCallback(async () => {
    if (mockMode) return null;
    return sessionRef.current?.accessToken || null;
  }, [mockMode]);

  useEffect(() => {
    configureApiAuth({
      getAccessToken,
      refreshSession,
      onUnauthorized: clearSessionState,
    });
  }, [getAccessToken, refreshSession, clearSessionState]);

  // Verify persisted session token against /auth/me on mount in backend mode
  useEffect(() => {
    if (mockMode || !session?.accessToken) return undefined;
    let cancelled = false;
    api.auth
      .me()
      .then((res) => {
        if (cancelled) return;
        const p = res?.profile;
        if (p) {
          setUser((prev) => ({
            ...(prev || {}),
            id: p.id || prev?.id,
            fullName: p.fullName || prev?.fullName || 'Citizen User',
            email: p.email || prev?.email || '',
            phone: p.mobileNumber || prev?.phone || '',
            state: p.state || prev?.state || '',
            district: p.district || prev?.district || '',
            role: prev?.role || 'citizen',
            avatar: buildAvatar(p.fullName || prev?.fullName),
            isAuthenticated: true,
          }));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 401) {
          clearSessionState();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mockMode, session?.accessToken, clearSessionState]);

  const applyBackendAuthResponse = useCallback((res, fallbackData = {}) => {
    const backendUser = res?.user || {};
    const backendSession = res?.session || {};
    const accessToken = backendSession.accessToken || backendUser.token || null;

    if (!accessToken) {
      throw new Error(
        res?.message ||
          'Account created, but no active session token was issued. Please confirm your email or sign in.'
      );
    }

    const normalizedUser = {
      id: backendUser.id,
      fullName: backendUser.fullName || fallbackData.fullName || 'BENEFO Citizen',
      email: backendUser.email || fallbackData.email || '',
      phone: backendUser.mobileNumber || backendUser.phone || fallbackData.mobileNumber || '',
      state: backendUser.state || fallbackData.state || '',
      district: backendUser.district || fallbackData.district || '',
      role: 'citizen',
      avatar: buildAvatar(backendUser.fullName || fallbackData.fullName),
      isAuthenticated: true,
    };

    const nextSession = {
      accessToken,
      refreshToken: backendSession.refreshToken || null,
      tokenType: backendSession.tokenType || 'bearer',
      expiresIn: backendSession.expiresIn || 3600,
      user: normalizedUser,
    };

    sessionRef.current = nextSession;
    setSession(nextSession);
    setUser(normalizedUser);
    persistSession(nextSession);
    return normalizedUser;
  }, []);

  const login = async (emailOrPhone, password) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await api.auth.login({
        identifier: emailOrPhone,
        email: String(emailOrPhone || '').includes('@') ? emailOrPhone : undefined,
        password,
      });

      if (mockMode) {
        const nextUser = {
          ...DEMO_CITIZEN_USER,
          ...(res?.user || {}),
          phone: res?.user?.mobileNumber || DEMO_CITIZEN_USER.phone,
          avatar: buildAvatar(res?.user?.fullName || DEMO_CITIZEN_USER.fullName),
          isAuthenticated: true,
        };
        setUser(nextUser);
        return { ok: true, user: nextUser };
      }

      const loggedUser = applyBackendAuthResponse(res, { email: emailOrPhone });
      return { ok: true, user: loggedUser };
    } catch (err) {
      const message = err?.message || 'Unable to sign in. Please check your credentials.';
      setAuthError(message);
      return { ok: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (data) => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await api.auth.register(data);
      if (mockMode) {
        const nextUser = {
          id: res?.user?.id || 'usr-' + Date.now(),
          fullName: data.fullName,
          email: data.email || 'citizen@benefo.in',
          phone: data.mobileNumber || '+91 98765 11111',
          state: data.state || 'All India',
          district: data.district || 'Default',
          role: 'citizen',
          avatar: buildAvatar(data.fullName),
          isAuthenticated: true,
          isDemoUser: true,
        };
        setUser(nextUser);
        return { ok: true, user: nextUser };
      }

      const registeredUser = applyBackendAuthResponse(res, data);
      return { ok: true, user: registeredUser };
    } catch (err) {
      const message = err?.message || 'Unable to register right now.';
      setAuthError(message);
      return { ok: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setAuthError(null);
    if (!mockMode && sessionRef.current?.accessToken) {
      try {
        await api.auth.logout();
      } catch {
        // Proceed with local session teardown even if remote revocation fails
      }
    }
    clearSessionState();
  };

  const loginAsDemo = () => {
    if (!mockMode) {
      setAuthError('Demo shortcut login is available only when VITE_USE_MOCK_DATA=true.');
      return { ok: false, error: 'Demo login disabled in backend mode.' };
    }
    setAuthError(null);
    setUser(DEMO_CITIZEN_USER);
    return { ok: true, user: DEMO_CITIZEN_USER };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAuthenticated: !!user?.isAuthenticated,
        isMockMode: mockMode,
        loading,
        error: authError,
        clearError: () => setAuthError(null),
        getAccessToken,
        refreshSession,
        login,
        register,
        logout,
        loginAsDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
