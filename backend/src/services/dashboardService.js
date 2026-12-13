import { query } from '../db.js';
import { CAR_COLS, MAIN_IMAGE } from './carService.js';

export async function userDashboard(userId) {
  const { rows: [stats] } = await query(
    `SELECT COUNT(*)::int AS "favoritesCount",
            COUNT(*) FILTER (WHERE c.status IN ('available','reserved'))::int AS "availableCount",
            ROUND(AVG(c.price_usd) FILTER (WHERE c.status IN ('available','reserved')))::float AS "averagePriceUsd"
     FROM favorites f JOIN cars c ON c.id = f.car_id WHERE f.user_id = $1`, [userId]);
  const { rows: latest } = await query(
    `SELECT ${CAR_COLS}, ${MAIN_IMAGE}, (c.status NOT IN ('available','reserved')) AS unavailable
     FROM favorites f JOIN cars c ON c.id = f.car_id
     WHERE f.user_id = $1 ORDER BY f.created_at DESC, f.id DESC LIMIT 6`, [userId]);
  return { ...stats, latestFavorites: latest };
}

export async function adminDashboard() {
  const { rows: byStatus } = await query('SELECT status, COUNT(*)::int AS count FROM cars GROUP BY status');
  const statusCounts = { draft: 0, available: 0, reserved: 0, sold: 0, archived: 0 };
  for (const r of byStatus) statusCounts[r.status] = r.count;
  const { rows: [users] } = await query(
    `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE is_active)::int AS active,
            COUNT(*) FILTER (WHERE role = 'admin')::int AS admins FROM users`);
  const { rows: [{ total: favoritesTotal }] } = await query('SELECT COUNT(*)::int AS total FROM favorites');
  const { rows: topFavorited } = await query(
    `SELECT c.id, c.brand, c.model, c.year, c.status, COUNT(f.id)::int AS "favoritesCount"
     FROM cars c JOIN favorites f ON f.car_id = c.id GROUP BY c.id ORDER BY COUNT(f.id) DESC, c.id LIMIT 5`);
  const { rows: recentStatusChanges } = await query(
    `SELECT h.id, h.car_id AS "carId", c.brand, c.model, h.old_status AS "oldStatus", h.new_status AS "newStatus",
            h.created_at AS "createdAt", u.name AS "changedBy"
     FROM car_status_history h JOIN cars c ON c.id = h.car_id LEFT JOIN users u ON u.id = h.changed_by_user_id
     ORDER BY h.created_at DESC, h.id DESC LIMIT 6`);
  return {
    cars: { total: Object.values(statusCounts).reduce((a, b) => a + b, 0), byStatus: statusCounts },
    users,
    favorites: { total: favoritesTotal },
    topFavorited,
    recentStatusChanges,
  };
}
