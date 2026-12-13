import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import CarCard from '../components/CarCard.jsx';
import FilterPanel from '../components/FilterPanel.jsx';
import { CardsSkeleton, EmptyState, ErrorMessage, Pagination } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { SORT_OPTIONS } from '../utils.js';

const FILTER_KEYS = ['brand', 'model', 'yearMin', 'yearMax', 'priceMin', 'priceMax', 'mileageMax', 'fuelType', 'transmission', 'bodyType', 'status'];

export default function Catalogue() {
  const [params, setParams] = useSearchParams();
  const [drawer, setDrawer] = useState(false);
  const key = params.toString();
  const query = useMemo(() => Object.fromEntries(params.entries()), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [search, setSearch] = useState(query.search || '');

  const cars = useAsync(() => api.cars({ ...query, limit: 12 }), [key]);
  const options = useAsync(() => api.filterOptions(), []);
  const filterValues = useMemo(() => Object.fromEntries(FILTER_KEYS.map((k) => [k, query[k] || ''])), [query]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };
  const reset = () => { setSearch(''); setParams(new URLSearchParams()); };
  const activeFilters = FILTER_KEYS.filter((k) => query[k]).length;
  const data = cars.data;

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Cars for export</h1>
        <p className="muted">{data ? `${data.total} ${data.total === 1 ? 'car' : 'cars'} found` : 'Searching...'}</p>
      </div>

      <div className="toolbar">
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); update({ search: search.trim() }); }}>
          <label className="sr-only" htmlFor="q">Search by brand, model, VIN or description</label>
          <input id="q" type="search" placeholder="Search brand, model, VIN" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn btn-primary" type="submit">Search</button>
        </form>
        <label className="sort">
          <span className="sr-only">Sort by</span>
          <select aria-label="Sort by" value={query.sort || 'newest'} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
            {SORT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <button className="btn filters-toggle" onClick={() => setDrawer(true)}>Filters{activeFilters > 0 && <span className="count">{activeFilters}</span>}</button>
      </div>

      <div className="layout">
        <FilterPanel values={filterValues} brands={options.data?.brands ?? []} open={drawer} onClose={() => setDrawer(false)} onApply={update} onReset={reset} />
        <section aria-live="polite">
          <ErrorMessage error={cars.error} onRetry={cars.reload} />
          {cars.loading && !data ? <CardsSkeleton /> : data && (
            data.items.length === 0 ? (
              <EmptyState title="No cars match your search">
                Try removing a filter or searching for a different brand. <button className="link-btn" onClick={reset}>Clear all filters</button>
              </EmptyState>
            ) : (
              <>
                <div className={`grid ${cars.loading ? 'is-loading' : ''}`}>{data.items.map((c) => <CarCard key={c.id} car={c} />)}</div>
                <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => { update({ page: p > 1 ? String(p) : '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
              </>
            )
          )}
        </section>
      </div>
    </div>
  );
}
