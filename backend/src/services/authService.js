import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';
import { ApiError } from '../utils/ApiError.js';

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, isActive: u.is_active, createdAt: u.created_at });
const signToken = (u) => jwt.sign({ id: u.id, role: u.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

export async function register({ name, email, password }) {
  const exists = await query('SELECT 1 FROM users WHERE LOWER(email) = $1', [email]);
  if (exists.rowCount) throw new ApiError(409, 'This email is already registered', [{ field: 'email', message: 'This email is already registered' }]);
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user') RETURNING *`,
    [name, email, hash],
  );
  return { ...publicUser(rows[0]), token: signToken(rows[0]) };
}

export async function login({ email, password }) {
  const { rows } = await query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
  const user = rows[0];
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');
  if (!user.is_active) throw new ApiError(403, 'This account is blocked');
  return { ...publicUser(user), token: signToken(user) };
}

export async function me(userId) {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [userId]);
  return publicUser(rows[0]);
}
