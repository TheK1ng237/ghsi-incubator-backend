/**
 * Startup Routes
 */

import { Router } from 'express';
import { startupController } from '@/controllers/startupController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Public/General routes
router.get('/', validate(schemas.pagination), asyncHandler(startupController.list));
router.get('/stats/overview', asyncHandler(startupController.stats));
router.get('/slug/:slug', validate(schemas.slugParam), asyncHandler(startupController.getBySlug));
router.get('/:id', validate(schemas.idParam), asyncHandler(startupController.getById));

// Founder routes (own startup)
router.post('/', validate(schemas.startupCreate), asyncHandler(startupController.create));
router.put('/:id', validate(schemas.idParam, schemas.startupUpdate), asyncHandler(startupController.update));
router.post('/:id/submit', validate(schemas.idParam), asyncHandler(startupController.submit));

// Admin only
router.delete('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(startupController.delete));

export default router;