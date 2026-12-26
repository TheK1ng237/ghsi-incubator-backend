/**
 * Authentication Routes
 */

import { Router } from 'express';
import { authController } from '@/controllers/authController';
import { authenticate } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public routes
router.post('/register', validate(schemas.register), asyncHandler(authController.register));
router.post('/login', validate(schemas.login), asyncHandler(authController.login));
router.post('/refresh', validate(schemas.refreshToken), asyncHandler(authController.refresh));
router.post('/forgot-password', validate(schemas.forgotPassword), asyncHandler(authController.forgotPassword));
router.post('/reset-password', validate(schemas.resetPassword), asyncHandler(authController.resetPassword));

// Protected routes
router.post('/logout', authenticate, asyncHandler(authController.logout));
router.post('/change-password', authenticate, validate(schemas.userPasswordUpdate), asyncHandler(authController.changePassword));
router.get('/me', authenticate, asyncHandler(authController.me));

export default router;