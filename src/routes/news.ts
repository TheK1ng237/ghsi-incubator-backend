/**
 * News Routes
 */

import { Router } from 'express';
import { newsController } from '@/controllers/newsController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public routes
router.get('/published', validate(schemas.pagination), asyncHandler(newsController.getPublished));
router.get('/slug/:slug', validate(schemas.slugParam), asyncHandler(newsController.getBySlug));
router.get('/types/list', asyncHandler(newsController.getTypes));

// Protected routes
router.use(authenticate);

router.get('/', validate(schemas.pagination), asyncHandler(newsController.list));
router.get('/:id', validate(schemas.idParam), asyncHandler(newsController.getById));
router.post('/', authorize('ADMIN', 'MANAGER'), validate(schemas.newsCreate), asyncHandler(newsController.create));
router.put('/:id', validate(schemas.idParam, schemas.newsUpdate), asyncHandler(newsController.update));
router.delete('/:id', validate(schemas.idParam), asyncHandler(newsController.delete));

export default router;