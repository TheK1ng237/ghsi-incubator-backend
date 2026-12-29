/**
 * Validation Middleware
 * Request validation using Zod schemas
 */

import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { ApiError } from '@/middleware/errorHandler';

export const validate = (...schemas: [AnyZodObject, ...AnyZodObject[]]) => {
  const schema = schemas.slice(1).reduce(
    (combined, nextSchema) => combined.merge(nextSchema),
    schemas[0],
  );

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map(e => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return next(ApiError.badRequest('Erreur de validation', errors));
      }
      next(error);
    }
  };
};

// Common validation schemas
import { z } from 'zod';

export const schemas = {
  // Pagination
  pagination: z.object({
    query: z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(10),
      sortBy: z.string().optional(),
      sortOrder: z.enum(['asc', 'desc']).default('desc'),
    }),
  }),

  // ID parameter
  idParam: z.object({
    params: z.object({
      id: z.string().cuid(),
    }),
  }),

  // Slug parameter
  slugParam: z.object({
    params: z.object({
      slug: z.string().min(1),
    }),
  }),

  // User
  userCreate: z.object({
    body: z.object({
      email: z.string().email('Email invalide'),
      password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
      firstName: z.string().min(1, 'Prénom requis'),
      lastName: z.string().min(1, 'Nom requis'),
      phone: z.string().optional(),
      role: z.enum(['ADMIN', 'MANAGER', 'MENTOR', 'STARTUP_FOUNDER', 'INVESTOR', 'PARTNER']).optional(),
    }),
  }),

  userUpdate: z.object({
    body: z.object({
      firstName: z.string().min(1).optional(),
      lastName: z.string().min(1).optional(),
      phone: z.string().optional(),
      avatar: z.string().url().optional().or(z.literal('')),
      role: z.enum(['ADMIN', 'MANAGER', 'MENTOR', 'STARTUP_FOUNDER', 'INVESTOR', 'PARTNER']).optional(),
      status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED']).optional(),
    }),
  }),

  userPasswordUpdate: z.object({
    body: z.object({
      currentPassword: z.string().min(1, 'Mot de passe actuel requis'),
      newPassword: z.string().min(8, 'Le nouveau mot de passe doit contenir au moins 8 caractères'),
      confirmPassword: z.string().min(1, 'Confirmation requise'),
    }).refine(data => data.newPassword === data.confirmPassword, {
      message: 'Les mots de passe ne correspondent pas',
      path: ['confirmPassword'],
    }),
  }),

  // Auth
  login: z.object({
    body: z.object({
      email: z.string().email('Email invalide'),
      password: z.string().min(1, 'Mot de passe requis'),
      rememberMe: z.boolean().optional(),
    }),
  }),

  register: z.object({
    body: z.object({
      email: z.string().email('Email invalide'),
      password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
      firstName: z.string().min(1, 'Prénom requis'),
      lastName: z.string().min(1, 'Nom requis'),
      phone: z.string().optional(),
      role: z.enum(['STARTUP_FOUNDER', 'MENTOR', 'INVESTOR', 'PARTNER']).optional(),
    }),
  }),

  refreshToken: z.object({
    body: z.object({
      refreshToken: z.string().min(1, 'Refresh token requis'),
    }),
  }),

  forgotPassword: z.object({
    body: z.object({
      email: z.string().email('Email invalide'),
    }),
  }),

  resetPassword: z.object({
    body: z.object({
      token: z.string().min(1, 'Token requis'),
      password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
      confirmPassword: z.string().min(1, 'Confirmation requise'),
    }).refine(data => data.password === data.confirmPassword, {
      message: 'Les mots de passe ne correspondent pas',
      path: ['confirmPassword'],
    }),
  }),

  // Startup
  startupCreate: z.object({
    body: z.object({
      name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères').max(100),
      tagline: z.string().max(160).optional(),
      description: z.string().min(50, 'La description doit contenir au moins 50 caractères'),
      problem: z.string().min(50, 'La description du problème doit contenir au moins 50 caractères'),
      solution: z.string().min(50, 'La description de la solution doit contenir au moins 50 caractères'),
      targetMarket: z.string().min(50, 'Le marché cible doit contenir au moins 50 caractères'),
      businessModel: z.string().min(50, 'Le modèle économique doit contenir au moins 50 caractères'),
      traction: z.string().optional(),
      stage: z.enum(['IDEATION', 'VALIDATION', 'MVP', 'GROWTH', 'SCALE']).optional(),
      foundedAt: z.string().date().optional(),
      website: z.string().url().optional().or(z.literal('')),
      linkedinUrl: z.string().url().optional().or(z.literal('')),
      twitterUrl: z.string().url().optional().or(z.literal('')),
      facebookUrl: z.string().url().optional().or(z.literal('')),
      location: z.string().optional(),
      employeeCount: z.coerce.number().int().positive().optional(),
      revenue: z.coerce.number().nonnegative().optional(),
      fundingRaised: z.coerce.number().nonnegative().optional(),
      lookingForFunding: z.boolean().optional(),
      fundingAmount: z.coerce.number().nonnegative().optional(),
      equityOffered: z.coerce.number().min(0).max(100).optional(),
      sectorId: z.string().cuid('Secteur invalide'),
    }),
  }),

  startupUpdate: z.object({
    body: z.object({
      name: z.string().min(2).max(100).optional(),
      tagline: z.string().max(160).optional(),
      description: z.string().min(50).optional(),
      problem: z.string().min(50).optional(),
      solution: z.string().min(50).optional(),
      targetMarket: z.string().min(50).optional(),
      businessModel: z.string().min(50).optional(),
      traction: z.string().optional(),
      stage: z.enum(['IDEATION', 'VALIDATION', 'MVP', 'GROWTH', 'SCALE']).optional(),
      status: z.enum(['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'GRADUATED', 'ACTIVE', 'INACTIVE']).optional(),
      foundedAt: z.string().date().optional(),
      website: z.string().url().optional().or(z.literal('')),
      linkedinUrl: z.string().url().optional().or(z.literal('')),
      twitterUrl: z.string().url().optional().or(z.literal('')),
      facebookUrl: z.string().url().optional().or(z.literal('')),
      logo: z.string().url().optional().or(z.literal('')),
      coverImage: z.string().url().optional().or(z.literal('')),
      location: z.string().optional(),
      employeeCount: z.coerce.number().int().positive().optional(),
      revenue: z.coerce.number().nonnegative().optional(),
      fundingRaised: z.coerce.number().nonnegative().optional(),
      lookingForFunding: z.boolean().optional(),
      fundingAmount: z.coerce.number().nonnegative().optional(),
      equityOffered: z.coerce.number().min(0).max(100).optional(),
      sectorId: z.string().cuid().optional(),
    }),
  }),

  // Sector
  sectorCreate: z.object({
    body: z.object({
      name: z.string().min(2).max(100),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Le slug doit contenir seulement des lettres minuscules, chiffres et tirets'),
      description: z.string().min(10),
      icon: z.string().optional(),
      color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().nonnegative().optional(),
    }),
  }),

  sectorUpdate: z.object({
    body: z.object({
      name: z.string().min(2).max(100).optional(),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
      description: z.string().min(10).optional(),
      icon: z.string().optional(),
      color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().nonnegative().optional(),
    }),
  }),

  // Partner
  partnerCreate: z.object({
    body: z.object({
      name: z.string().min(2).max(100),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Le slug doit contenir seulement des lettres minuscules, chiffres et tirets'),
      logoUrl: z.string().url(),
      websiteUrl: z.string().url().optional().or(z.literal('')),
      description: z.string().max(500).optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().nonnegative().optional(),
    }),
  }),

  partnerUpdate: z.object({
    body: z.object({
      name: z.string().min(2).max(100).optional(),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
      logoUrl: z.string().url().optional(),
      websiteUrl: z.string().url().optional().or(z.literal('')),
      description: z.string().max(500).optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().nonnegative().optional(),
    }),
  }),

  // Program
  programCreate: z.object({
    body: z.object({
      name: z.string().min(2).max(100),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
      type: z.enum(['INCUBATION', 'ACCELERATION', 'PRE_INCUBATION', 'MENTORSHIP', 'TRAINING']),
      status: z.enum(['DRAFT', 'OPEN_FOR_APPLICATIONS', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
      description: z.string().min(50),
      objectives: z.string().min(50),
      curriculum: z.string().min(50),
      benefits: z.string().min(50),
      requirements: z.string().min(50),
      durationWeeks: z.coerce.number().int().positive(),
      maxParticipants: z.coerce.number().int().positive(),
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional(),
      applicationOpen: z.string().datetime().optional(),
      applicationClose: z.string().datetime().optional(),
      location: z.string().optional(),
      isHybrid: z.boolean().optional(),
      onlinePlatform: z.string().optional(),
      coverImage: z.string().url().optional().or(z.literal('')),
    }),
  }),

  programUpdate: z.object({
    body: z.object({
      name: z.string().min(2).max(100).optional(),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
      type: z.enum(['INCUBATION', 'ACCELERATION', 'PRE_INCUBATION', 'MENTORSHIP', 'TRAINING']).optional(),
      status: z.enum(['DRAFT', 'OPEN_FOR_APPLICATIONS', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
      description: z.string().min(50).optional(),
      objectives: z.string().min(50).optional(),
      curriculum: z.string().min(50).optional(),
      benefits: z.string().min(50).optional(),
      requirements: z.string().min(50).optional(),
      durationWeeks: z.coerce.number().int().positive().optional(),
      maxParticipants: z.coerce.number().int().positive().optional(),
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional(),
      applicationOpen: z.string().datetime().optional(),
      applicationClose: z.string().datetime().optional(),
      location: z.string().optional(),
      isHybrid: z.boolean().optional(),
      onlinePlatform: z.string().optional(),
      coverImage: z.string().url().optional().or(z.literal('')),
    }),
  }),

  // Application
  applicationCreate: z.object({
    body: z.object({
      programId: z.string().cuid(),
      startupId: z.string().cuid(),
      answers: z.record(z.any()).optional(),
      pitchDeckUrl: z.string().url().optional().or(z.literal('')),
      videoUrl: z.string().url().optional().or(z.literal('')),
      motivation: z.string().min(50, 'La motivation doit contenir au moins 50 caractères'),
      whyThisProgram: z.string().min(50, 'La raison doit contenir au moins 50 caractères'),
    }),
  }),

  applicationUpdate: z.object({
    body: z.object({
      status: z.enum(['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'INTERVIEW_SCHEDULED', 'ACCEPTED', 'REJECTED', 'WAITLISTED', 'WITHDRAWN']).optional(),
      answers: z.record(z.any()).optional(),
      pitchDeckUrl: z.string().url().optional().or(z.literal('')),
      videoUrl: z.string().url().optional().or(z.literal('')),
      motivation: z.string().min(50).optional(),
      whyThisProgram: z.string().min(50).optional(),
      reviewNotes: z.string().optional(),
      score: z.coerce.number().min(0).max(100).optional(),
      cohortId: z.string().cuid().optional(),
    }),
  }),

  // Mentorship
  mentorshipCreate: z.object({
    body: z.object({
      mentorProfileId: z.string().cuid(),
      title: z.string().min(5).max(100),
      description: z.string().min(50),
      goals: z.string().min(50),
      frequency: z.string().min(1),
      durationWeeks: z.coerce.number().int().positive(),
      meetingNotes: z.string().optional(),
    }),
  }),

  mentorshipUpdate: z.object({
    body: z.object({
      status: z.enum(['PENDING', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
      title: z.string().min(5).max(100).optional(),
      description: z.string().min(50).optional(),
      goals: z.string().min(50).optional(),
      frequency: z.string().optional(),
      durationWeeks: z.coerce.number().int().positive().optional(),
      meetingNotes: z.string().optional(),
    }),
  }),

  // Event
  eventCreate: z.object({
    body: z.object({
      title: z.string().min(5).max(100),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
      type: z.enum(['WORKSHOP', 'NETWORKING', 'PITCH_DAY', 'DEMO_DAY', 'TRAINING_SESSION', 'MENTORING_SESSION', 'CONFERENCE', 'HACKATHON']),
      status: z.enum(['DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
      description: z.string().min(50),
      shortDescription: z.string().min(20).max(200),
      startDate: z.string().datetime(),
      endDate: z.string().datetime(),
      timezone: z.string().optional(),
      location: z.string().optional(),
      isOnline: z.boolean().optional(),
      meetingUrl: z.string().url().optional().or(z.literal('')),
      maxAttendees: z.coerce.number().int().positive().optional(),
      coverImage: z.string().url().optional().or(z.literal('')),
      requiresRegistration: z.boolean().optional(),
      registrationDeadline: z.string().datetime().optional(),
      programId: z.string().cuid().optional(),
    }),
  }),

  eventUpdate: z.object({
    body: z.object({
      title: z.string().min(5).max(100).optional(),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
      type: z.enum(['WORKSHOP', 'NETWORKING', 'PITCH_DAY', 'DEMO_DAY', 'TRAINING_SESSION', 'MENTORING_SESSION', 'CONFERENCE', 'HACKATHON']).optional(),
      status: z.enum(['DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
      description: z.string().min(50).optional(),
      shortDescription: z.string().min(20).max(200).optional(),
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional(),
      timezone: z.string().optional(),
      location: z.string().optional(),
      isOnline: z.boolean().optional(),
      meetingUrl: z.string().url().optional().or(z.literal('')),
      maxAttendees: z.coerce.number().int().positive().optional(),
      coverImage: z.string().url().optional().or(z.literal('')),
      requiresRegistration: z.boolean().optional(),
      registrationDeadline: z.string().datetime().optional(),
      programId: z.string().cuid().optional(),
    }),
  }),

  // News
  newsCreate: z.object({
    body: z.object({
      title: z.string().min(5).max(100),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
      type: z.enum(['ANNOUNCEMENT', 'SUCCESS_STORY', 'EVENT_RECAP', 'PARTNER_NEWS', 'INDUSTRY_INSIGHT']),
      excerpt: z.string().min(20).max(300),
      content: z.string().min(100),
      coverImage: z.string().url().optional().or(z.literal('')),
      isPublished: z.boolean().optional(),
    }),
  }),

  newsUpdate: z.object({
    body: z.object({
      title: z.string().min(5).max(100).optional(),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
      type: z.enum(['ANNOUNCEMENT', 'SUCCESS_STORY', 'EVENT_RECAP', 'PARTNER_NEWS', 'INDUSTRY_INSIGHT']).optional(),
      excerpt: z.string().min(20).max(300).optional(),
      content: z.string().min(100).optional(),
      coverImage: z.string().url().optional().or(z.literal('')),
      isPublished: z.boolean().optional(),
    }),
  }),

  // Resource
  resourceCreate: z.object({
    body: z.object({
      title: z.string().min(5).max(100),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
      type: z.enum(['DOCUMENT', 'TEMPLATE', 'GUIDE', 'VIDEO', 'TOOL', 'CASE_STUDY']),
      description: z.string().min(20),
      url: z.string().url(),
      fileSize: z.coerce.number().int().positive().optional(),
      mimeType: z.string().optional(),
      tags: z.array(z.string()).optional(),
      isPublic: z.boolean().optional(),
    }),
  }),

  resourceUpdate: z.object({
    body: z.object({
      title: z.string().min(5).max(100).optional(),
      slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/).optional(),
      type: z.enum(['DOCUMENT', 'TEMPLATE', 'GUIDE', 'VIDEO', 'TOOL', 'CASE_STUDY']).optional(),
      description: z.string().min(20).optional(),
      url: z.string().url().optional(),
      fileSize: z.coerce.number().int().positive().optional(),
      mimeType: z.string().optional(),
      tags: z.array(z.string()).optional(),
      isPublic: z.boolean().optional(),
    }),
  }),

  // Contact
  contactCreate: z.object({
    body: z.object({
      firstName: z.string().min(1, 'Prénom requis'),
      lastName: z.string().min(1, 'Nom requis'),
      email: z.string().email('Email invalide'),
      phone: z.string().optional(),
      subject: z.string().min(5, 'Sujet trop court'),
      message: z.string().min(20, 'Message trop court'),
    }),
  }),

  contactUpdate: z.object({
    body: z.object({
      status: z.enum(['NEW', 'READ', 'IN_PROGRESS', 'RESOLVED', 'SPAM']).optional(),
      assignedTo: z.string().cuid().optional(),
      notes: z.string().optional(),
    }),
  }),

  // Mentor Profile
  mentorProfileCreate: z.object({
    body: z.object({
      title: z.string().min(2).max(100),
      company: z.string().optional(),
      expertise: z.array(z.string()).min(1, 'Au moins une expertise requise'),
      industries: z.array(z.string()).min(1, 'Au moins un secteur requis'),
      bio: z.string().min(50, 'Bio doit contenir au moins 50 caractères'),
      linkedinUrl: z.string().url().optional().or(z.literal('')),
      twitterUrl: z.string().url().optional().or(z.literal('')),
      websiteUrl: z.string().url().optional().or(z.literal('')),
      yearsExperience: z.coerce.number().int().nonnegative(),
      hourlyRate: z.coerce.number().nonnegative().optional(),
      currency: z.string().length(3).optional(),
      availability: z.string().optional(),
      languages: z.array(z.string()).optional(),
    }),
  }),

  mentorProfileUpdate: z.object({
    body: z.object({
      title: z.string().min(2).max(100).optional(),
      company: z.string().optional(),
      expertise: z.array(z.string()).optional(),
      industries: z.array(z.string()).optional(),
      bio: z.string().min(50).optional(),
      linkedinUrl: z.string().url().optional().or(z.literal('')),
      twitterUrl: z.string().url().optional().or(z.literal('')),
      websiteUrl: z.string().url().optional().or(z.literal('')),
      yearsExperience: z.coerce.number().int().nonnegative().optional(),
      hourlyRate: z.coerce.number().nonnegative().optional(),
      currency: z.string().length(3).optional(),
      availability: z.string().optional(),
      languages: z.array(z.string()).optional(),
      isActive: z.boolean().optional(),
    }),
  }),
};