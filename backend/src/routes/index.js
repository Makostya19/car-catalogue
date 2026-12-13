import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, authorize } from '../middleware/auth.js';
import * as dashboard from '../services/dashboardService.js';
import { asyncHandler } from '../utils/ApiError.js';
import adminCars from './adminCars.js';
import adminUsers from './adminUsers.js';
import auth from './auth.js';
import cars from './cars.js';
import favorites from './favorites.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many attempts. Try again in a few minutes.' },
});

const admin = Router();
admin.use('/cars', adminCars);
admin.use('/users', adminUsers);
admin.get('/dashboard', asyncHandler(async (req, res) => {
  res.json({ success: true, data: await dashboard.adminDashboard() });
}));

const router = Router();
router.use('/auth', authLimiter, auth);
router.use('/cars', cars);
router.use('/favorites', authenticate, favorites);
router.get('/dashboard/me', authenticate, asyncHandler(async (req, res) => {
  res.json({ success: true, data: await dashboard.userDashboard(req.user.id) });
}));
router.use('/admin', authenticate, authorize('admin'), admin);
export default router;
