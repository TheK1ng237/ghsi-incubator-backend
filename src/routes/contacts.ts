/**
 * Contact Routes
 */

import { Router } from 'express';
import { contactController } from '@/controllers/contactController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public route
router.post('/', validate(schemas.contactCreate), asyncHandler(contactController.create));

// Protected routes (admin/manager)
router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER'));

router.get('/', validate(schemas.pagination), asyncHandler(contactController.list));
router.get('/stats/overview', asyncHandler(contactController.stats));
router.get('/:id', validate(schemas.idParam), asyncHandler(contactController.getById));
router.put('/:id', validate(schemas.idParam, schemas.contactUpdate), asyncHandler(contactController.update));
router.delete('/:id', validate(schemas.idParam), asyncHandler(contactController.delete));

export default router;