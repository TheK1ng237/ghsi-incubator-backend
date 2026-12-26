/**
 * Program Routes
 */

import { Router } from 'express';
import { programController } from '@/controllers/programController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public routes
router.get('/open', asyncHandler(programController.getOpen));

// Protected routes
router.use(authenticate);

router.get('/', validate(schemas.pagination), asyncHandler(programController.list));
router.get('/:id', validate(schemas.idParam), asyncHandler(programController.getById));

// Admin/Manager routes
router.post('/', authorize('ADMIN', 'MANAGER'), validate(schemas.programCreate), asyncHandler(programController.create));
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(schemas.idParam, schemas.programUpdate), asyncHandler(programController.update));
router.delete('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(programController.delete));
router.post('/:id/open', authorize('ADMIN', 'MANAGER'), validate(schemas.idParam), asyncHandler(programController.openApplications));
router.post('/:id/close', authorize('ADMIN', 'MANAGER'), validate(schemas.idParam), asyncHandler(programController.closeApplications));

export default router;