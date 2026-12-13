import { useFavorites } from '../favorites.jsx';

export default function FavoriteButton({ carId, withLabel = false, className = '' }) {
  const { isFavorite, toggle } = useFavorites();
  const saved = isFavorite(carId);
  return (
    <button
      type="button"
      className={`fav-btn ${saved ? 'saved' : ''} ${withLabel ? 'with-label' : ''} ${className}`}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from favorites' : 'Save to favorites'}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(carId); }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 20.500s-7.500-4.600-9-9.500C2 7.700 4 5 7 5c2 0 3.400 1 5 3 1.600-2 3-3 5-3 3 0 5 2.700 4 6-1.500 4.900-9 9.500-9 9.500z" />
      </svg>
      {withLabel && <span>{saved ? 'Saved' : 'Save car'}</span>}
    </button>
  );
}
