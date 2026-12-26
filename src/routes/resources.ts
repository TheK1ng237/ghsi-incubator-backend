/**
 * Resource Routes
 */

import { Router } from 'express';
import { resourceController } from '@/controllers/resourceController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public routes
router.get('/public', validate(schemas.pagination), asyncHandler(resourceController.getPublic));
router.get('/types/list', asyncHandler(resourceController.getTypes));

// Protected routes
router.use(authenticate);

router.get('/', validate(schemas.pagination), asyncHandler(resourceController.list));
router.get('/:id', validate(schemas.idParam), asyncHandler(resourceController.getById));
router.post('/:id/download', validate(schemas.idParam), asyncHandler(resourceController.download));
router.post('/', authorize('ADMIN', 'MANAGER'), validate(schemas.resourceCreate), asyncHandler(resourceController.create));
router.put('/:id', validate(schemas.idParam, schemas.resourceUpdate), asyncHandler(resourceController.update));
router.delete('/:id', validate(schemas.idParam), asyncHandler(resourceController.delete));

export default router;