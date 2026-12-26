/**
 * Dashboard Routes
 */

import { Router } from 'express';
import { dashboardController } from '@/controllers/dashboardController';
import { authenticate, authorize } from '@/middleware/auth';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/overview', asyncHandler(dashboardController.overview));
router.get('/startups/metrics', asyncHandler(dashboardController.startupMetrics));
router.get('/programs/stats', authorize('ADMIN', 'MANAGER'), asyncHandler(dashboardController.programStats));
router.get('/events/stats', authorize('ADMIN', 'MANAGER'), asyncHandler(dashboardController.eventStats));

export default router;