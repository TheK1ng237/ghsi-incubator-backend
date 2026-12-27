/**
 * Main Routes Index
 * Combines all route modules
 */

import { Router } from 'express';
import authRoutes from './auth';
import userRoutes from './users';
import startupRoutes from './startups';
import sectorRoutes from './sectors';
import programRoutes from './programs';
import applicationRoutes from './applications';
import mentorshipRoutes from './mentorships';
import eventRoutes from './events';
import newsRoutes from './news';
import resourceRoutes from './resources';
import contactRoutes from './contacts';
import dashboardRoutes from './dashboard';
import uploadRoutes from './uploads';
import auditLogRoutes from './auditLogs';
import partnerRoutes from './partners';

const router = Router();

// API version prefix is handled in main app

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'GSHI Incubator API v1 is running',
    timestamp: new Date().toISOString(),
  });
});

// Route modules
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/startups', startupRoutes);
router.use('/sectors', sectorRoutes);
router.use('/programs', programRoutes);
router.use('/applications', applicationRoutes);
router.use('/mentorships', mentorshipRoutes);
router.use('/events', eventRoutes);
router.use('/news', newsRoutes);
router.use('/resources', resourceRoutes);
router.use('/contacts', contactRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/uploads', uploadRoutes);
router.use('/audit-logs', auditLogRoutes);
router.use('/partners', partnerRoutes);

export default router;