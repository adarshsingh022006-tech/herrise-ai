import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { SUPPORTED_LANGUAGES } from '../i18n';

const AuthContext = createContext(null);
const VALID_LANGS = SUPPORTED_LANGUAGES.map((l) => l.code);

export function AuthProvider({ children }) {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [storageMode, setStorageMode] = useState('mongodb');
  const [loading, setLoading] = useState(true);

  const syncLanguage = useCallback(
    (lang) => {
      if (lang && VALID_LANGS.includes(lang) && i18n.language !== lang) {
        i18n.changeLanguage(lang);
        localStorage.setItem('herrise_lang', lang);
      }
    },
    [i18n]
  );

  const refreshUser = useCallback(async () => {
    try {
      const [healthRes, meRes] = await Promise.allSettled([
        api.get('/health'),
        api.get('/auth/me'),
      ]);

      if (healthRes.status === 'fulfilled' && healthRes.value?.data?.storageMode) {
        setStorageMode(healthRes.value.data.storageMode);
      }
      if (meRes.status === 'fulfilled' && meRes.value?.data?.user) {
        setUser(meRes.value.data.user);
        syncLanguage(meRes.value.data.user.preferredLanguage);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [syncLanguage]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error?.response?.status;
        const url = error?.config?.url || '';
        const isAuthEndpoint =
          url.includes('/auth/login') ||
          url.includes('/auth/register') ||
          url.includes('/auth/demo-login') ||
          url.includes('/auth/me');
        if (status === 401 && !isAuthEndpoint) {
          setUser(null);
        }
        return Promise.reject(error);
      }
    );
    return () => api.interceptors.response.eject(interceptorId);
  }, []);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    setUser(data.user);
    if (data.storageMode) setStorageMode(data.storageMode);
    syncLanguage(data.user.preferredLanguage);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setUser(data.user);
    if (data.storageMode) setStorageMode(data.storageMode);
    syncLanguage(data.user.preferredLanguage);
    return data.user;
  };

  const demoLogin = async (role = 'entrepreneur') => {
    const { data } = await api.post('/auth/demo-login', { role });
    setUser(data.user);
    if (data.storageMode) setStorageMode(data.storageMode);
    syncLanguage(data.user.preferredLanguage);
    return data.user;
  };

  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        storageMode,
        loading,
        login,
        register,
        demoLogin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
