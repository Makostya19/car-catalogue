import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import AccessDenied from '../pages/AccessDenied.jsx';
import { Spinner } from './ui.jsx';

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, message: 'Log in to continue.' }} />;
  return children;
}

export function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname, message: 'Log in to continue.' }} />;
  return user.role === role ? children : <AccessDenied />;
}
