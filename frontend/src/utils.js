export const FUEL_TYPES = ['petrol', 'diesel', 'hybrid', 'electric', 'lpg'];
export const TRANSMISSIONS = ['automatic', 'manual'];
export const BODY_TYPES = ['sedan', 'suv', 'hatchback', 'wagon', 'coupe', 'minivan', 'van', 'pickup'];
export const DRIVE_TYPES = ['fwd', 'rwd', 'awd', '4wd'];
export const STATUSES = ['draft', 'available', 'reserved', 'sold', 'archived'];
export const TRANSITIONS = {
  draft: ['available', 'archived'],
  available: ['reserved', 'sold', 'archived'],
  reserved: ['available', 'sold', 'archived'],
  sold: ['archived'],
  archived: ['draft'],
};
export const SORT_OPTIONS = [
  ['newest', 'Newest first'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['year_desc', 'Year: newest'],
  ['mileage_asc', 'Mileage: lowest'],
  ['status', 'Status'],
];

export const label = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
export const money = (n) => (n == null ? '-' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n));
export const km = (n) => `${new Intl.NumberFormat('en-US').format(n)} km`;
export const dateTime = (d) => new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
export const fuelLabel = (f) => (f === 'lpg' ? 'LPG' : label(f));
export const driveLabel = (d) => (d ? d.toUpperCase() : '');
