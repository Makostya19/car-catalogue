import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import { useAuth } from './auth.jsx';

const FavoritesContext = createContext(null);
export const useFavorites = () => useContext(FavoritesContext);

export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [ids, setIds] = useState(() => new Set());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setIds(new Set()); return; }
    api.favoriteIds().then((list) => setIds(new Set(list))).catch(() => {});
  }, [user]);

  const toggle = useCallback(async (carId) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search, message: 'Log in to save cars to your favorites.' } });
      return;
    }
    setError('');
    const had = ids.has(carId);
    const apply = (add) => setIds((prev) => { const next = new Set(prev); add ? next.add(carId) : next.delete(carId); return next; });
    apply(!had); // optimistic
    try {
      await (had ? api.removeFavorite(carId) : api.addFavorite(carId));
    } catch (e) {
      if (e.status === 409) return; // already saved on the server
      apply(had); // roll back
      setError(e.message);
    }
  }, [user, ids, navigate, location]);

  const value = useMemo(() => ({
    ids, count: ids.size, error, toggle,
    isFavorite: (id) => ids.has(id),
    forget: (id) => setIds((prev) => { const next = new Set(prev); next.delete(id); return next; }),
  }), [ids, error, toggle]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
