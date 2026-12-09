import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api/client';

const SESSION_KEY = '@sc_portal_session';

const DEFAULT_SETTINGS = {
  portal_name: 'Smart Complaint Portal',
  portal_tagline: 'AI-Powered Complaints & Prevention System',
  support_email: 'support@smartcomplaint.gov',
  support_phone: '+1-800-555-0199',
  dark_mode: false,
  email_notifications: true,
  auto_assign_complaints: true,
  normal_sla_hours: 168,
  high_sla_hours: 72,
  urgent_sla_hours: 24,
};

const AppContext = createContext(undefined);

export function homeScreenForRole(role) {
  if (role === 'admin') return 'AdminDashboard';
  if (role === 'volunteer') return 'VolunteerDashboard';
  return 'UserPortal';
}

export const AppProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [currentScreen, setCurrentScreen] = useState('Landing');
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const refreshSettings = async () => {
    try {
      const s = await api.getSettings(session);
      setSettings(s);
    } catch {
      // Keep defaults if offline
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setSession(parsed);
          setCurrentScreen(homeScreenForRole(parsed.role));
        }
      } catch {
        // Ignore storage errors
      } finally {
        setLoadingSession(false);
      }
      await refreshSettings();
    })();
  }, []);

  const navigate = (screen) => {
    if (screen === currentScreen) return;
    setHistory((prev) => [...prev.slice(-15), currentScreen]);
    setCurrentScreen(screen);
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setCurrentScreen(prev);
    } else if (session) {
      setCurrentScreen(homeScreenForRole(session.role));
    } else {
      setCurrentScreen('Landing');
    }
  };

  const signIn = async (nextSession) => {
    setSession(nextSession);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setHistory([]);
    setCurrentScreen(homeScreenForRole(nextSession.role));
  };

  const signOut = async () => {
    setSession(null);
    await AsyncStorage.removeItem(SESSION_KEY);
    setHistory([]);
    setCurrentScreen('Login');
  };

  return (
    <AppContext.Provider
      value={{
        session,
        loadingSession,
        currentScreen,
        history,
        navigate,
        goBack,
        signIn,
        signOut,
        settings,
        refreshSettings,
        setSettingsLocal: setSettings,
        darkMode: Boolean(settings.dark_mode),
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
