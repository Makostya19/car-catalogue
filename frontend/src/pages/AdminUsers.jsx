import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ConfirmModal, EmptyState, ErrorMessage, Pagination, Spinner } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { dateTime } from '../utils.js';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  const [search, setSearch] = useState(params.get('search') || '');
  const { data, loading, error, reload } = useAsync(() => api.adminUsers({ ...Object.fromEntries(params), limit: 10 }), [key]);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const update = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  const changeRole = async (u, role) => {
    setActionError('');
    try { await api.setUserRole(u.id, role); reload(); } catch (e) { setActionError(e.message); }
  };
  const toggleActive = async () => {
    setBusy(true);
    try { await api.setUserActive(target.id, !target.isActive); setTarget(null); reload(); }
    catch (e) { setActionError(e.message); setTarget(null); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page">
      <div className="page-head"><h1>Manage users</h1><p className="muted">{data ? `${data.total} users` : ''}</p></div>
      <div className="toolbar">
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); update({ search: search.trim() }); }}>
          <label className="sr-only" htmlFor="uq">Search users</label>
          <input id="uq" type="search" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn btn-primary">Search</button>
        </form>
        <select aria-label="Filter by role" value={params.get('role') || ''} onChange={(e) => update({ role: e.target.value })}>
          <option value="">All roles</option><option value="user">Users</option><option value="admin">Admins</option>
        </select>
      </div>
      <ErrorMessage error={error || actionError} onRetry={reload} />
      {loading && !data && <Spinner />}
      {data && (data.items.length === 0 ? <EmptyState title="No users found">Try a different search.</EmptyState> : (
        <>
          <table className="table table-cards">
            <thead><tr><th>User</th><th>Role</th><th>Favorites</th><th>Joined</th><th>Access</th></tr></thead>
            <tbody>
              {data.items.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id} className={u.isActive ? '' : 'row-muted'}>
                    <td data-label="User"><strong>{u.name}{self && ' (you)'}</strong><small>{u.email}</small></td>
                    <td data-label="Role">
                      <select aria-label={`Role of ${u.name}`} value={u.role} disabled={self} title={self ? 'You cannot change your own role' : undefined} onChange={(e) => changeRole(u, e.target.value)}>
                        <option value="user">User</option><option value="admin">Admin</option>
                      </select>
                    </td>
                    <td data-label="Favorites">{u.favoritesCount}</td>
                    <td data-label="Joined">{dateTime(u.createdAt)}</td>
                    <td className="actions-cell">
                      {u.isActive ? <span className="badge badge-available">Active</span> : <span className="badge badge-archived">Blocked</span>}
                      <button className="btn btn-small" disabled={self} title={self ? 'You cannot block yourself' : undefined} onClick={() => setTarget(u)}>{u.isActive ? 'Block' : 'Unblock'}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />
        </>
      ))}
      {target && (
        <ConfirmModal title={`${target.isActive ? 'Block' : 'Unblock'} ${target.name}?`} confirmLabel={target.isActive ? 'Block user' : 'Unblock user'} danger={target.isActive} busy={busy} onConfirm={toggleActive} onCancel={() => setTarget(null)}>
          <p>{target.isActive ? 'They will not be able to log in or use saved favorites until unblocked.' : 'They will be able to log in again.'}</p>
        </ConfirmModal>
      )}
    </div>
  );
}
