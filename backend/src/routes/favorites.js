import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { carIdParam, pageQuerySchema } from '../schemas.js';
import * as fav from '../services/favoriteService.js';
import { asyncHandler } from '../utils/ApiError.js';

const router = Router();
router.get('/', validate({ query: pageQuerySchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await fav.listFavorites(req.user.id, req.valid.query) });
}));
router.get('/ids', asyncHandler(async (req, res) => {
  res.json({ success: true, data: await fav.favoriteIds(req.user.id) });
}));
router.post('/:carId', validate({ params: carIdParam }), asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await fav.addFavorite(req.user.id, req.valid.params.carId) });
}));
router.delete('/:carId', validate({ params: carIdParam }), asyncHandler(async (req, res) => {
  await fav.removeFavorite(req.user.id, req.valid.params.carId);
  res.json({ success: true, message: 'Removed from favorites' });
}));
export default router;
