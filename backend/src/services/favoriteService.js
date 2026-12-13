import { query } from '../db.js';
import { ApiError } from '../utils/ApiError.js';
import { CAR_COLS, MAIN_IMAGE } from './carService.js';

export async function listFavorites(userId, { page, limit }) {
  const { rows: [{ total }] } = await query('SELECT COUNT(*)::int AS total FROM favorites WHERE user_id = $1', [userId]);
  const { rows } = await query(
    `SELECT ${CAR_COLS}, ${MAIN_IMAGE}, f.created_at AS "favoritedAt",
            (c.status NOT IN ('available','reserved')) AS unavailable
     FROM favorites f JOIN cars c ON c.id = f.car_id
     WHERE f.user_id = $1 ORDER BY f.created_at DESC, f.id DESC LIMIT $2 OFFSET $3`,
    [userId, limit, (page - 1) * limit]);
  return { items: rows, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function favoriteIds(userId) {
  const { rows } = await query('SELECT car_id FROM favorites WHERE user_id = $1', [userId]);
  return rows.map((r) => r.car_id);
}

export async function addFavorite(userId, carId) {
  const car = await query(`SELECT 1 FROM cars WHERE id = $1 AND status IN ('available','reserved')`, [carId]);
  if (!car.rowCount) throw new ApiError(404, 'This car is not available, so it cannot be saved.');
  const { rows } = await query(
    'INSERT INTO favorites (user_id, car_id) VALUES ($1, $2) RETURNING id, car_id AS "carId", created_at AS "createdAt"',
    [userId, carId]); // duplicate -> unique violation -> 409 in error handler
  return rows[0];
}

export async function removeFavorite(userId, carId) {
  const res = await query('DELETE FROM favorites WHERE user_id = $1 AND car_id = $2', [userId, carId]);
  if (!res.rowCount) throw new ApiError(404, 'This car is not in your favorites');
}
