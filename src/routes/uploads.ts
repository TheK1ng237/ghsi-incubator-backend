/**
 * Upload Routes
 */

import { Router } from 'express';
import { uploadController, uploadMiddleware } from '@/controllers/uploadController';
import { authenticate } from '@/middleware/auth';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

router.use(authenticate);
router.post('/', uploadMiddleware.single('file'), asyncHandler(uploadController.uploadSingle));

export default router;

