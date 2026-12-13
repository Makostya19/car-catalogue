import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import CarCard from '../components/CarCard.jsx';
import { CardsSkeleton, ErrorMessage } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { FUEL_TYPES, fuelLabel } from '../utils.js';

export default function Home() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ brand: '', priceMax: '', fuelType: '' });
  const options = useAsync(() => api.filterOptions(), []);
  const latest = useAsync(() => api.cars({ limit: 6, sort: 'newest' }), []);
  const brands = options.data?.brands ?? [];

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams(Object.entries(form).filter(([, v]) => v));
    navigate(`/cars${qs.toString() ? `?${qs}` : ''}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>Used cars from Korea, inspected and ready to ship.</h1>
            <p className="lead">Browse the catalogue, save the cars you like and talk to us when you are ready to export.</p>
            <form className="spec-search" onSubmit={submit} aria-label="Quick search">
              <label>Brand
                <select value={form.brand} onChange={set('brand')}>
                  <option value="">Any brand</option>
                  {brands.map((b) => <option key={b.brand} value={b.brand}>{b.brand}</option>)}
                </select>
              </label>
              <label>Max price, USD
                <input type="number" min="0" inputMode="numeric" placeholder="30000" value={form.priceMax} onChange={set('priceMax')} />
              </label>
              <label>Fuel
                <select value={form.fuelType} onChange={set('fuelType')}>
                  <option value="">Any fuel</option>
                  {FUEL_TYPES.map((f) => <option key={f} value={f}>{fuelLabel(f)}</option>)}
                </select>
              </label>
              <button className="btn btn-signal" type="submit">Search cars</button>
            </form>
          </div>
          <aside className="included" aria-label="Included with every car">
            <h2>Included with every car</h2>
            <ul>
              <li><strong>Inspection report</strong><span>Condition and accident history checked before listing.</span></li>
              <li><strong>Export paperwork</strong><span>Deregistration and invoice prepared for customs.</span></li>
              <li><strong>Port shipping</strong><span>RoRo or container from Incheon, Busan or Pyeongtaek.</span></li>
            </ul>
          </aside>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>Latest arrivals</h2>
          <Link to="/cars" className="link-strong">See all cars</Link>
        </div>
        <ErrorMessage error={latest.error} onRetry={latest.reload} />
        {latest.loading && !latest.data ? <CardsSkeleton /> : (
          <div className="grid">{latest.data?.items.map((c) => <CarCard key={c.id} car={c} />)}</div>
        )}
      </section>

      <section className="container section">
        <h2>How an export works</h2>
        <ol className="steps">
          <li><strong>Pick a car</strong><span>Filter by price, year, fuel and mileage, then save favorites to compare later.</span></li>
          <li><strong>Reserve it</strong><span>We mark the car as reserved so nobody else can buy it while you arrange payment.</span></li>
          <li><strong>We ship it</strong><span>Paperwork, port handling and loading are done by our team in Korea.</span></li>
        </ol>
      </section>
    </>
  );
}
