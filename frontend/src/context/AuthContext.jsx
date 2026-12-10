import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

const AUTH_API_URL = `${API_BASE_URL}/api/auth`;
const TOKEN_STORAGE_KEY = 'auth_token';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    axios.defaults.headers.common.Authorization = `Bearer ${nextToken}`;
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    delete axios.defaults.headers.common.Authorization;
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!token) {
      delete axios.defaults.headers.common.Authorization;
      setLoading(false);
      return;
    }

    let isMounted = true;
    axios.defaults.headers.common.Authorization = `Bearer ${token}`;

    const verifyToken = async () => {
      try {
        const response = await axios.get(`${AUTH_API_URL}/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (isMounted) {
          setUser(response.data.user);
        }
      } catch {
        if (isMounted) {
          clearSession();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifyToken();

    return () => {
      isMounted = false;
    };
  }, [token, clearSession]);

  const login = useCallback(
    async ({ identifier, email, password, portalType }) => {
      const loginId = identifier || email;
      const response = await axios.post(`${AUTH_API_URL}/login`, {
        identifier: loginId,
        email: loginId,
        password,
        portalType,
      });
      persistSession(response.data.token, response.data.user);
      return response.data.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async ({ name, email, password, role }) => {
      const response = await axios.post(`${AUTH_API_URL}/register`, {
        name,
        email,
        password,
        role,
      });
      persistSession(response.data.token, response.data.user);
      return response.data.user;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await axios.post(`${AUTH_API_URL}/logout`);
    } catch {
      // Clear local session even if the logout request fails
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
