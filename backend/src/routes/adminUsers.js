import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { activeSchema, idParam, roleSchema, userQuerySchema } from '../schemas.js';
import * as users from '../services/userService.js';
import { asyncHandler } from '../utils/ApiError.js';

const router = Router();
router.get('/', validate({ query: userQuerySchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await users.listUsers(req.valid.query) });
}));
router.patch('/:id/role', validate({ params: idParam, body: roleSchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await users.updateRole(req.user.id, req.valid.params.id, req.valid.body.role) });
}));
router.patch('/:id/status', validate({ params: idParam, body: activeSchema }), asyncHandler(async (req, res) => {
  res.json({ success: true, data: await users.updateActive(req.user.id, req.valid.params.id, req.valid.body.isActive) });
}));
export default router;
