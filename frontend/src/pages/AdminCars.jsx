import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { CarImage } from '../components/CarCard.jsx';
import { ConfirmModal, EmptyState, ErrorMessage, Pagination, Spinner, StatusBadge } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { STATUSES, TRANSITIONS, dateTime, label, money } from '../utils.js';

export default function AdminCars() {
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  const [search, setSearch] = useState(params.get('search') || '');
  const { data, loading, error, reload } = useAsync(() => api.adminCars({ ...Object.fromEntries(params), limit: 10 }), [key]);
  const [pending, setPending] = useState(null); // { car, status }
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const update = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  const confirm = async () => {
    setBusy(true);
    setActionError('');
    try {
      if (pending.status === 'archived' && pending.viaDelete) await api.archiveCar(pending.car.id);
      else await api.changeStatus(pending.car.id, { status: pending.status, comment: comment.trim() });
      setPending(null);
      setComment('');
      reload();
    } catch (e) {
      setActionError(e.message);
    } finally { setBusy(false); }
  };
  const close = () => { setPending(null); setComment(''); setActionError(''); };

  return (
    <div className="container page">
      <div className="page-head page-head-row">
        <div><h1>Manage cars</h1><p className="muted">{data ? `${data.total} listings` : ''}</p></div>
        <Link className="btn btn-primary" to="/admin/cars/new">Add car</Link>
      </div>

      <div className="toolbar">
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); update({ search: search.trim() }); }}>
          <label className="sr-only" htmlFor="aq">Search cars</label>
          <input id="aq" type="search" placeholder="Search brand, model, VIN" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn btn-primary">Search</button>
        </form>
        <select aria-label="Filter by status" value={params.get('status') || ''} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        <select aria-label="Sort by" value={params.get('sort') || 'newest'} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="status">Status</option>
        </select>
      </div>

      <ErrorMessage error={error} onRetry={reload} />
      {loading && !data && <Spinner />}
      {data && (data.items.length === 0 ? <EmptyState title="No listings found">Change the search or status filter, or add a new car.</EmptyState> : (
        <>
          <table className="table table-cards">
            <thead><tr><th>Car</th><th>Price</th><th>Status</th><th>Updated</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c.id}>
                  <td data-label="Car">
                    <div className="cell-car">
                      <div className="thumb"><CarImage src={c.mainImage} brand={c.brand} /></div>
                      <div><strong>{c.brand} {c.model}</strong><small>{c.year}{c.vin ? `, ${c.vin}` : ''}</small></div>
                    </div>
                  </td>
                  <td data-label="Price">{money(c.priceUsd)}</td>
                  <td data-label="Status">
                    <div className="status-cell">
                      <StatusBadge status={c.status} />
                      <select aria-label={`Change status of ${c.brand} ${c.model}`} value="" onChange={(e) => e.target.value && setPending({ car: c, status: e.target.value })}>
                        <option value="">Change...</option>
                        {TRANSITIONS[c.status].map((s) => <option key={s} value={s}>{label(s)}</option>)}
                      </select>
                    </div>
                  </td>
                  <td data-label="Updated">{dateTime(c.updatedAt)}</td>
                  <td className="actions-cell">
                    <Link className="btn btn-small" to={`/admin/cars/${c.id}/edit`}>Edit</Link>
                    {c.status !== 'archived' && <button className="btn btn-small btn-danger-outline" onClick={() => setPending({ car: c, status: 'archived', viaDelete: true })}>Archive</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: p > 1 ? String(p) : '' })} />
        </>
      ))}

      {pending && (
        <ConfirmModal
          title={pending.viaDelete ? `Archive ${pending.car.brand} ${pending.car.model}?` : `Change status to ${pending.status}`}
          confirmLabel={pending.viaDelete ? 'Archive car' : 'Change status'}
          danger={pending.status === 'archived'} busy={busy} onConfirm={confirm} onCancel={close}
        >
          <p>{pending.car.brand} {pending.car.model} {pending.car.year}: {pending.car.status} to {pending.status}.{pending.status === 'archived' && ' It will disappear from the public catalogue. You can restore it to draft later.'}</p>
          {!pending.viaDelete && (
            <div className="field">
              <label htmlFor="cm">Comment (optional)</label>
              <textarea id="cm" rows="2" maxLength="300" value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
          )}
          {actionError && <p className="notice notice-error" role="alert">{actionError}</p>}
        </ConfirmModal>
      )}
    </div>
  );
}
