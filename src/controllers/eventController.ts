/**
 * Event Controller
 * Handles events and registrations
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class EventController extends BaseController {
  /**
   * GET /events
   * List events with pagination and filters
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { status, type, programId, upcoming } = req.query;

    const where: Record<string, any> = {};
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      where.status = 'REGISTRATION_OPEN';
      where.startDate = { gte: new Date() };
    } else if (status) {
      where.status = status;
    }
    if (type) where.type = type;
    if (programId) where.programId = programId;
    if (upcoming === 'true') {
      where.startDate = { gte: new Date() };
      where.status = { in: ['PUBLISHED', 'REGISTRATION_OPEN', 'IN_PROGRESS'] };
    }

    const result = await this.paginate(this.prisma.event, pagination, where, {
      program: { select: { id: true, name: true, type: true } },
      speakers: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { registrations: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /events/upcoming
   * Get upcoming events (public)
   */
  getUpcoming = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { limit = '10' } = req.query;
    const now = new Date();

    const events = await this.prisma.event.findMany({
      where: {
        startDate: { gte: now },
        status: 'REGISTRATION_OPEN',
      },
      orderBy: { startDate: 'asc' },
      take: parseInt(limit as string),
      include: {
        program: { select: { id: true, name: true } },
        speakers: { orderBy: { sortOrder: 'asc' }, take: 3 },
        _count: { select: { registrations: true } },
      },
    });

    this.success(res, events);
  });

  /**
   * GET /events/:id
   * Get event by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        program: { select: { id: true, name: true, type: true } },
        speakers: { orderBy: { sortOrder: 'asc' } },
        registrations: {
          where: { userId: req.user!.id },
          select: { id: true, status: true, registeredAt: true },
        },
        _count: { select: { registrations: true } },
      },
    });

    if (!event) {
      throw ApiError.notFound('Événement non trouvé');
    }

    this.success(res, event);
  });

  /**
   * GET /events/slug/:slug
   * Get event by slug
   */
  getBySlug = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { slug } = req.params;

    const event = await this.prisma.event.findUnique({
      where: { slug },
      include: {
        program: { select: { id: true, name: true, type: true } },
        speakers: { orderBy: { sortOrder: 'asc' } },
        registrations: req.user?.id ? {
          where: { userId: req.user.id },
          select: { id: true, status: true, registeredAt: true },
        } : false,
        _count: { select: { registrations: true } },
      },
    });

    if (!event) {
      throw ApiError.notFound('Événement non trouvé');
    }

    this.success(res, event);
  });

  /**
   * POST /events
   * Create event (admin/manager)
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Check slug uniqueness
    const existing = await this.prisma.event.findUnique({ where: { slug: data.slug } });
    if (existing) {
      throw ApiError.conflict('Ce slug est déjà utilisé');
    }

    const event = await this.prisma.event.create({
      data: { ...data, createdBy: req.user!.id },
      include: { program: { select: { id: true, name: true } } },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'EVENT_CREATED',
      entity: 'Event',
      entityId: event.id,
      newData: { title: event.title, type: event.type },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, event, 'Événement créé');
  });

  /**
   * PUT /events/:id
   * Update event (admin/manager)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw ApiError.notFound('Événement non trouvé');
    }

    // Check slug uniqueness if changed
    if (data.slug && data.slug !== event.slug) {
      const existing = await this.prisma.event.findUnique({ where: { slug: data.slug } });
      if (existing) {
        throw ApiError.conflict('Ce slug est déjà utilisé');
      }
    }

    const updated = await this.prisma.event.update({
      where: { id },
      data,
      include: { program: { select: { id: true, name: true } } },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'EVENT_UPDATED',
      entity: 'Event',
      entityId: id,
      oldData: { title: event.title, status: event.status },
      newData: { title: updated.title, status: updated.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Événement mis à jour');
  });

  /**
   * DELETE /events/:id
   * Delete event (admin)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const event = await this.prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { registrations: true } } },
    });

    if (!event) {
      throw ApiError.notFound('Événement non trouvé');
    }

    if (event._count.registrations > 0) {
      throw ApiError.badRequest('Impossible de supprimer un événement avec des inscriptions');
    }

    await this.prisma.event.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'EVENT_DELETED',
      entity: 'Event',
      entityId: id,
      oldData: { title: event.title },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  // ============================================
  // EVENT REGISTRATIONS
  // ============================================

  /**
   * POST /events/:id/register
   * Register for an event
   */
  register = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const event = await this.prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { registrations: true } } },
    });

    if (!event) {
      throw ApiError.notFound('Événement non trouvé');
    }

    if (!['PUBLISHED', 'REGISTRATION_OPEN'].includes(event.status)) {
      throw ApiError.badRequest('Les inscriptions ne sont pas ouvertes pour cet événement');
    }

    if (event.registrationDeadline && event.registrationDeadline < new Date()) {
      throw ApiError.badRequest('La date limite d\'inscription est dépassée');
    }

    if (event.maxAttendees && event._count.registrations >= event.maxAttendees) {
      throw ApiError.badRequest('Événement complet');
    }

    // Check if already registered
    const existing = await this.prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId: id, userId: req.user!.id } },
    });

    if (existing) {
      throw ApiError.conflict('Vous êtes déjà inscrit à cet événement');
    }

    const registration = await this.prisma.eventRegistration.create({
      data: {
        eventId: id,
        userId: req.user!.id,
        status: 'confirmed',
      },
      include: { event: { select: { id: true, title: true, startDate: true, location: true } } },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'EVENT_REGISTERED',
      entity: 'EventRegistration',
      entityId: registration.id,
      newData: { eventId: id },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, registration, 'Inscription confirmée');
  });

  /**
   * DELETE /events/:id/register
   * Cancel event registration
   */
  cancelRegistration = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const registration = await this.prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId: id, userId: req.user!.id } },
    });

    if (!registration) {
      throw ApiError.notFound('Inscription non trouvée');
    }

    await this.prisma.eventRegistration.delete({
      where: { id: registration.id },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'EVENT_REGISTRATION_CANCELLED',
      entity: 'EventRegistration',
      entityId: registration.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, null, 'Inscription annulée');
  });

  /**
   * GET /events/:id/registrations
   * List event registrations (admin/manager or event creator)
   */
  getRegistrations = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const pagination = this.getPaginationParams(req.query);

    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw ApiError.notFound('Événement non trouvé');
    }

    // Check permission
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role) && event.createdBy !== req.user!.id) {
      throw ApiError.forbidden('Accès refusé');
    }

    const result = await this.paginate(this.prisma.eventRegistration, pagination, { eventId: id }, {
      user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
    });

    this.paginated(res, result);
  });
}

export const eventController = new EventController();