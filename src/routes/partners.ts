/**
 * Partner Routes
 */

import { Router } from 'express';
import { partnerController } from '@/controllers/partnerController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

router.get('/active', asyncHandler(partnerController.getActive));

router.use(authenticate);

router.get('/', authorize('ADMIN'), validate(schemas.pagination), asyncHandler(partnerController.list));
router.get('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(partnerController.getById));
router.post('/', authorize('ADMIN'), validate(schemas.partnerCreate), asyncHandler(partnerController.create));
router.put('/:id', authorize('ADMIN'), validate(schemas.idParam, schemas.partnerUpdate), asyncHandler(partnerController.update));
router.delete('/:id', authorize('ADMIN'), validate(schemas.idParam), asyncHandler(partnerController.delete));

export default router;
