import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import CarCard from '../components/CarCard.jsx';
import { CardsSkeleton, EmptyState, ErrorMessage, Pagination } from '../components/ui.jsx';
import { useFavorites } from '../favorites.jsx';
import { useAsync } from '../hooks.js';

export default function Favorites() {
  const [page, setPage] = useState(1);
  const { ids, error: favError, forget } = useFavorites();
  // reload when a heart is toggled elsewhere on this page (ids size changes)
  const { data, loading, error, reload } = useAsync(() => api.favorites({ page, limit: 12 }), [page, ids.size]);

  const [removeError, setRemoveError] = useState('');
  const removeUnavailable = async (id) => {
    setRemoveError('');
    try { await api.removeFavorite(id); forget(id); reload(); } catch (e) { setRemoveError(e.message); }
  };

  // after removing the last item on a page, step back one page
  useEffect(() => { if (data && data.items.length === 0 && page > 1) setPage(page - 1); }, [data, page]);

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Favorites</h1>
        <p className="muted">{data ? `${data.total} saved` : ''}</p>
      </div>
      <ErrorMessage error={error || favError || removeError} onRetry={reload} />
      {loading && !data ? <CardsSkeleton count={3} /> : data && (
        data.items.length === 0
          ? <EmptyState title="Nothing saved yet">Tap the heart on any car to save it. <Link to="/cars">Browse cars</Link></EmptyState>
          : (
            <>
              <div className="grid">{data.items.map((c) => <CarCard key={c.id} car={c} onRemove={removeUnavailable} />)}</div>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
            </>
          )
      )}
    </div>
  );
}
