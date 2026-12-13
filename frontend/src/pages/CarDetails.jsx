import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, imageUrl } from '../api.js';
import { CarImage } from '../components/CarCard.jsx';
import FavoriteButton from '../components/FavoriteButton.jsx';
import { EmptyState, ErrorMessage, Spinner, StatusBadge } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { driveLabel, fuelLabel, km, label, money } from '../utils.js';

export default function CarDetails() {
  const { id } = useParams();
  const { data: car, loading, error, reload } = useAsync(() => api.car(id), [id]);
  const [selected, setSelected] = useState(0);

  if (loading && !car) return <div className="container page"><Spinner text="Loading car" /></div>;
  if (error?.status === 404 || error?.status === 400) {
    return (
      <div className="container page">
        <EmptyState title="This car is no longer listed">
          It may have been sold or removed. <Link to="/cars">Browse other cars</Link>
        </EmptyState>
      </div>
    );
  }
  if (error) return <div className="container page"><ErrorMessage error={error} onRetry={reload} /></div>;

  const images = car.images.length ? car.images : [];
  const title = `${car.brand} ${car.model}`;
  const rows = [
    ['Year', car.year], ['Generation', car.generation], ['Mileage', km(car.mileageKm)],
    ['Fuel', fuelLabel(car.fuelType)], ['Transmission', label(car.transmission)], ['Body type', label(car.bodyType)],
    ['Engine', car.engineVolume ? `${car.engineVolume.toFixed(1)} L` : car.fuelType === 'electric' ? 'Electric motor' : null],
    ['Drive', driveLabel(car.driveType)], ['Color', car.color], ['VIN', car.vin],
  ].filter(([, v]) => v);

  return (
    <div className="container page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/cars">Cars</Link><span aria-hidden="true">/</span><span>{title}</span></nav>
      <div className="detail">
        <div className="gallery">
          <div className="gallery-main"><CarImage src={images[selected]?.imageUrl} brand={car.brand} alt={`${title}, photo ${selected + 1}`} /></div>
          {images.length > 1 && (
            <ul className="thumbs" aria-label="Photos">
              {images.map((img, i) => (
                <li key={img.id}>
                  <button className={i === selected ? 'current' : ''} onClick={() => setSelected(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === selected}>
                    <img src={imageUrl(img.imageUrl)} alt="" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="detail-info">
          <div className="detail-top"><StatusBadge status={car.status} /></div>
          <h1>{title}</h1>
          <p className="muted">{car.year}{car.generation ? `, ${car.generation}` : ''}. {car.locationCity ? `${car.locationCity}, ` : ''}{car.locationCountry}</p>
          <p className="detail-price">{money(car.priceUsd)}</p>
          <FavoriteButton carId={car.id} withLabel className="detail-fav" />
          {car.status === 'reserved' && <p className="notice notice-warn">This car is reserved for another buyer. It may become available again.</p>}

          <h2 className="h-small">Specifications</h2>
          <dl className="spec-table">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </div>

      <div className="detail-text">
        {car.description && <section><h2 className="h-small">About this car</h2><p>{car.description}</p></section>}
        {car.exportNotes && <section><h2 className="h-small">Export information</h2><p>{car.exportNotes}</p></section>}
      </div>
    </div>
  );
}
