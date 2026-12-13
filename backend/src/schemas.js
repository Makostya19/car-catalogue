import { z } from 'zod';
import { BODY_TYPES, CAR_STATUSES, DRIVE_TYPES, FUEL_TYPES, PUBLIC_STATUSES, ROLES, TRANSMISSIONS } from './constants.js';

// HTML forms and URLs send '' for empty values; treat as missing.
const blank = (v) => (v === '' || v === null ? undefined : v);
const toNum = (v) => (v === '' || v == null ? undefined : Number(v));

const reqStr = (label, max) =>
  z.string({ required_error: `${label} is required`, invalid_type_error: `${label} is required` })
    .trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);
const optStr = (max, label = 'Value') =>
  z.preprocess(blank, z.string().trim().max(max, `${label} must be at most ${max} characters`).optional());
const numField = (label, refine = (s) => s, optional = false) => {
  const s = refine(z.number({ required_error: `${label} is required`, invalid_type_error: `${label} must be a number` }));
  return z.preprocess(toNum, optional ? s.optional() : s);
};
const enumField = (label, values, { optional = false, fallback } = {}) => {
  const s = z.enum(values, { errorMap: () => ({ message: `${label} must be one of: ${values.join(', ')}` }) });
  if (fallback !== undefined) return z.preprocess(blank, s.default(fallback));
  return z.preprocess(blank, optional ? s.optional() : s);
};

export const idParam = z.object({ id: z.coerce.number().int().positive('Invalid id') });
export const carIdParam = z.object({ carId: z.coerce.number().int().positive('Invalid id') });

export const registerSchema = z.object({
  name: reqStr('Name', 80).pipe(z.string().min(2, 'Name must be at least 2 characters')),
  email: reqStr('Email', 255).pipe(z.string().email('Enter a valid email address')).transform((s) => s.toLowerCase()),
  password: z.string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters').max(100, 'Password is too long'),
});
export const loginSchema = z.object({
  email: reqStr('Email', 255).transform((s) => s.toLowerCase()),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

const maxYear = () => new Date().getFullYear() + 1;
const carBody = {
  brand: reqStr('Brand', 60),
  model: reqStr('Model', 60),
  generation: optStr(60, 'Generation'),
  year: numField('Year', (s) => s.int('Year must be a whole number').min(1980, 'Year must be 1980 or later').max(maxYear(), `Year must be ${maxYear()} or earlier`)),
  vin: z.preprocess(blank, z.string().trim().regex(/^[A-Za-z0-9]{11,17}$/, 'VIN must be 11-17 letters and digits').transform((s) => s.toUpperCase()).optional()),
  priceUsd: numField('Price', (s) => s.gt(0, 'Price must be greater than 0').max(10_000_000, 'Price is too large')),
  mileageKm: numField('Mileage', (s) => s.int('Mileage must be a whole number').min(0, 'Mileage must be 0 or greater').max(2_000_000, 'Mileage is too large')),
  fuelType: enumField('Fuel type', FUEL_TYPES),
  transmission: enumField('Transmission', TRANSMISSIONS),
  bodyType: enumField('Body type', BODY_TYPES, { optional: true }),
  engineVolume: numField('Engine volume', (s) => s.gt(0, 'Engine volume must be greater than 0').max(12, 'Engine volume is too large'), true),
  driveType: enumField('Drive type', DRIVE_TYPES, { optional: true }),
  color: optStr(30, 'Color'),
  locationCountry: z.preprocess(blank, z.string().trim().max(60).default('South Korea')),
  locationCity: optStr(60, 'City'),
  description: optStr(3000, 'Description'),
  exportNotes: optStr(1000, 'Export notes'),
};
const idList = z.preprocess(
  (v) => (v == null || v === '' ? [] : (Array.isArray(v) ? v : String(v).split(',')).map(Number)),
  z.array(z.number().int().positive()).max(20),
);
export const createCarSchema = z.object({
  ...carBody,
  status: enumField('Status', ['draft', 'available'], { fallback: 'draft' }),
});
export const updateCarSchema = z.object({
  ...carBody,
  removeImageIds: idList,
  mainImageId: numField('Main image', (s) => s.int().positive(), true),
});
export const statusSchema = z.object({
  status: enumField('Status', CAR_STATUSES),
  comment: optStr(300, 'Comment'),
});

const queryBase = {
  page: z.preprocess(blank, z.coerce.number().int('Page must be a whole number').min(1, 'Page must be at least 1').default(1)),
  limit: z.preprocess(blank, z.coerce.number().int().min(1, 'Limit must be at least 1').max(50, 'Limit must be at most 50').default(12)),
};
const rangeCheck = (q, ctx) => {
  for (const [a, b, label] of [['yearMin', 'yearMax', 'Year'], ['priceMin', 'priceMax', 'Price'], ['mileageMin', 'mileageMax', 'Mileage']]) {
    if (q[a] != null && q[b] != null && q[a] > q[b]) ctx.addIssue({ code: 'custom', path: [a], message: `${label} min must not exceed max` });
  }
};
const carQueryObject = z.object({
  ...queryBase,
  search: optStr(100, 'Search'),
  brand: optStr(60), model: optStr(60),
  yearMin: numField('Year min', (s) => s.int().min(1980), true),
  yearMax: numField('Year max', (s) => s.int().min(1980), true),
  priceMin: numField('Price min', (s) => s.min(0), true),
  priceMax: numField('Price max', (s) => s.min(0), true),
  mileageMin: numField('Mileage min', (s) => s.min(0), true),
  mileageMax: numField('Mileage max', (s) => s.min(0), true),
  fuelType: enumField('Fuel type', FUEL_TYPES, { optional: true }),
  transmission: enumField('Transmission', TRANSMISSIONS, { optional: true }),
  bodyType: enumField('Body type', BODY_TYPES, { optional: true }),
  status: enumField('Status', CAR_STATUSES, { optional: true }),
  sort: enumField('Sort', ['newest', 'price_asc', 'price_desc', 'year_desc', 'mileage_asc', 'status'], { fallback: 'newest' }),
});
export const adminCarQuerySchema = carQueryObject.superRefine(rangeCheck);
export const publicCarQuerySchema = carQueryObject.superRefine((q, ctx) => {
  rangeCheck(q, ctx);
  if (q.status && !PUBLIC_STATUSES.includes(q.status)) {
    ctx.addIssue({ code: 'custom', path: ['status'], message: 'Status must be one of: available, reserved' });
  }
});
export const pageQuerySchema = z.object(queryBase);
export const userQuerySchema = z.object({
  ...queryBase,
  search: optStr(100, 'Search'),
  role: enumField('Role', ROLES, { optional: true }),
});
export const roleSchema = z.object({ role: enumField('Role', ROLES) });
export const activeSchema = z.object({ isActive: z.boolean({ required_error: 'isActive is required', invalid_type_error: 'isActive must be true or false' }) });
