import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { PUBLIC_STATUSES, SORTS, STATUS_TRANSITIONS } from '../constants.js';
import { query, withTransaction } from '../db.js';
import { ApiError } from '../utils/ApiError.js';

export const CAR_COLS = `c.id, c.brand, c.model, c.generation, c.year, c.vin,
  c.price_usd::float AS "priceUsd", c.mileage_km AS "mileageKm", c.fuel_type AS "fuelType",
  c.transmission, c.body_type AS "bodyType", c.engine_volume::float AS "engineVolume",
  c.drive_type AS "driveType", c.color, c.location_country AS "locationCountry",
  c.location_city AS "locationCity", c.description, c.export_notes AS "exportNotes",
  c.status, c.created_at AS "createdAt", c.updated_at AS "updatedAt"`;
export const MAIN_IMAGE = `(SELECT image_url FROM car_images i WHERE i.car_id = c.id
  ORDER BY i.is_main DESC, i.sort_order, i.id LIMIT 1) AS "mainImage"`;

const FIELD_MAP = {
  brand: 'brand', model: 'model', generation: 'generation', year: 'year', vin: 'vin',
  priceUsd: 'price_usd', mileageKm: 'mileage_km', fuelType: 'fuel_type', transmission: 'transmission',
  bodyType: 'body_type', engineVolume: 'engine_volume', driveType: 'drive_type', color: 'color',
  locationCountry: 'location_country', locationCity: 'location_city', description: 'description',
  exportNotes: 'export_notes',
};

function buildWhere(q, admin) {
  const where = [];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)); };

  if (!admin) where.push(`c.status IN ('available','reserved')`);
  if (q.status) add('c.status = ?', q.status);
  if (q.search) {
    // every word must match at least one searchable column
    for (const token of q.search.split(/\s+/).filter(Boolean).slice(0, 5)) {
      params.push(`%${token.replace(/[\\%_]/g, '\\$&')}%`);
      const p = `$${params.length}`;
      where.push(`(c.brand ILIKE ${p} OR c.model ILIKE ${p} OR c.generation ILIKE ${p} OR c.vin ILIKE ${p} OR c.description ILIKE ${p})`);
    }
  }
  if (q.brand) add('LOWER(c.brand) = LOWER(?)', q.brand);
  if (q.model) add('LOWER(c.model) = LOWER(?)', q.model);
  if (q.yearMin != null) add('c.year >= ?', q.yearMin);
  if (q.yearMax != null) add('c.year <= ?', q.yearMax);
  if (q.priceMin != null) add('c.price_usd >= ?', q.priceMin);
  if (q.priceMax != null) add('c.price_usd <= ?', q.priceMax);
  if (q.mileageMin != null) add('c.mileage_km >= ?', q.mileageMin);
  if (q.mileageMax != null) add('c.mileage_km <= ?', q.mileageMax);
  if (q.fuelType) add('c.fuel_type = ?', q.fuelType);
  if (q.transmission) add('c.transmission = ?', q.transmission);
  if (q.bodyType) add('c.body_type = ?', q.bodyType);
  return { where: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

export async function listCars(q, { admin = false } = {}) {
  const { where, params } = buildWhere(q, admin);
  const { rows: [{ total }] } = await query(`SELECT COUNT(*)::int AS total FROM cars c ${where}`, params);
  const offset = (q.page - 1) * q.limit;
  const { rows } = await query(
    `SELECT ${CAR_COLS}, ${MAIN_IMAGE} FROM cars c ${where}
     ORDER BY ${SORTS[q.sort]} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, q.limit, offset],
  );
  return { items: rows, page: q.page, limit: q.limit, total, totalPages: Math.max(1, Math.ceil(total / q.limit)) };
}

export async function filterOptions() {
  const { rows } = await query(
    `SELECT brand, model, COUNT(*)::int AS count FROM cars
     WHERE status IN ('available','reserved') GROUP BY brand, model ORDER BY brand, model`,
  );
  const brands = {};
  for (const r of rows) {
    brands[r.brand] ??= { brand: r.brand, count: 0, models: [] };
    brands[r.brand].count += r.count;
    brands[r.brand].models.push(r.model);
  }
  return { brands: Object.values(brands) };
}

async function loadImages(carId, client = { query }) {
  const { rows } = await client.query(
    `SELECT id, image_url AS "imageUrl", is_main AS "isMain", sort_order AS "sortOrder"
     FROM car_images WHERE car_id = $1 ORDER BY is_main DESC, sort_order, id`, [carId]);
  return rows;
}

export async function getCar(id, { admin = false } = {}, client = { query }) {
  const { rows } = await client.query(`SELECT ${CAR_COLS} FROM cars c WHERE c.id = $1`, [id]);
  const car = rows[0];
  if (!car || (!admin && !PUBLIC_STATUSES.includes(car.status))) {
    throw new ApiError(404, 'This car is not available. It may have been sold or removed.');
  }
  car.images = await loadImages(id, client);
  return car;
}

export async function statusHistory(carId) {
  const { rows } = await query(
    `SELECT h.id, h.old_status AS "oldStatus", h.new_status AS "newStatus", h.comment,
            h.created_at AS "createdAt", u.name AS "changedBy"
     FROM car_status_history h LEFT JOIN users u ON u.id = h.changed_by_user_id
     WHERE h.car_id = $1 ORDER BY h.created_at DESC, h.id DESC`, [carId]);
  return rows;
}

const unlinkFiles = (urls) => Promise.all(urls.filter((u) => u?.startsWith('/uploads/'))
  .map((u) => fs.unlink(path.join(config.uploadDir, path.basename(u))).catch(() => {})));

async function addImages(client, carId, files = []) {
  if (!files.length) return;
  const { rows: [{ next, has_main }] } = await client.query(
    `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next,
            EXISTS (SELECT 1 FROM car_images WHERE car_id = $1 AND is_main) AS has_main
     FROM car_images WHERE car_id = $1`, [carId]);
  for (const [idx, file] of files.entries()) {
    await client.query(
      'INSERT INTO car_images (car_id, image_url, is_main, sort_order) VALUES ($1, $2, $3, $4)',
      [carId, `/uploads/${file.filename}`, !has_main && idx === 0, Number(next) + idx]);
  }
}

// Guarantees exactly one main image per car (when the car has images).
async function normalizeMain(client, carId) {
  const { rows } = await client.query(
    'SELECT id FROM car_images WHERE car_id = $1 ORDER BY is_main DESC, sort_order, id LIMIT 1', [carId]);
  if (!rows[0]) return;
  await client.query('UPDATE car_images SET is_main = FALSE WHERE car_id = $1 AND is_main AND id <> $2', [carId, rows[0].id]);
  await client.query('UPDATE car_images SET is_main = TRUE WHERE id = $1 AND NOT is_main', [rows[0].id]);
}

export async function createCar(data, files, userId) {
  const id = await withTransaction(async (client) => {
    const cols = [...Object.values(FIELD_MAP), 'status', 'created_by_user_id'];
    const vals = [...Object.keys(FIELD_MAP).map((k) => data[k] ?? null), data.status, userId];
    const { rows } = await client.query(
      `INSERT INTO cars (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`, vals);
    const carId = rows[0].id;
    await client.query(
      'INSERT INTO car_status_history (car_id, old_status, new_status, changed_by_user_id, comment) VALUES ($1, NULL, $2, $3, $4)',
      [carId, data.status, userId, 'Listing created']);
    await addImages(client, carId, files);
    await normalizeMain(client, carId);
    return carId;
  });
  return getCar(id, { admin: true });
}

export async function updateCar(id, data, files) {
  const removedUrls = [];
  await withTransaction(async (client) => {
    const exists = await client.query('SELECT 1 FROM cars WHERE id = $1 FOR UPDATE', [id]);
    if (!exists.rowCount) throw new ApiError(404, 'Car not found');
    const keys = Object.keys(FIELD_MAP);
    await client.query(
      `UPDATE cars SET ${keys.map((k, i) => `${FIELD_MAP[k]} = $${i + 1}`).join(', ')}, updated_at = NOW() WHERE id = $${keys.length + 1}`,
      [...keys.map((k) => data[k] ?? null), id]);
    if (data.removeImageIds.length) {
      const { rows } = await client.query(
        'DELETE FROM car_images WHERE car_id = $1 AND id = ANY($2::int[]) RETURNING image_url', [id, data.removeImageIds]);
      removedUrls.push(...rows.map((r) => r.image_url));
    }
    if (data.mainImageId) {
      const own = await client.query('SELECT 1 FROM car_images WHERE id = $1 AND car_id = $2', [data.mainImageId, id]);
      if (own.rowCount) {
        await client.query('UPDATE car_images SET is_main = FALSE WHERE car_id = $1', [id]);
        await client.query('UPDATE car_images SET is_main = TRUE WHERE id = $1', [data.mainImageId]);
      }
    }
    await addImages(client, id, files);
    await normalizeMain(client, id);
  });
  await unlinkFiles(removedUrls);
  return getCar(id, { admin: true });
}

export async function changeStatus(id, newStatus, comment, userId) {
  await withTransaction(async (client) => {
    const { rows } = await client.query('SELECT status FROM cars WHERE id = $1 FOR UPDATE', [id]);
    if (!rows[0]) throw new ApiError(404, 'Car not found');
    const old = rows[0].status;
    if (!STATUS_TRANSITIONS[old].includes(newStatus)) {
      const allowed = STATUS_TRANSITIONS[old].join(', ');
      throw new ApiError(409, `Cannot change status from ${old} to ${newStatus}. Allowed: ${allowed}.`,
        [{ field: 'status', message: `Allowed from ${old}: ${allowed}` }]);
    }
    await client.query('UPDATE cars SET status = $1, updated_at = NOW() WHERE id = $2', [newStatus, id]);
    await client.query(
      'INSERT INTO car_status_history (car_id, old_status, new_status, changed_by_user_id, comment) VALUES ($1, $2, $3, $4, $5)',
      [id, old, newStatus, userId, comment ?? null]);
  });
  return getCar(id, { admin: true });
}

export const archiveCar = (id, userId) => changeStatus(id, 'archived', 'Archived by admin', userId);
