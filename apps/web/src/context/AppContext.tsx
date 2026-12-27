import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CefrLevel,
  ConsentType,
  LanguageTrackCode,
  UiLocale,
  UserRole,
} from '@tk/shared';
import { apiRequest } from '../lib/api';

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  isMinor: boolean;
  uiLocale: UiLocale;
  activeLanguageCode: LanguageTrackCode;
  activeLevelCode: CefrLevel;
  englishAccent: string;
  theme: 'light' | 'dark';
  isDemoAccount: boolean;
}

interface AppContextValue {
  user: SessionUser | null;
  consents: Record<ConsentType, boolean>;
  loadingAuth: boolean;
  uiLocale: UiLocale;
  activeLanguage: LanguageTrackCode;
  activeLevel: CefrLevel;
  theme: 'light' | 'dark';
  setUiLocale: (locale: UiLocale) => Promise<void>;
  setActivePath: (lang: LanguageTrackCode, level: CefrLevel) => Promise<void>;
  toggleTheme: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  updateConsent: (consentType: ConsentType, granted: boolean) => Promise<void>;
}

const DEFAULT_CONSENTS: Record<ConsentType, boolean> = {
  MICROPHONE_RECORDING: false,
  ANALYTICS: false,
  AI_COACHING: false,
  MINOR_GUARDIAN: false,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [consents, setConsents] = useState<Record<ConsentType, boolean>>(DEFAULT_CONSENTS);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [uiLocale, setUiLocaleState] = useState<UiLocale>(() => {
    const saved = localStorage.getItem('tk_ui_locale');
    return saved === 'en' || saved === 'de' ? saved : 'tr';
  });

  const [activeLanguage, setActiveLanguage] = useState<LanguageTrackCode>(() => {
    const saved = localStorage.getItem('tk_active_lang');
    return saved === 'en-for-tr' || saved === 'tr-for-foreigners' ? saved : 'de-for-tr';
  });

  const [activeLevel, setActiveLevel] = useState<CefrLevel>(() => {
    const saved = localStorage.getItem('tk_active_level');
    if (saved && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(saved)) {
      return saved as CefrLevel;
    }
    return 'A1';
  });

  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    return localStorage.getItem('tk_theme') === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.lang = uiLocale;
    localStorage.setItem('tk_theme', theme);
  }, [theme, uiLocale]);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<{
        user: SessionUser | null;
        consents: Record<ConsentType, boolean> | null;
      }>('/api/auth/me');
      setUser(data.user);
      setConsents(data.consents ?? DEFAULT_CONSENTS);
      if (data.user) {
        setUiLocaleState(data.user.uiLocale);
        setActiveLanguage(data.user.activeLanguageCode);
        setActiveLevel(data.user.activeLevelCode);
        setThemeState(data.user.theme);
      }
    } catch {
      setUser(null);
      setConsents(DEFAULT_CONSENTS);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const setUiLocale = useCallback(
    async (locale: UiLocale) => {
      setUiLocaleState(locale);
      localStorage.setItem('tk_ui_locale', locale);
      if (user) {
        await apiRequest('/api/me/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ uiLocale: locale }),
        }).catch(() => undefined);
      }
    },
    [user],
  );

  const setActivePath = useCallback(
    async (lang: LanguageTrackCode, level: CefrLevel) => {
      setActiveLanguage(lang);
      setActiveLevel(level);
      localStorage.setItem('tk_active_lang', lang);
      localStorage.setItem('tk_active_level', level);
      if (user) {
        await apiRequest('/api/me/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ activeLanguageCode: lang, activeLevelCode: level }),
        }).catch(() => undefined);
      }
    },
    [user],
  );

  const toggleTheme = useCallback(async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setThemeState(next);
    localStorage.setItem('tk_theme', next);
    if (user) {
      await apiRequest('/api/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ theme: next }),
      }).catch(() => undefined);
    }
  }, [theme, user]);

  const logout = useCallback(async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setConsents(DEFAULT_CONSENTS);
  }, []);

  const updateConsent = useCallback(
    async (consentType: ConsentType, granted: boolean) => {
      const res = await apiRequest<{ consents: Record<ConsentType, boolean> }>(
        '/api/me/consents',
        {
          method: 'PUT',
          body: JSON.stringify({ consentType, granted }),
        },
      );
      setConsents(res.consents);
    },
    [],
  );

  return (
    <AppContext.Provider
      value={{
        user,
        consents,
        loadingAuth,
        uiLocale,
        activeLanguage,
        activeLevel,
        theme,
        setUiLocale,
        setActivePath,
        toggleTheme,
        refreshAuth,
        logout,
        updateConsent,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
