import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Authentication required');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }
  const { rows } = await query('SELECT id, name, email, role, is_active FROM users WHERE id = $1', [payload.id]);
  const user = rows[0];
  if (!user) throw new ApiError(401, 'Account no longer exists');
  if (!user.is_active) throw new ApiError(403, 'This account is blocked');
  req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  next();
});

export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new ApiError(403, 'You do not have access to this resource'));
