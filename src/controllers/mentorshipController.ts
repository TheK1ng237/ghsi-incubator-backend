/**
 * Mentorship Controller
 * Handles mentorship relationships and mentor profiles
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class MentorshipController extends BaseController {
  // ============================================
  // MENTOR PROFILE
  // ============================================

  /**
   * GET /mentors
   * List active mentors (public)
   */
  listMentors = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { expertise, industry, search } = req.query;

    const where: Record<string, any> = { isActive: true };
    if (expertise) where.expertise = { has: expertise as string };
    if (industry) where.industries = { has: industry as string };
    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { company: { contains: search as string, mode: 'insensitive' } },
        { bio: { contains: search as string, mode: 'insensitive' } },
        { user: { firstName: { contains: search as string, mode: 'insensitive' } } },
        { user: { lastName: { contains: search as string, mode: 'insensitive' } } },
      ];
    }

    const result = await this.paginate(this.prisma.mentorProfile, pagination, where, {
      user: { select: { id: true, firstName: true, lastName: true, avatar: true, email: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /mentors/:id
   * Get mentor profile by ID
   */
  getMentor = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const mentor = await this.prisma.mentorProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatar: true, email: true } },
        mentorships: {
          where: { status: { in: ['ACTIVE', 'COMPLETED'] } },
          include: { mentee: { select: { id: true, firstName: true, lastName: true } } },
        },
        programMentors: { include: { program: { select: { id: true, name: true, type: true } } } },
      },
    });

    if (!mentor) {
      throw ApiError.notFound('Mentor non trouvé');
    }

    this.success(res, mentor);
  });

  /**
   * POST /mentors/profile
   * Create mentor profile (authenticated user with MENTOR role)
   */
  createMentorProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Check if user already has a mentor profile
    const existing = await this.prisma.mentorProfile.findUnique({
      where: { userId: req.user!.id },
    });

    if (existing) {
      throw ApiError.conflict('Vous avez déjà un profil mentor');
    }

    // Verify user has MENTOR role
    const user = await this.prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || user.role !== 'MENTOR') {
      throw ApiError.forbidden('Seuls les utilisateurs avec le rôle MENTOR peuvent créer un profil mentor');
    }

    const mentor = await this.prisma.mentorProfile.create({
      data: { ...data, userId: req.user!.id },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'MENTOR_PROFILE_CREATED',
      entity: 'MentorProfile',
      entityId: mentor.id,
      newData: { title: mentor.title, expertise: mentor.expertise },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, mentor, 'Profil mentor créé');
  });

  /**
   * PUT /mentors/profile
   * Update own mentor profile
   */
  updateMentorProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    const mentor = await this.prisma.mentorProfile.findUnique({
      where: { userId: req.user!.id },
    });

    if (!mentor) {
      throw ApiError.notFound('Profil mentor non trouvé');
    }

    const updated = await this.prisma.mentorProfile.update({
      where: { id: mentor.id },
      data,
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'MENTOR_PROFILE_UPDATED',
      entity: 'MentorProfile',
      entityId: mentor.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Profil mentor mis à jour');
  });

  // ============================================
  // MENTORSHIP RELATIONSHIPS
  // ============================================

  /**
   * GET /mentorships
   * List mentorships (user's own or all for admin)
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { status, mentorId, menteeId } = req.query;

    const where: Record<string, any> = {};
    if (status) where.status = status;

    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      where.OR = [{ menteeId: req.user!.id }, { mentorId: req.user!.id }];
    } else {
      if (mentorId) where.mentorId = mentorId;
      if (menteeId) where.menteeId = menteeId;
    }

    const result = await this.paginate(this.prisma.mentorship, pagination, where, {
      mentee: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
      mentor: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
      mentorProfile: { select: { id: true, title: true, company: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /mentorships/:id
   * Get mentorship by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const mentorship = await this.prisma.mentorship.findUnique({
      where: { id },
      include: {
        mentee: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true, startup: { select: { id: true, name: true } } } },
        mentor: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
        mentorProfile: true,
      },
    });

    if (!mentorship) {
      throw ApiError.notFound('Mentorat non trouvé');
    }

    // Check access
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      if (mentorship.menteeId !== req.user!.id && mentorship.mentorId !== req.user!.id) {
        throw ApiError.forbidden('Accès refusé');
      }
    }

    this.success(res, mentorship);
  });

  /**
   * POST /mentorships
   * Request mentorship (mentee initiates)
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    if (!['ADMIN', 'MANAGER', 'STARTUP_FOUNDER', 'INVESTOR', 'PARTNER'].includes(req.user!.role)) {
      throw ApiError.forbidden('Seuls les porteurs de projet, partenaires, investisseurs et administrateurs peuvent demander un mentorat');
    }

    // Verify mentor profile exists and is active
    const mentorProfile = await this.prisma.mentorProfile.findUnique({
      where: { id: data.mentorProfileId },
      include: { user: true },
    });

    if (!mentorProfile || !mentorProfile.isActive) {
      throw ApiError.notFound('Mentor non trouvé ou inactif');
    }

    // Check if mentorship already exists
    const existing = await this.prisma.mentorship.findFirst({
      where: {
        menteeId: req.user!.id,
        mentorProfileId: data.mentorProfileId,
        status: { in: ['PENDING', 'ACTIVE'] },
      },
    });

    if (existing) {
      throw ApiError.conflict('Une demande de mentorat existe déjà avec ce mentor');
    }

    const mentorship = await this.prisma.mentorship.create({
      data: {
        ...data,
        menteeId: req.user!.id,
        mentorId: mentorProfile.userId,
        status: 'PENDING',
        meetingNotes: '',
      },
      include: {
        mentee: { select: { id: true, firstName: true, lastName: true, email: true } },
        mentor: { select: { id: true, firstName: true, lastName: true, email: true } },
        mentorProfile: { select: { id: true, title: true } },
      },
    });

    // Create notification for mentor
    await this.prisma.notification.create({
      data: {
        userId: mentorProfile.userId,
        type: 'MENTORSHIP_REQUEST',
        title: 'Nouvelle demande de mentorat',
        message: `${mentorship.mentee.firstName} ${mentorship.mentee.lastName} souhaite être mentoré par vous`,
        data: { mentorshipId: mentorship.id },
      },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'MENTORSHIP_REQUESTED',
      entity: 'Mentorship',
      entityId: mentorship.id,
      newData: { mentorProfileId: data.mentorProfileId },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, mentorship, 'Demande de mentorat envoyée');
  });

  /**
   * PUT /mentorships/:id
   * Update mentorship (mentor accepts/declines, both can update notes)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const mentorship = await this.prisma.mentorship.findUnique({ where: { id } });
    if (!mentorship) {
      throw ApiError.notFound('Mentorat non trouvé');
    }

    const isMentor = mentorship.mentorId === req.user!.id;
    const isMentee = mentorship.menteeId === req.user!.id;
    const isAdmin = ['ADMIN', 'MANAGER'].includes(req.user!.role);

    if (!isMentor && !isMentee && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    // Define allowed fields based on role
    let allowedFields: string[];
    if (isMentor) {
      allowedFields = ['status', 'meetingNotes', 'goals', 'frequency'];
    } else if (isMentee) {
      allowedFields = ['goals', 'meetingNotes'];
    } else {
      allowedFields = ['status', 'title', 'description', 'goals', 'frequency', 'durationWeeks', 'meetingNotes'];
    }

    const updateData: Record<string, any> = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) updateData[field] = data[field];
    }

    // Set dates based on status changes
    if (data.status === 'ACTIVE' && mentorship.status === 'PENDING') {
      updateData.startDate = new Date();
    } else if (data.status === 'COMPLETED' && mentorship.status === 'ACTIVE') {
      updateData.endDate = new Date();
    }

    const updated = await this.prisma.mentorship.update({
      where: { id },
      data: updateData,
      include: {
        mentee: { select: { id: true, firstName: true, lastName: true, email: true } },
        mentor: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    // Notify the other party on status change
    if (data.status && data.status !== mentorship.status) {
      const notifyUserId = isMentor ? mentorship.menteeId : mentorship.mentorId;
      await this.prisma.notification.create({
        data: {
          userId: notifyUserId,
          type: 'MENTORSHIP_STATUS_CHANGED',
          title: 'Statut du mentorat modifié',
          message: `Le mentorat "${updated.title}" est maintenant ${this.getStatusLabel(data.status)}`,
          data: { mentorshipId: id, status: data.status },
        },
      });
    }

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'MENTORSHIP_UPDATED',
      entity: 'Mentorship',
      entityId: id,
      oldData: { status: mentorship.status },
      newData: { status: updated.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Mentorat mis à jour');
  });

  /**
   * DELETE /mentorships/:id
   * Cancel/delete mentorship
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const mentorship = await this.prisma.mentorship.findUnique({ where: { id } });
    if (!mentorship) {
      throw ApiError.notFound('Mentorat non trouvé');
    }

    const isMentor = mentorship.mentorId === req.user!.id;
    const isMentee = mentorship.menteeId === req.user!.id;
    const isAdmin = ['ADMIN'].includes(req.user!.role);

    if (!isMentor && !isMentee && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    await this.prisma.mentorship.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'MENTORSHIP_DELETED',
      entity: 'Mentorship',
      entityId: id,
      oldData: { status: mentorship.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  private getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      PENDING: 'en attente',
      ACTIVE: 'actif',
      COMPLETED: 'terminé',
      CANCELLED: 'annulé',
    };
    return labels[status] || status;
  }
}

export const mentorshipController = new MentorshipController();