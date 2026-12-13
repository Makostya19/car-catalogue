import { useEffect, useId, useRef } from 'react';
import { label } from '../utils.js';

export const Spinner = ({ text = 'Loading' }) => (
  <div className="spinner-wrap" role="status"><span className="spinner" aria-hidden="true" /><span>{text}</span></div>
);

export const CardsSkeleton = ({ count = 6 }) => (
  <div className="grid" aria-busy="true" aria-label="Loading cars">
    {Array.from({ length: count }, (_, i) => (
      <div className="card skeleton-card" key={i}><div className="sk sk-img" /><div className="sk sk-line" /><div className="sk sk-line short" /></div>
    ))}
  </div>
);

export const ErrorMessage = ({ error, onRetry }) => !error ? null : (
  <div className="notice notice-error" role="alert">
    <span>{typeof error === 'string' ? error : error.message}</span>
    {onRetry && <button className="btn btn-small" onClick={onRetry}>Try again</button>}
  </div>
);

export const EmptyState = ({ title, children }) => (
  <div className="empty"><h3>{title}</h3><p>{children}</p></div>
);

export const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{label(status)}</span>;

export const StatCard = ({ title, value, hint, tone }) => (
  <div className={`stat ${tone ? `stat-${tone}` : ''}`}>
    <span className="stat-title">{title}</span>
    <strong className="stat-value">{value}</strong>
    {hint && <span className="stat-hint">{hint}</span>}
  </div>
);

export function Field({ label: text, error, hint, children, ...props }) {
  const id = useId();
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{text}</label>
      {children ? children(id, error) : <input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-err` : undefined} {...props} />}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="error-text" id={`${id}-err`} role="alert">{error}</span>}
    </div>
  );
}

export function SelectField({ label: text, error, value, onChange, options, placeholder, name }) {
  return (
    <Field label={text} error={error}>
      {(id) => (
        <select id={id} name={name} value={value ?? ''} onChange={onChange} aria-invalid={Boolean(error)}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{label(o)}</option>))}
        </select>
      )}
    </Field>
  );
}

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const pages = [];
  for (let p = Math.max(1, page - 1); p <= Math.min(totalPages, page + 1); p++) pages.push(p);
  if (!pages.includes(1)) pages.unshift(1);
  if (!pages.includes(totalPages)) pages.push(totalPages);
  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="btn btn-small" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <ul>
        {pages.map((p, i) => (
          <li key={p}>
            {i > 0 && p - pages[i - 1] > 1 && <span className="gap" aria-hidden="true">...</span>}
            <button className={`page ${p === page ? 'current' : ''}`} aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}>{p}</button>
          </li>
        ))}
      </ul>
      <button className="btn btn-small" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

export function ConfirmModal({ title, children, confirmLabel = 'Confirm', danger, busy, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.querySelector('textarea, button.btn-primary, button.btn-danger')?.focus();
    const onKey = (e) => e.key === 'Escape' && onCancel();
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [onCancel]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <h2>{title}</h2>
        <div className="modal-body">{children}</div>
        <div className="modal-actions">
          <button className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>{busy ? 'Working...' : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
