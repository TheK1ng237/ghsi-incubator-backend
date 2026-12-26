/**
 * Application Controller
 * Handles program applications
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class ApplicationController extends BaseController {
  /**
   * GET /applications
   * List applications with pagination and filters
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { status, programId, startupId, cohortId } = req.query;

    const where: Record<string, any> = {};
    if (status) where.status = status;
    if (programId) where.programId = programId;
    if (cohortId) where.cohortId = cohortId;

    // Users can only see their own applications unless admin/manager
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      where.userId = req.user!.id;
    } else if (startupId) {
      where.startupId = startupId;
    }

    const result = await this.paginate(this.prisma.application, pagination, where, {
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
      startup: { select: { id: true, name: true, slug: true, logo: true } },
      program: { select: { id: true, name: true, type: true, status: true } },
      cohort: { select: { id: true, name: true, number: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /applications/my
   * Get current user's applications
   */
  myApplications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);

    const result = await this.paginate(this.prisma.application, pagination, { userId: req.user!.id }, {
      startup: { select: { id: true, name: true, slug: true, logo: true, status: true } },
      program: { select: { id: true, name: true, type: true, status: true } },
      cohort: { select: { id: true, name: true, number: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /applications/:id
   * Get application by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        startup: { include: { sector: true, founder: { select: { id: true, firstName: true, lastName: true, email: true } } } },
        program: { include: { cohorts: { orderBy: { number: 'desc' } } } },
        cohort: true,
      },
    });

    if (!application) {
      throw ApiError.notFound('Candidature non trouvée');
    }

    // Check access
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      if (application.userId !== req.user!.id) {
        throw ApiError.forbidden('Accès refusé à cette candidature');
      }
    }

    this.success(res, application);
  });

  /**
   * POST /applications
   * Create application
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Verify program exists and is open
    const program = await this.prisma.program.findUnique({
      where: { id: data.programId },
      include: { cohorts: { where: { status: 'IN_PROGRESS' } } },
    });

    if (!program) {
      throw ApiError.notFound('Programme non trouvé');
    }

    if (program.status !== 'OPEN_FOR_APPLICATIONS') {
      throw ApiError.badRequest('Les candidatures ne sont pas ouvertes pour ce programme');
    }

    const now = new Date();
    if (program.applicationOpen && program.applicationOpen > now) {
      throw ApiError.badRequest('Les candidatures ne sont pas encore ouvertes');
    }
    if (program.applicationClose && program.applicationClose < now) {
      throw ApiError.badRequest('Les candidatures sont fermées pour ce programme');
    }

    // Verify startup belongs to user
    const startup = await this.prisma.startup.findUnique({
      where: { id: data.startupId },
    });

    if (!startup) {
      throw ApiError.notFound('Startup non trouvée');
    }

    if (startup.founderId !== req.user!.id && !['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      throw ApiError.forbidden('Vous ne pouvez pas postuler avec cette startup');
    }

    // Check if already applied
    const existing = await this.prisma.application.findUnique({
      where: { userId_programId: { userId: req.user!.id, programId: data.programId } },
    });

    if (existing) {
      throw ApiError.conflict('Vous avez déjà postulé à ce programme');
    }

    // Assign to latest cohort if available
    let cohortId = data.cohortId;
    if (!cohortId && program.cohorts.length > 0) {
      cohortId = program.cohorts[0].id;
    }

    const application = await this.prisma.application.create({
      data: {
        ...data,
        userId: req.user!.id,
        cohortId,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
      include: {
        startup: { select: { id: true, name: true } },
        program: { select: { id: true, name: true } },
        cohort: { select: { id: true, name: true } },
      },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'APPLICATION_CREATED',
      entity: 'Application',
      entityId: application.id,
      newData: { programId: data.programId, startupId: data.startupId },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, application, 'Candidature soumise avec succès');
  });

  /**
   * PUT /applications/:id
   * Update application (admin/manager or owner if draft)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const application = await this.prisma.application.findUnique({ where: { id } });
    if (!application) {
      throw ApiError.notFound('Candidature non trouvée');
    }

    // Check permissions
    const isOwner = application.userId === req.user!.id;
    const isAdmin = ['ADMIN', 'MANAGER'].includes(req.user!.role);

    if (!isOwner && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    // Owners can only update draft applications
    if (isOwner && !isAdmin && application.status !== 'DRAFT') {
      throw ApiError.badRequest('Vous ne pouvez modifier que les brouillons');
    }

    // Admins can update status and review fields
    const allowedFields = isAdmin
      ? ['status', 'reviewNotes', 'score', 'cohortId', 'reviewedBy', 'reviewedAt']
      : ['answers', 'pitchDeckUrl', 'videoUrl', 'motivation', 'whyThisProgram'];

    const updateData: Record<string, any> = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updateData[field] = data[field];
      }
    }

    // Set reviewedAt and reviewedBy when status changes (admin only)
    if (isAdmin && data.status && data.status !== application.status) {
      updateData.reviewedAt = new Date();
      updateData.reviewedBy = req.user!.id;
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: updateData,
      include: {
        startup: { select: { id: true, name: true } },
        program: { select: { id: true, name: true } },
      },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'APPLICATION_UPDATED',
      entity: 'Application',
      entityId: id,
      oldData: { status: application.status },
      newData: { status: updated.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Candidature mise à jour');
  });

  /**
   * POST /applications/:id/submit
   * Submit draft application
   */
  submit = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const application = await this.prisma.application.findUnique({ where: { id } });
    if (!application) {
      throw ApiError.notFound('Candidature non trouvée');
    }

    if (application.userId !== req.user!.id) {
      throw ApiError.forbidden('Accès refusé');
    }

    if (application.status !== 'DRAFT') {
      throw ApiError.badRequest('Seuls les brouillons peuvent être soumis');
    }

    // Validate required fields
    if (!application.motivation || !application.whyThisProgram) {
      throw ApiError.badRequest('Motivation et raison du programme sont requises');
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: { status: 'SUBMITTED', submittedAt: new Date() },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'APPLICATION_SUBMITTED',
      entity: 'Application',
      entityId: id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Candidature soumise');
  });

  /**
   * DELETE /applications/:id
   * Delete application (owner if draft, admin)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const application = await this.prisma.application.findUnique({ where: { id } });
    if (!application) {
      throw ApiError.notFound('Candidature non trouvée');
    }

    const isOwner = application.userId === req.user!.id;
    const isAdmin = ['ADMIN'].includes(req.user!.role);

    if (!isOwner && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    if (isOwner && !isAdmin && application.status !== 'DRAFT') {
      throw ApiError.badRequest('Vous ne pouvez supprimer que les brouillons');
    }

    await this.prisma.application.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'APPLICATION_DELETED',
      entity: 'Application',
      entityId: id,
      oldData: { status: application.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  /**
   * GET /applications/stats/overview
   * Get application statistics
   */
  stats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const where: Record<string, any> = {};
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      where.userId = req.user!.id;
    }

    const [total, byStatus, byProgram, recent] = await Promise.all([
      this.prisma.application.count({ where }),
      this.prisma.application.groupBy({ by: ['status'], where, _count: true }),
      this.prisma.application.groupBy({ by: ['programId'], where, _count: true }),
      this.prisma.application.findMany({
        where,
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { program: { select: { name: true } }, startup: { select: { name: true } } },
      }),
    ]);

    this.success(res, {
      total,
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
      byProgram: byProgram.map(p => ({ programId: p.programId, count: p._count })),
      recent,
    });
  });
}

export const applicationController = new ApplicationController();