import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import CarCard from '../components/CarCard.jsx';
import { CardsSkeleton, EmptyState, ErrorMessage, StatCard } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { money } from '../utils.js';

export default function UserDashboard() {
  const { user, isAdmin } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.myDashboard(), []);

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Hello, {user.name}</h1>
        <p className="muted">{user.email}</p>
      </div>
      {isAdmin && <p className="notice notice-info">You are an admin. <Link to="/admin">Open the admin dashboard</Link></p>}
      <ErrorMessage error={error} onRetry={reload} />
      {data && (
        <div className="stats">
          <StatCard title="Saved cars" value={data.favoritesCount} />
          <StatCard title="Still listed" value={data.availableCount} hint="Available or reserved" />
          <StatCard title="Average price" value={data.averagePriceUsd ? money(data.averagePriceUsd) : '-'} hint="Of listed favorites" />
        </div>
      )}
      <div className="section-head">
        <h2>Latest saved</h2>
        <Link to="/favorites" className="link-strong">All favorites</Link>
      </div>
      {loading && !data ? <CardsSkeleton count={3} /> : data && (
        data.latestFavorites.length === 0
          ? <EmptyState title="You have not saved any cars yet">Tap the heart on a car to keep it here. <Link to="/cars">Browse cars</Link></EmptyState>
          : <div className="grid">{data.latestFavorites.map((c) => <CarCard key={c.id} car={c} />)}</div>
      )}
    </div>
  );
}
