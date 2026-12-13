import { query } from '../db.js';
import { ApiError } from '../utils/ApiError.js';

const COLS = `u.id, u.name, u.email, u.role, u.is_active AS "isActive", u.created_at AS "createdAt",
  (SELECT COUNT(*)::int FROM favorites f WHERE f.user_id = u.id) AS "favoritesCount"`;

export async function listUsers({ page, limit, search, role }) {
  const where = [];
  const params = [];
  if (search) { params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`); where.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`); }
  if (role) { params.push(role); where.push(`u.role = $${params.length}`); }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const { rows: [{ total }] } = await query(`SELECT COUNT(*)::int AS total FROM users u ${w}`, params);
  const { rows } = await query(
    `SELECT ${COLS} FROM users u ${w} ORDER BY u.created_at DESC, u.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]);
  return { items: rows, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

async function update(id, column, value) {
  const { rows } = await query(
    `UPDATE users u SET ${column} = $1, updated_at = NOW() WHERE u.id = $2 RETURNING ${COLS}`, [value, id]);
  if (!rows[0]) throw new ApiError(404, 'User not found');
  return rows[0];
}

export function updateRole(actorId, id, role) {
  if (actorId === id && role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own admin role', [{ field: 'role', message: 'You cannot remove your own admin role' }]);
  }
  return update(id, 'role', role);
}

export function updateActive(actorId, id, isActive) {
  if (actorId === id && !isActive) throw new ApiError(400, 'You cannot block your own account');
  return update(id, 'is_active', isActive);
}
