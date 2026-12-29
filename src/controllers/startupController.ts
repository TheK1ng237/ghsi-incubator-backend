/**
 * Startup Controller
 * Handles startup CRUD operations and related functionality
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class StartupController extends BaseController {
  /**
   * GET /startups
   * List startups with pagination and filters
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { status, stage, sectorId, search, founderId } = req.query;

    const where: Record<string, any> = {};
    if (status) where.status = status;
    if (stage) where.stage = stage;
    if (sectorId) where.sectorId = sectorId;
    if (founderId) where.founderId = founderId;
    const searchConditions = search ? [
        { name: { contains: search as string, mode: 'insensitive' } },
        { tagline: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ] : [];
    if (searchConditions.length > 0) where.OR = searchConditions;

    const role = req.user!.role;
    if (role === 'STARTUP_FOUNDER') {
      where.founderId = req.user!.id;
    } else if (role === 'MENTOR' || role === 'PARTNER') {
      where.status = { in: ['ACCEPTED', 'ACTIVE', 'GRADUATED'] };
    } else if (role === 'INVESTOR') {
      where.status = { in: ['ACCEPTED', 'ACTIVE', 'GRADUATED'] };
    } else if (role !== 'ADMIN' && role !== 'MANAGER') {
      throw ApiError.forbidden('Accès refusé');
    }

    const result = await this.paginate(this.prisma.startup, pagination, where, {
      founder: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
      sector: { select: { id: true, name: true, slug: true, icon: true, color: true } },
      _count: { select: { teamMembers: true, applications: true, documents: true, metrics: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /startups/:id
   * Get startup by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const startup = await this.prisma.startup.findUnique({
      where: { id },
      include: {
        founder: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
        sector: true,
        teamMembers: true,
        documents: { orderBy: { createdAt: 'desc' } },
        metrics: { orderBy: { recordedAt: 'desc' }, take: 20 },
        applications: {
          include: { program: { select: { id: true, name: true, type: true, status: true } } },
          orderBy: { createdAt: 'desc' },
        },
        pitches: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!startup) {
      throw ApiError.notFound('Startup non trouvée');
    }

    const role = req.user!.role;
    if (role === 'ADMIN' || role === 'MANAGER') {
      // Full access for backoffice administrators.
    } else if (role === 'STARTUP_FOUNDER') {
      if (startup.founderId !== req.user!.id) {
        throw ApiError.forbidden('Accès refusé : cette startup appartient à un autre fondateur');
      }
    } else if (['INVESTOR', 'MENTOR', 'PARTNER'].includes(role)) {
      if (!['ACCEPTED', 'ACTIVE', 'GRADUATED'].includes(startup.status)) {
        throw ApiError.forbidden('Cette startup n\'est pas accessible');
      }
    } else {
      throw ApiError.forbidden('Accès refusé');
    }

    this.success(res, startup);
  });

  /**
   * GET /startups/slug/:slug
   * Get startup by slug
   */
  getBySlug = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { slug } = req.params;

    const startup = await this.prisma.startup.findUnique({
      where: { slug },
      include: {
        founder: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
        sector: true,
        teamMembers: true,
        documents: { where: { type: { in: ['DOCUMENT', 'CASE_STUDY'] } }, orderBy: { createdAt: 'desc' } },
        metrics: { orderBy: { recordedAt: 'desc' }, take: 10 },
        pitches: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!startup) {
      throw ApiError.notFound('Startup non trouvée');
    }

    const role = req.user!.role;
    if (role === 'ADMIN' || role === 'MANAGER') {
      // Full access for backoffice administrators.
    } else if (role === 'STARTUP_FOUNDER') {
      if (startup.founderId !== req.user!.id) {
        throw ApiError.forbidden('Accès refusé : cette startup appartient à un autre fondateur');
      }
    } else if (['INVESTOR', 'MENTOR', 'PARTNER'].includes(role)) {
      if (!['ACCEPTED', 'ACTIVE', 'GRADUATED'].includes(startup.status)) {
        throw ApiError.forbidden('Cette startup n\'est pas accessible');
      }
    } else {
      throw ApiError.forbidden('Accès refusé');
    }

    this.success(res, startup);
  });

  /**
   * POST /startups
   * Create a new startup
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    if (!['ADMIN', 'STARTUP_FOUNDER'].includes(req.user!.role)) {
      throw ApiError.forbidden('Seuls les fondateurs et les administrateurs peuvent créer une startup');
    }

    // Check if user already has a startup
    const existing = await this.prisma.startup.findUnique({
      where: { founderId: req.user!.id },
    });

    if (existing) {
      throw ApiError.conflict('Vous avez déjà une startup. Utilisez PUT pour la modifier.');
    }

    // Generate slug
    const slug = this.generateSlug(data.name);

    // Verify sector exists
    const sector = await this.prisma.sector.findUnique({ where: { id: data.sectorId } });
    if (!sector) {
      throw ApiError.badRequest('Secteur invalide');
    }

    const startup = await this.prisma.startup.create({
      data: {
        ...data,
        slug: await this.ensureUniqueSlug(slug),
        founderId: req.user!.id,
        status: 'DRAFT',
      },
      include: {
        founder: { select: { id: true, firstName: true, lastName: true, email: true } },
        sector: true,
      },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'STARTUP_CREATED',
      entity: 'Startup',
      entityId: startup.id,
      newData: { name: startup.name, sectorId: startup.sectorId },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, startup, 'Startup créée avec succès');
  });

  /**
   * PUT /startups/:id
   * Update startup
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const startup = await this.prisma.startup.findUnique({ where: { id } });
    if (!startup) {
      throw ApiError.notFound('Startup non trouvée');
    }

    // Check ownership
    if (startup.founderId !== req.user!.id && !['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      throw ApiError.forbidden('Vous n\'êtes pas autorisé à modifier cette startup');
    }

    // If name changed, update slug
    let slug = startup.slug;
    if (data.name && data.name !== startup.name) {
      slug = await this.ensureUniqueSlug(this.generateSlug(data.name));
    }

    // Verify sector if provided
    if (data.sectorId) {
      const sector = await this.prisma.sector.findUnique({ where: { id: data.sectorId } });
      if (!sector) {
        throw ApiError.badRequest('Secteur invalide');
      }
    }

    const updated = await this.prisma.startup.update({
      where: { id },
      data: { ...data, slug },
      include: { sector: true },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'STARTUP_UPDATED',
      entity: 'Startup',
      entityId: id,
      oldData: { name: startup.name, status: startup.status, stage: startup.stage },
      newData: { name: updated.name, status: updated.status, stage: updated.stage },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Startup mise à jour');
  });

  /**
   * DELETE /startups/:id
   * Delete startup (admin or owner)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const startup = await this.prisma.startup.findUnique({ where: { id } });
    if (!startup) {
      throw ApiError.notFound('Startup non trouvée');
    }

    if (startup.founderId !== req.user!.id && !['ADMIN'].includes(req.user!.role)) {
      throw ApiError.forbidden('Vous n\'êtes pas autorisé à supprimer cette startup');
    }

    await this.prisma.startup.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'STARTUP_DELETED',
      entity: 'Startup',
      entityId: id,
      oldData: { name: startup.name },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  /**
   * POST /startups/:id/submit
   * Submit startup for review
   */
  submit = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const startup = await this.prisma.startup.findUnique({ where: { id } });
    if (!startup) {
      throw ApiError.notFound('Startup non trouvée');
    }

    if (startup.founderId !== req.user!.id) {
      throw ApiError.forbidden('Vous n\'êtes pas autorisé à soumettre cette startup');
    }

    if (startup.status !== 'DRAFT') {
      throw ApiError.badRequest('Seuls les brouillons peuvent être soumis');
    }

    // Validate required fields
    const requiredFields = ['name', 'description', 'problem', 'solution', 'targetMarket', 'businessModel', 'sectorId'];
    for (const field of requiredFields) {
      if (!startup[field as keyof typeof startup]) {
        throw ApiError.badRequest(`Le champ ${field} est requis avant la soumission`);
      }
    }

    const updated = await this.prisma.startup.update({
      where: { id },
      data: { status: 'SUBMITTED' },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'STARTUP_SUBMITTED',
      entity: 'Startup',
      entityId: id,
      oldData: { status: startup.status },
      newData: { status: updated.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Startup soumise pour examen');
  });

  /**
   * GET /startups/stats/overview
   * Get startup statistics
   */
  stats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const where: Record<string, any> = {};
    const role = req.user!.role;
    if (role === 'STARTUP_FOUNDER') {
      where.founderId = req.user!.id;
    } else if (['INVESTOR', 'MENTOR', 'PARTNER'].includes(role)) {
      where.status = { in: ['ACCEPTED', 'ACTIVE', 'GRADUATED'] };
    } else if (role !== 'ADMIN' && role !== 'MANAGER') {
      throw ApiError.forbidden('Accès refusé');
    }

    const [total, byStatus, byStage, bySector, recent] = await Promise.all([
      this.prisma.startup.count({ where }),
      this.prisma.startup.groupBy({ by: ['status'], where, _count: true }),
      this.prisma.startup.groupBy({ by: ['stage'], where, _count: true }),
      this.prisma.startup.groupBy({ by: ['sectorId'], where, _count: true }),
      this.prisma.startup.findMany({
        where,
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, status: true, stage: true, createdAt: true },
      }),
    ]);

    // Get sector names for bySector
    const sectorIds = bySector.map(s => s.sectorId);
    const sectors = await this.prisma.sector.findMany({
      where: { id: { in: sectorIds } },
      select: { id: true, name: true },
    });

    this.success(res, {
      total,
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
      byStage: byStage.reduce((acc, s) => ({ ...acc, [s.stage]: s._count }), {}),
      bySector: bySector.map(s => ({
        sector: sectors.find(se => se.id === s.sectorId)?.name || s.sectorId,
        count: s._count,
      })),
      recent,
    });
  });

  // Helper methods
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private async ensureUniqueSlug(baseSlug: string): Promise<string> {
    let slug = baseSlug;
    let counter = 1;

    while (await this.prisma.startup.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    return slug;
  }
}

export const startupController = new StartupController();