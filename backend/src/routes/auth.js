import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../schemas.js';
import * as auth from '../services/authService.js';
import { asyncHandler } from '../utils/ApiError.js';

const router = Router();
router.post('/register', validate({ body: registerSchema }), asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await auth.register(req.valid.body) });
}));
router.post('/login', validate({ body: loginSchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await auth.login(req.valid.body) });
}));
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  res.json({ success: true, data: await auth.me(req.user.id) });
}));
export default router;
