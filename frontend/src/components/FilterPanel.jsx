import { useEffect, useRef, useState } from 'react';
import { BODY_TYPES, FUEL_TYPES, TRANSMISSIONS, label } from '../utils.js';
import { Field, SelectField } from './ui.jsx';

const KEYS = ['brand', 'model', 'yearMin', 'yearMax', 'priceMin', 'priceMax', 'mileageMax', 'fuelType', 'transmission', 'bodyType', 'status'];

function validate(d) {
  const errs = {};
  for (const [a, b, name] of [['yearMin', 'yearMax', 'Year'], ['priceMin', 'priceMax', 'Price']]) {
    if (d[a] && d[b] && Number(d[a]) > Number(d[b])) errs[a] = `${name} min must not exceed max`;
  }
  for (const k of ['yearMin', 'yearMax', 'priceMin', 'priceMax', 'mileageMax']) {
    if (d[k] && (!Number.isFinite(Number(d[k])) || Number(d[k]) < 0)) errs[k] = 'Enter a positive number';
  }
  return errs;
}

export default function FilterPanel({ values, brands, open, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState(values);
  const [errors, setErrors] = useState({});
  const timer = useRef();

  useEffect(() => setDraft(values), [values]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const models = brands.find((b) => b.brand === draft.brand)?.models ?? [];

  // Filters apply on their own: dropdowns right away, number fields after a short pause in typing.
  const apply = (next) => {
    const errs = validate(next);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onApply(Object.fromEntries(KEYS.map((k) => [k, next[k] || ''])));
  };
  const change = (k, instant) => (e) => {
    const next = { ...draft, [k]: e.target.value, ...(k === 'brand' ? { model: '' } : {}) };
    setDraft(next);
    clearTimeout(timer.current);
    if (instant) apply(next);
    else timer.current = setTimeout(() => apply(next), 500);
  };

  return (
    <>
      {open && <div className="drawer-backdrop" onClick={onClose} />}
      <aside className={`filters ${open ? 'open' : ''}`} aria-label="Filters">
        <form onSubmit={(e) => e.preventDefault()} noValidate>
          <div className="filters-head">
            <h2>Filters</h2>
            <button type="button" className="btn btn-small btn-ghost close-filters" onClick={onClose}>Close</button>
          </div>
          <SelectField label="Brand" value={draft.brand} onChange={change('brand', true)} placeholder="Any brand" options={brands.map((b) => b.brand)} />
          <SelectField label="Model" value={draft.model} onChange={change('model', true)} placeholder={draft.brand ? 'Any model' : 'Choose a brand first'} options={models} />
          <div className="pair">
            <Field label="Year from" type="number" inputMode="numeric" min="1980" value={draft.yearMin || ''} onChange={change('yearMin')} error={errors.yearMin} />
            <Field label="Year to" type="number" inputMode="numeric" min="1980" value={draft.yearMax || ''} onChange={change('yearMax')} error={errors.yearMax} />
          </div>
          <div className="pair">
            <Field label="Price from, USD" type="number" inputMode="numeric" min="0" value={draft.priceMin || ''} onChange={change('priceMin')} error={errors.priceMin} />
            <Field label="Price to, USD" type="number" inputMode="numeric" min="0" value={draft.priceMax || ''} onChange={change('priceMax')} error={errors.priceMax} />
          </div>
          <Field label="Max mileage, km" type="number" inputMode="numeric" min="0" value={draft.mileageMax || ''} onChange={change('mileageMax')} error={errors.mileageMax} />
          <SelectField label="Fuel type" value={draft.fuelType} onChange={change('fuelType', true)} placeholder="Any fuel" options={FUEL_TYPES.map((f) => [f, f === 'lpg' ? 'LPG' : label(f)])} />
          <SelectField label="Transmission" value={draft.transmission} onChange={change('transmission', true)} placeholder="Any" options={TRANSMISSIONS} />
          <SelectField label="Body type" value={draft.bodyType} onChange={change('bodyType', true)} placeholder="Any body type" options={BODY_TYPES} />
          <SelectField label="Status" value={draft.status} onChange={change('status', true)} placeholder="Available and reserved" options={['available', 'reserved']} />
          <div className="filters-actions">
            <button type="button" className="btn" onClick={() => { clearTimeout(timer.current); setErrors({}); onReset(); }}>Reset filters</button>
            <button type="button" className="btn btn-primary close-filters" onClick={onClose}>Done</button>
          </div>
        </form>
      </aside>
    </>
  );
}