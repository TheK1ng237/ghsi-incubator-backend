/**
 * Audit Log Routes
 */

import { Router } from 'express';
import { auditLogController } from '@/controllers/auditLogController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', validate(schemas.pagination), asyncHandler(auditLogController.list));
router.get('/stats', asyncHandler(auditLogController.stats));
router.get('/:id', validate(schemas.idParam), asyncHandler(auditLogController.getById));

export default router;

