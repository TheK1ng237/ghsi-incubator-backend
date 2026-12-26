/**
 * Sector Controller
 * Handles sector management
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class SectorController extends BaseController {
  /**
   * GET /sectors
   * List all sectors
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { isActive, search } = req.query;

    const where: Record<string, any> = {};
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const result = await this.paginate(this.prisma.sector, pagination, where, {
      _count: { select: { startups: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /sectors/active
   * Get active sectors (public)
   */
  getActive = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const sectors = await this.prisma.sector.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true, slug: true, description: true, icon: true, color: true },
    });

    this.success(res, sectors);
  });

  /**
   * GET /sectors/:id
   * Get sector by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const sector = await this.prisma.sector.findUnique({
      where: { id },
      include: {
        _count: { select: { startups: true } },
        startups: {
          take: 5,
          where: { status: { in: ['ACCEPTED', 'ACTIVE', 'GRADUATED'] } },
          select: { id: true, name: true, slug: true, tagline: true, logo: true, stage: true },
        },
      },
    });

    if (!sector) {
      throw ApiError.notFound('Secteur non trouvé');
    }

    this.success(res, sector);
  });

  /**
   * POST /sectors
   * Create sector (admin)
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Check if slug exists
    const existing = await this.prisma.sector.findUnique({ where: { slug: data.slug } });
    if (existing) {
      throw ApiError.conflict('Ce slug est déjà utilisé');
    }

    const sector = await this.prisma.sector.create({ data });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'SECTOR_CREATED',
      entity: 'Sector',
      entityId: sector.id,
      newData: { name: sector.name, slug: sector.slug },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, sector, 'Secteur créé');
  });

  /**
   * PUT /sectors/:id
   * Update sector (admin)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const sector = await this.prisma.sector.findUnique({ where: { id } });
    if (!sector) {
      throw ApiError.notFound('Secteur non trouvé');
    }

    // Check slug uniqueness if changed
    if (data.slug && data.slug !== sector.slug) {
      const existing = await this.prisma.sector.findUnique({ where: { slug: data.slug } });
      if (existing) {
        throw ApiError.conflict('Ce slug est déjà utilisé');
      }
    }

    const updated = await this.prisma.sector.update({
      where: { id },
      data,
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'SECTOR_UPDATED',
      entity: 'Sector',
      entityId: id,
      oldData: { name: sector.name, isActive: sector.isActive },
      newData: { name: updated.name, isActive: updated.isActive },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Secteur mis à jour');
  });

  /**
   * DELETE /sectors/:id
   * Delete sector (admin)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const sector = await this.prisma.sector.findUnique({
      where: { id },
      include: { _count: { select: { startups: true } } },
    });

    if (!sector) {
      throw ApiError.notFound('Secteur non trouvé');
    }

    if (sector._count.startups > 0) {
      throw ApiError.badRequest('Impossible de supprimer un secteur utilisé par des startups');
    }

    await this.prisma.sector.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'SECTOR_DELETED',
      entity: 'Sector',
      entityId: id,
      oldData: { name: sector.name },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });
}

export const sectorController = new SectorController();