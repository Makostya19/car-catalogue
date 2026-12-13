import { Link } from 'react-router-dom';
import { imageUrl } from '../api.js';
import { fuelLabel, km, money } from '../utils.js';
import FavoriteButton from './FavoriteButton.jsx';
import { StatusBadge } from './ui.jsx';

export function CarImage({ src, brand, alt = '' }) {
  const url = imageUrl(src);
  return url
    ? <img src={url} alt={alt} loading="lazy" />
    : <div className="img-placeholder" aria-hidden="true">{brand}</div>;
}

export default function CarCard({ car, onRemove }) {
  const title = `${car.brand} ${car.model}`;
  const body = (
    <>
      <div className="card-media">
        <CarImage src={car.mainImage} brand={car.brand} alt={title} />
        {!car.unavailable && <StatusBadge status={car.status} />}
      </div>
      <div className="card-body">
        <h3>{title}</h3>
        <p className="card-sub">{car.year}{car.generation ? `, ${car.generation}` : ''}</p>
        <dl className="specs">
          <div><dt>Mileage</dt><dd>{km(car.mileageKm)}</dd></div>
          <div><dt>Fuel</dt><dd>{fuelLabel(car.fuelType)}</dd></div>
          <div><dt>Gearbox</dt><dd>{car.transmission === 'automatic' ? 'Auto' : 'Manual'}</dd></div>
        </dl>
        <div className="card-foot">
          <strong className="price">{money(car.priceUsd)}</strong>
          <span className="where">{car.locationCity || car.locationCountry}</span>
        </div>
      </div>
    </>
  );

  if (car.unavailable) {
    return (
      <article className="card card-unavailable">
        <div className="card-static">{body}</div>
        <div className="card-note">
          <span>No longer listed</span>
          <button className="btn btn-small" onClick={() => onRemove?.(car.id)}>Remove</button>
        </div>
      </article>
    );
  }
  return (
    <article className="card">
      <Link to={`/cars/${car.id}`} className="card-link" aria-label={`${title}, ${car.year}, ${money(car.priceUsd)}`}>{body}</Link>
      <FavoriteButton carId={car.id} className="card-fav" />
    </article>
  );
}
