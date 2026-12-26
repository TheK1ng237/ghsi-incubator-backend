/**
 * Application Routes
 */

import { Router } from 'express';
import { applicationController } from '@/controllers/applicationController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', validate(schemas.pagination), asyncHandler(applicationController.list));
router.get('/my', validate(schemas.pagination), asyncHandler(applicationController.myApplications));
router.get('/stats/overview', asyncHandler(applicationController.stats));
router.get('/:id', validate(schemas.idParam), asyncHandler(applicationController.getById));
router.post('/', validate(schemas.applicationCreate), asyncHandler(applicationController.create));
router.put('/:id', validate(schemas.idParam, schemas.applicationUpdate), asyncHandler(applicationController.update));
router.post('/:id/submit', validate(schemas.idParam), asyncHandler(applicationController.submit));
router.delete('/:id', validate(schemas.idParam), asyncHandler(applicationController.delete));

export default router;