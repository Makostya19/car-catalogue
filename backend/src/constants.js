export const ROLES = ['user', 'admin'];
export const CAR_STATUSES = ['draft', 'available', 'reserved', 'sold', 'archived'];
export const PUBLIC_STATUSES = ['available', 'reserved'];
export const FUEL_TYPES = ['petrol', 'diesel', 'hybrid', 'electric', 'lpg'];
export const TRANSMISSIONS = ['automatic', 'manual'];
export const BODY_TYPES = ['sedan', 'suv', 'hatchback', 'wagon', 'coupe', 'minivan', 'van', 'pickup'];
export const DRIVE_TYPES = ['fwd', 'rwd', 'awd', '4wd'];

export const STATUS_TRANSITIONS = {
  draft: ['available', 'archived'],
  available: ['reserved', 'sold', 'archived'],
  reserved: ['available', 'sold', 'archived'],
  sold: ['archived'],
  archived: ['draft'],
};

export const SORTS = {
  newest: 'c.created_at DESC, c.id DESC',
  price_asc: 'c.price_usd ASC, c.id ASC',
  price_desc: 'c.price_usd DESC, c.id ASC',
  year_desc: 'c.year DESC, c.id ASC',
  mileage_asc: 'c.mileage_km ASC, c.id ASC',
  status: "array_position(ARRAY['available','reserved','sold','draft','archived'], c.status::text), c.created_at DESC",
};
