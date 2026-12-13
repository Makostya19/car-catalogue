import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, getToken, setToken, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const navigate = useNavigate();
  const location = useLocation();

  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  useEffect(() => {
    if (!getToken()) return;
    api.me().then(setUser).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);

  // A 401 from any request logs the user out and sends them to the login page.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      navigate('/login', { state: { from: location.pathname + location.search, message: 'Your session has expired. Log in again.' } });
    });
  }, [logout, navigate, location]);

  const authenticate = async (fn, payload) => {
    const { token, ...profile } = await fn(payload);
    setToken(token);
    setUser(profile);
    return profile;
  };

  const value = useMemo(() => ({
    user, loading, logout,
    isAdmin: user?.role === 'admin',
    login: (p) => authenticate(api.login, p),
    register: (p) => authenticate(api.register, p),
  }), [user, loading, logout]); // eslint-disable-line react-hooks/exhaustive-deps

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
