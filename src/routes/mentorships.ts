/**
 * Mentorship Routes
 */

import { Router } from 'express';
import { mentorshipController } from '@/controllers/mentorshipController';
import { authenticate, authorize } from '@/middleware/auth';
import { validate, schemas } from '@/middleware/validation';
import { asyncHandler } from '@/middleware/errorHandler';

const router = Router();

// Public routes
router.get('/mentors', validate(schemas.pagination), asyncHandler(mentorshipController.listMentors));
router.get('/mentors/:id', validate(schemas.idParam), asyncHandler(mentorshipController.getMentor));

// Protected routes
router.use(authenticate);

// Mentor profile
router.post('/profile', authorize('MENTOR'), validate(schemas.mentorProfileCreate), asyncHandler(mentorshipController.createMentorProfile));
router.put('/profile', authorize('MENTOR'), validate(schemas.mentorProfileUpdate), asyncHandler(mentorshipController.updateMentorProfile));

// Mentorship relationships
router.get('/', validate(schemas.pagination), asyncHandler(mentorshipController.list));
router.get('/:id', validate(schemas.idParam), asyncHandler(mentorshipController.getById));
router.post('/', validate(schemas.mentorshipCreate), asyncHandler(mentorshipController.create));
router.put('/:id', validate(schemas.idParam, schemas.mentorshipUpdate), asyncHandler(mentorshipController.update));
router.delete('/:id', validate(schemas.idParam), asyncHandler(mentorshipController.delete));

export default router;