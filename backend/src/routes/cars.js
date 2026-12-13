import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { idParam, publicCarQuerySchema } from '../schemas.js';
import * as cars from '../services/carService.js';
import { asyncHandler } from '../utils/ApiError.js';

const router = Router();
router.get('/', validate({ query: publicCarQuerySchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await cars.listCars(req.valid.query) });
}));
router.get('/meta/filters', asyncHandler(async (req, res) => {
  res.json({ success: true, data: await cars.filterOptions() });
}));
router.get('/:id', validate({ params: idParam }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await cars.getCar(req.valid.params.id) });
}));
export default router;
