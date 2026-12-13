import fs from 'node:fs';
import multer from 'multer';
import { ZodError } from 'zod';
import { config } from '../config.js';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
}

const UNIQUE_FIELDS = {
  users_email_unique: ['email', 'This email is already registered'],
  cars_vin_key: ['vin', 'A car with this VIN already exists'],
  favorites_user_car_unique: ['carId', 'Car is already in favorites'],
};

export function errorHandler(err, req, res, next) {
  // Remove files that multer already wrote if the request failed afterwards.
  for (const f of req.files || []) fs.unlink(f.path, () => {});

  const send = (status, message, errors) =>
    res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });

  if (err instanceof ZodError) {
    return send(400, 'Validation failed', err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
  }
  if (err instanceof ApiError) return send(err.status, err.message, err.errors);
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? `Each image must be ${config.maxFileMb} MB or smaller`
      : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? 'You can upload up to 10 images' : err.message;
    return send(400, message, [{ field: 'images', message }]);
  }
  if (err.type === 'entity.parse.failed') return send(400, 'Request body is not valid JSON');
  if (err.code === '23505') {
    const [field, message] = UNIQUE_FIELDS[err.constraint] || ['', 'This record already exists'];
    return send(409, message, field ? [{ field, message }] : undefined);
  }
  if (err.code === '22P02' || err.code === '22003') return send(400, 'Invalid input value');

  console.error(err);
  return send(500, 'Something went wrong on our side. Please try again.');
}
