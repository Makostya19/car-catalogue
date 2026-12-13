import { Router } from 'express';
import { uploadImages } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { adminCarQuerySchema, createCarSchema, idParam, statusSchema, updateCarSchema } from '../schemas.js';
import * as cars from '../services/carService.js';
import { asyncHandler } from '../utils/ApiError.js';

const router = Router();
router.get('/', validate({ query: adminCarQuerySchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await cars.listCars(req.valid.query, { admin: true }) });
}));
router.get('/:id', validate({ params: idParam }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await cars.getCar(req.valid.params.id, { admin: true }) });
}));
router.get('/:id/history', validate({ params: idParam }), asyncHandler(async (req, res) => {
  await cars.getCar(req.valid.params.id, { admin: true });
  res.json({ success: true, data: await cars.statusHistory(req.valid.params.id) });
}));
router.post('/', uploadImages, validate({ body: createCarSchema }), asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await cars.createCar(req.valid.body, req.files, req.user.id) });
}));
router.put('/:id', uploadImages, validate({ params: idParam, body: updateCarSchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await cars.updateCar(req.valid.params.id, req.valid.body, req.files) });
}));
router.patch('/:id/status', validate({ params: idParam, body: statusSchema }), asyncHandler(async (req, res) => {
  const { status, comment } = req.valid.body;
  res.json({ success: true, data: await cars.changeStatus(req.valid.params.id, status, comment, req.user.id) });
}));
router.delete('/:id', validate({ params: idParam }), asyncHandler(async (req, res) => {
  await cars.archiveCar(req.valid.params.id, req.user.id);
  res.json({ success: true, message: 'Car archived' });
}));
export default router;
