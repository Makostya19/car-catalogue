import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { config } from '../config.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ALLOWED[file.mimetype]}`),
  }),
  limits: { fileSize: config.maxFileMb * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED[file.mimetype] || !['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      return cb(new ApiError(400, 'Only jpg, jpeg, png and webp images are allowed', [
        { field: 'images', message: 'Only jpg, jpeg, png and webp images are allowed' },
      ]));
    }
    cb(null, true);
  },
});

export const uploadImages = upload.array('images', 10);
