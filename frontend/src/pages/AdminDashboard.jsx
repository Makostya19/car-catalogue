import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ErrorMessage, Spinner, StatCard, StatusBadge } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { dateTime } from '../utils.js';

export default function AdminDashboard() {
  const { data, loading, error, reload } = useAsync(() => api.adminDashboard(), []);
  const s = data?.cars.byStatus;

  return (
    <div className="container page">
      <div className="page-head page-head-row">
        <div><h1>Admin dashboard</h1><p className="muted">Catalogue activity at a glance</p></div>
        <div className="actions">
          <Link className="btn btn-primary" to="/admin/cars/new">Add car</Link>
          <Link className="btn" to="/admin/cars">Manage cars</Link>
          <Link className="btn" to="/admin/users">Manage users</Link>
        </div>
      </div>
      <ErrorMessage error={error} onRetry={reload} />
      {loading && !data && <Spinner />}
      {data && (
        <>
          <div className="stats">
            <StatCard title="Total cars" value={data.cars.total} />
            <StatCard title="Available" value={s.available} tone="ok" />
            <StatCard title="Reserved" value={s.reserved} tone="warn" />
            <StatCard title="Sold" value={s.sold} />
            <StatCard title="Drafts" value={s.draft} hint={`${s.archived} archived`} />
            <StatCard title="Users" value={data.users.total} hint={`${data.users.admins} admin, ${data.users.active} active`} />
            <StatCard title="Favorites saved" value={data.favorites.total} />
          </div>

          <div className="two-col">
            <section className="panel">
              <h2>Most saved cars</h2>
              {data.topFavorited.length === 0 ? <p className="muted">No favorites yet.</p> : (
                <ul className="plain-list">
                  {data.topFavorited.map((c) => (
                    <li key={c.id}>
                      <span>{c.brand} {c.model} {c.year}</span>
                      <span className="row-end"><StatusBadge status={c.status} /><strong>{c.favoritesCount}</strong></span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="panel">
              <h2>Recent status changes</h2>
              {data.recentStatusChanges.length === 0 ? <p className="muted">Nothing yet.</p> : (
                <ul className="plain-list">
                  {data.recentStatusChanges.map((h) => (
                    <li key={h.id}>
                      <span>{h.brand} {h.model}<small>{h.oldStatus ?? 'new'} to {h.newStatus}, by {h.changedBy ?? 'unknown'}</small></span>
                      <small>{dateTime(h.createdAt)}</small>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
