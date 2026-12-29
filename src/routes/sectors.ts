/**
 * Sector Routes
 */

import { Router } from 'express';
import { sectorController } from '@/controllers/sectorController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public routes (no auth required)
router.get('/active', asyncHandler(sectorController.getActive));

// Protected routes
router.use(authenticate);

router.get('/', authorize('ADMIN'), validate(schemas.pagination), asyncHandler(sectorController.list));
router.get('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(sectorController.getById));

// Admin only
router.post('/', authorize('ADMIN'), validate(schemas.sectorCreate), asyncHandler(sectorController.create));
router.put('/:id', authorize('ADMIN'), validate(schemas.idParam, schemas.sectorUpdate), asyncHandler(sectorController.update));
router.delete('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(sectorController.delete));

export default router;