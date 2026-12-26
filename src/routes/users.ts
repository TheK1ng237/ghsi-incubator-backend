/**
 * User Routes
 */

import { Router } from 'express';
import { userController } from '@/controllers/userController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Admin/Manager only routes
router.get('/', authorize('ADMIN', 'MANAGER'), validate(schemas.pagination), asyncHandler(userController.list));
router.get('/stats/overview', authorize('ADMIN', 'MANAGER'), asyncHandler(userController.stats));
router.get('/:id', authorize('ADMIN', 'MANAGER'), validate(schemas.idParam), asyncHandler(userController.getById));
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(schemas.idParam, schemas.userUpdate), asyncHandler(userController.update));
router.delete('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(userController.delete));

export default router;