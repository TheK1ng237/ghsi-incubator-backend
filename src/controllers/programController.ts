/**
 * Program Controller
 * Handles incubation/acceleration program management
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class ProgramController extends BaseController {
  /**
   * GET /programs
   * List programs with pagination and filters
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { status, type, search } = req.query;

    const where: Record<string, any> = {};
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      where.status = 'OPEN_FOR_APPLICATIONS';
    } else if (status) {
      where.status = status;
    }
    if (type) where.type = type;
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const result = await this.paginate(this.prisma.program, pagination, where, {
      _count: { select: { applications: true, cohorts: true, mentors: true, events: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /programs/open
   * Get programs open for applications (public)
   */
  getOpen = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const programs = await this.prisma.program.findMany({
      where: {
        status: 'OPEN_FOR_APPLICATIONS',
      },
      orderBy: { applicationClose: 'asc' },
      include: {
        _count: { select: { applications: true } },
        cohorts: {
          where: { status: 'IN_PROGRESS' },
          select: { id: true, name: true, startDate: true, endDate: true },
        },
      },
    });

    this.success(res, programs);
  });

  /**
   * GET /programs/:id
   * Get program by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const program = await this.prisma.program.findUnique({
      where: { id },
      include: {
        cohorts: { orderBy: { number: 'desc' } },
        mentors: { include: { mentor: true } },
        events: { where: { status: { in: ['PUBLISHED', 'REGISTRATION_OPEN', 'IN_PROGRESS'] } }, orderBy: { startDate: 'asc' } },
        _count: { select: { applications: true } },
      },
    });

    if (!program) {
      throw ApiError.notFound('Programme non trouvé');
    }

    this.success(res, program);
  });

  /**
   * POST /programs
   * Create program (admin/manager)
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Check slug uniqueness
    const existing = await this.prisma.program.findUnique({ where: { slug: data.slug } });
    if (existing) {
      throw ApiError.conflict('Ce slug est déjà utilisé');
    }

    const program = await this.prisma.program.create({ data });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PROGRAM_CREATED',
      entity: 'Program',
      entityId: program.id,
      newData: { name: program.name, type: program.type },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, program, 'Programme créé');
  });

  /**
   * PUT /programs/:id
   * Update program (admin/manager)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const program = await this.prisma.program.findUnique({ where: { id } });
    if (!program) {
      throw ApiError.notFound('Programme non trouvé');
    }

    // Check slug uniqueness if changed
    if (data.slug && data.slug !== program.slug) {
      const existing = await this.prisma.program.findUnique({ where: { slug: data.slug } });
      if (existing) {
        throw ApiError.conflict('Ce slug est déjà utilisé');
      }
    }

    const updated = await this.prisma.program.update({
      where: { id },
      data,
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PROGRAM_UPDATED',
      entity: 'Program',
      entityId: id,
      oldData: { name: program.name, status: program.status },
      newData: { name: updated.name, status: updated.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Programme mis à jour');
  });

  /**
   * DELETE /programs/:id
   * Delete program (admin)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const program = await this.prisma.program.findUnique({
      where: { id },
      include: { _count: { select: { applications: true, cohorts: true } } },
    });

    if (!program) {
      throw ApiError.notFound('Programme non trouvé');
    }

    if (program._count.applications > 0 || program._count.cohorts > 0) {
      throw ApiError.badRequest('Impossible de supprimer un programme avec des candidatures ou cohortes');
    }

    await this.prisma.program.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PROGRAM_DELETED',
      entity: 'Program',
      entityId: id,
      oldData: { name: program.name },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  /**
   * POST /programs/:id/open
   * Open program for applications
   */
  openApplications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const program = await this.prisma.program.findUnique({ where: { id } });
    if (!program) {
      throw ApiError.notFound('Programme non trouvé');
    }

    const now = new Date();
    const updated = await this.prisma.program.update({
      where: { id },
      data: {
        status: 'OPEN_FOR_APPLICATIONS',
        applicationOpen: now,
        applicationClose:
          program.applicationClose && program.applicationClose >= now
            ? program.applicationClose
            : null,
      },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PROGRAM_OPENED',
      entity: 'Program',
      entityId: id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Candidatures ouvertes');
  });

  /**
   * POST /programs/:id/close
   * Close program applications
   */
  closeApplications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const program = await this.prisma.program.findUnique({ where: { id } });
    if (!program) {
      throw ApiError.notFound('Programme non trouvé');
    }

    const updated = await this.prisma.program.update({
      where: { id },
      data: { status: 'IN_PROGRESS' },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PROGRAM_CLOSED',
      entity: 'Program',
      entityId: id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Candidatures fermées');
  });
}

export const programController = new ProgramController();