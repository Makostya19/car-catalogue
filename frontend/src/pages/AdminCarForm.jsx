import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, imageUrl } from '../api.js';
import { ErrorMessage, Field, SelectField, Spinner, StatusBadge } from '../components/ui.jsx';
import { useAsync } from '../hooks.js';
import { BODY_TYPES, DRIVE_TYPES, FUEL_TYPES, TRANSMISSIONS, dateTime, fuelLabel } from '../utils.js';

const EMPTY = {
  brand: '', model: '', generation: '', year: '', vin: '', priceUsd: '', mileageKm: '', fuelType: 'petrol',
  transmission: 'automatic', bodyType: '', engineVolume: '', driveType: '', color: '', locationCountry: 'South Korea',
  locationCity: '', description: '', exportNotes: '', status: 'draft',
};
const MAX_MB = 5;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function validate(f) {
  const e = {};
  const year = Number(f.year);
  const maxYear = new Date().getFullYear() + 1;
  if (!f.brand.trim()) e.brand = 'Brand is required';
  if (!f.model.trim()) e.model = 'Model is required';
  if (!f.year || !Number.isInteger(year) || year < 1980 || year > maxYear) e.year = `Enter a year between 1980 and ${maxYear}`;
  if (!f.priceUsd || !(Number(f.priceUsd) > 0)) e.priceUsd = 'Price must be greater than 0';
  if (f.mileageKm === '' || !Number.isInteger(Number(f.mileageKm)) || Number(f.mileageKm) < 0) e.mileageKm = 'Mileage must be a whole number, 0 or more';
  if (f.engineVolume !== '' && !(Number(f.engineVolume) > 0)) e.engineVolume = 'Engine volume must be greater than 0';
  if (f.vin && !/^[A-Za-z0-9]{11,17}$/.test(f.vin)) e.vin = 'VIN must be 11 to 17 letters and digits';
  if (f.description.length > 3000) e.description = 'Description is too long (3000 characters max)';
  return e;
}

export default function AdminCarForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [mainId, setMainId] = useState(null);

  const { data: car, loading, error } = useAsync(() => (editing ? api.adminCar(id) : Promise.resolve(null)), [id]);
  const history = useAsync(() => (editing ? api.adminCarHistory(id) : Promise.resolve([])), [id]);

  useEffect(() => {
    if (!car) return;
    setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, car[k] == null ? '' : String(car[k])])));
    setMainId(car.images.find((i) => i.isMain)?.id ?? null);
  }, [car]);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const existing = (car?.images ?? []).filter((i) => !removed.includes(i.id));

  const addFiles = (e) => {
    const picked = [...e.target.files];
    e.target.value = '';
    const bad = picked.find((f) => !OK_TYPES.includes(f.type));
    const big = picked.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (bad) return setErrors((x) => ({ ...x, images: `${bad.name}: only jpg, png and webp images are allowed` }));
    if (big) return setErrors((x) => ({ ...x, images: `${big.name} is larger than ${MAX_MB} MB` }));
    if (files.length + existing.length + picked.length > 10) return setErrors((x) => ({ ...x, images: 'A car can have up to 10 images' }));
    setErrors((x) => ({ ...x, images: undefined }));
    setFiles((cur) => [...cur, ...picked]);
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) { document.querySelector('.has-error input, .has-error select, .has-error textarea')?.focus(); return; }

    const data = new FormData();
    for (const [k, v] of Object.entries(form)) {
      if (k === 'status' && editing) continue;
      if (v !== '') data.append(k, typeof v === 'string' ? v.trim() : v);
    }
    files.forEach((f) => data.append('images', f));
    if (editing) {
      if (removed.length) data.append('removeImageIds', removed.join(','));
      if (mainId && !removed.includes(mainId)) data.append('mainImageId', mainId);
    }
    setBusy(true);
    try {
      await (editing ? api.updateCar(id, data) : api.createCar(data));
      navigate('/admin/cars');
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      setFormError(err.message);
    } finally { setBusy(false); }
  };

  if (editing && loading && !car) return <div className="container page"><Spinner /></div>;
  if (editing && error) return <div className="container page"><ErrorMessage error={error} /><Link to="/admin/cars">Back to cars</Link></div>;

  return (
    <div className="container page narrow-wide">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/admin/cars">Cars</Link><span aria-hidden="true">/</span><span>{editing ? 'Edit' : 'New car'}</span></nav>
      <div className="page-head"><h1>{editing ? `Edit ${car?.brand ?? ''} ${car?.model ?? ''}` : 'Add a car'}</h1></div>
      <form className="form" onSubmit={submit} noValidate>
        <ErrorMessage error={formError} />
        <fieldset><legend>Car</legend>
          <div className="grid-2">
            <Field label="Brand" value={form.brand} onChange={set('brand')} error={errors.brand} maxLength="60" />
            <Field label="Model" value={form.model} onChange={set('model')} error={errors.model} maxLength="60" />
            <Field label="Generation" value={form.generation} onChange={set('generation')} error={errors.generation} maxLength="60" />
            <Field label="Year" type="number" inputMode="numeric" value={form.year} onChange={set('year')} error={errors.year} />
            <Field label="Price, USD" type="number" inputMode="decimal" min="0" step="any" value={form.priceUsd} onChange={set('priceUsd')} error={errors.priceUsd} />
            <Field label="Mileage, km" type="number" inputMode="numeric" min="0" value={form.mileageKm} onChange={set('mileageKm')} error={errors.mileageKm} />
            <Field label="VIN" value={form.vin} onChange={set('vin')} error={errors.vin} hint="Optional, 11 to 17 characters" maxLength="17" />
          </div>
        </fieldset>
        <fieldset><legend>Specifications</legend>
          <div className="grid-2">
            <SelectField label="Fuel type" value={form.fuelType} onChange={set('fuelType')} error={errors.fuelType} options={FUEL_TYPES.map((f) => [f, fuelLabel(f)])} />
            <SelectField label="Transmission" value={form.transmission} onChange={set('transmission')} error={errors.transmission} options={TRANSMISSIONS} />
            <SelectField label="Body type" value={form.bodyType} onChange={set('bodyType')} error={errors.bodyType} placeholder="Not set" options={BODY_TYPES} />
            <SelectField label="Drive type" value={form.driveType} onChange={set('driveType')} error={errors.driveType} placeholder="Not set" options={DRIVE_TYPES.map((d) => [d, d.toUpperCase()])} />
            <Field label="Engine volume, L" type="number" inputMode="decimal" step="0.1" min="0" value={form.engineVolume} onChange={set('engineVolume')} error={errors.engineVolume} hint="Leave empty for electric cars" />
            <Field label="Color" value={form.color} onChange={set('color')} error={errors.color} maxLength="30" />
          </div>
        </fieldset>
        <fieldset><legend>Location and export</legend>
          <div className="grid-2">
            <Field label="Country" value={form.locationCountry} onChange={set('locationCountry')} error={errors.locationCountry} />
            <Field label="City" value={form.locationCity} onChange={set('locationCity')} error={errors.locationCity} />
          </div>
          <Field label="Description" error={errors.description}>{(fid) => <textarea id={fid} rows="4" value={form.description} onChange={set('description')} maxLength="3000" />}</Field>
          <Field label="Export notes" error={errors.exportNotes}>{(fid) => <textarea id={fid} rows="3" value={form.exportNotes} onChange={set('exportNotes')} maxLength="1000" />}</Field>
        </fieldset>

        {!editing && (
          <fieldset><legend>Publishing</legend>
            <SelectField label="Initial status" value={form.status} onChange={set('status')} options={[['draft', 'Draft (hidden)'], ['available', 'Available (public)']]} />
          </fieldset>
        )}

        <fieldset><legend>Images</legend>
          {editing && existing.length > 0 && (
            <ul className="img-grid">
              {existing.map((img) => (
                <li key={img.id}>
                  <img src={imageUrl(img.imageUrl)} alt="" />
                  <label className="radio"><input type="radio" name="main" checked={mainId === img.id} onChange={() => setMainId(img.id)} /> Main</label>
                  <button type="button" className="btn btn-small btn-danger-outline" onClick={() => { setRemoved((r) => [...r, img.id]); if (mainId === img.id) setMainId(null); }}>Remove</button>
                </li>
              ))}
            </ul>
          )}
          {previews.length > 0 && (
            <ul className="img-grid">
              {previews.map((src, i) => (
                <li key={src}><img src={src} alt="" /><span className="muted small">New</span>
                  <button type="button" className="btn btn-small" onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}>Discard</button></li>
              ))}
            </ul>
          )}
          <Field label="Add images" error={errors.images} hint={`jpg, png or webp, up to ${MAX_MB} MB each. The first image becomes the main photo.`}>
            {(fid) => <input id={fid} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={addFiles} />}
          </Field>
        </fieldset>

        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Create car'}</button>
          <Link className="btn" to="/admin/cars">Cancel</Link>
        </div>
      </form>

      {editing && car && (
        <section className="panel history">
          <h2>Status history</h2>
          <p>Current status: <StatusBadge status={car.status} />. Change it from the cars list.</p>
          <ul className="plain-list">
            {(history.data ?? []).map((h) => (
              <li key={h.id}><span>{h.oldStatus ?? 'new'} to {h.newStatus}{h.comment ? `: ${h.comment}` : ''}<small>by {h.changedBy ?? 'unknown'}</small></span><small>{dateTime(h.createdAt)}</small></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
