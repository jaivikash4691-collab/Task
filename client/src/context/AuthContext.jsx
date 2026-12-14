import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('neonbit_token'));
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const applyUser = useCallback(
    (userData) => {
      setUser(userData);
      if (userData?.theme_preference) {
        setTheme(userData.theme_preference);
      }
    },
    [setTheme]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('neonbit_token');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('neonbit_token');
    if (!storedToken) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      applyUser(data.user);
      return data.user;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [applyUser, logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauth = () => logout();
    window.addEventListener('neonbit:unauthorized', handleUnauth);
    return () => window.removeEventListener('neonbit:unauthorized', handleUnauth);
  }, [logout]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('neonbit_token', data.token);
    setToken(data.token);
    applyUser(data.user);
    return data.user;
  };

  const register = async ({ full_name, email, password, confirm_password }) => {
    const { data } = await api.post('/auth/register', {
      full_name,
      email,
      password,
      confirm_password,
    });
    localStorage.setItem('neonbit_token', data.token);
    setToken(data.token);
    applyUser(data.user);
    return data.user;
  };

  const updateUserProfile = async (payload) => {
    const { data } = await api.put('/users/profile', payload);
    applyUser(data.profile);
    return data.profile;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser,
        updateUserProfile,
        setUser: applyUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
