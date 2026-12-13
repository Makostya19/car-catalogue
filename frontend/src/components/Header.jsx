import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useFavorites } from '../favorites.jsx';

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useFavorites();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname]);

  const out = () => { logout(); navigate('/'); };
  const cls = ({ isActive }) => (isActive ? 'active' : undefined);

  return (
    <header className="site-header">
      <div className="container header-row">
        <Link to="/" className="brand" aria-label="Harbor Motors home">
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#ffc61a" /><path d="M6 21l2-6c.5-1.300 1.500-2 3-2h10c1.500 0 2.500.700 3 2l2 6v3H6z" fill="#0c1b2e" /></svg>
          <span>Harbor Motors</span>
        </Link>
        <button className="menu-toggle" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
        <nav id="site-nav" className={`site-nav ${open ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/cars" className={cls}>Cars</NavLink>
          {user && <NavLink to="/favorites" className={cls}>Favorites{count > 0 && <span className="count">{count}</span>}</NavLink>}
          {user && <NavLink to="/dashboard" className={cls}>Dashboard</NavLink>}
          {isAdmin && <NavLink to="/admin" className={cls}>Admin</NavLink>}
          <span className="nav-spacer" />
          {user ? (
            <>
              <span className="nav-user">{user.name}</span>
              <button className="btn btn-small btn-ghost" onClick={out}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={cls}>Log in</NavLink>
              <Link to="/register" className="btn btn-small btn-signal">Create account</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
