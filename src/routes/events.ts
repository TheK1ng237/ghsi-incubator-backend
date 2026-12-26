/**
 * Event Routes
 */

import { Router } from 'express';
import { eventController } from '@/controllers/eventController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public routes
router.get('/upcoming', asyncHandler(eventController.getUpcoming));
router.get('/slug/:slug', validate(schemas.slugParam), asyncHandler(eventController.getBySlug));

// Protected routes
router.use(authenticate);

router.get('/', validate(schemas.pagination), asyncHandler(eventController.list));
router.get('/:id', validate(schemas.idParam), asyncHandler(eventController.getById));
router.post('/', authorize('ADMIN', 'MANAGER'), validate(schemas.eventCreate), asyncHandler(eventController.create));
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(schemas.idParam, schemas.eventUpdate), asyncHandler(eventController.update));
router.delete('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(eventController.delete));

// Event registrations
router.post('/:id/register', validate(schemas.idParam), asyncHandler(eventController.register));
router.delete('/:id/register', validate(schemas.idParam), asyncHandler(eventController.cancelRegistration));
router.get('/:id/registrations', validate(schemas.idParam, schemas.pagination), asyncHandler(eventController.getRegistrations));

export default router;