/**
 * Partner Controller
 * Handles partner management
 */

import { Response } from 'express';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';

export class PartnerController extends BaseController {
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

    const result = await this.paginate(this.prisma.partner, pagination, where);
    this.paginated(res, result);
  });

  getActive = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const partners = await this.prisma.partner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        websiteUrl: true,
        description: true,
      },
    });

    this.success(res, partners);
  });

  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const partner = await this.prisma.partner.findUnique({
      where: { id: req.params.id },
    });

    if (!partner) {
      throw ApiError.notFound('Partenaire non trouvé');
    }

    this.success(res, partner);
  });

  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    const existing = await this.prisma.partner.findFirst({
      where: { OR: [{ name: data.name }, { slug: data.slug }] },
    });
    if (existing) {
      throw ApiError.conflict('Ce nom ou ce slug est déjà utilisé');
    }

    const partner = await this.prisma.partner.create({ data });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PARTNER_CREATED',
      entity: 'Partner',
      entityId: partner.id,
      newData: { name: partner.name, slug: partner.slug },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, partner, 'Partenaire créé');
  });

  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const partner = await this.prisma.partner.findUnique({ where: { id } });
    if (!partner) {
      throw ApiError.notFound('Partenaire non trouvé');
    }

    if (data.name || data.slug) {
      const existing = await this.prisma.partner.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(data.name ? [{ name: data.name }] : []),
            ...(data.slug ? [{ slug: data.slug }] : []),
          ],
        },
      });
      if (existing) {
        throw ApiError.conflict('Ce nom ou ce slug est déjà utilisé');
      }
    }

    const updated = await this.prisma.partner.update({
      where: { id },
      data,
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PARTNER_UPDATED',
      entity: 'Partner',
      entityId: id,
      oldData: { name: partner.name, isActive: partner.isActive },
      newData: { name: updated.name, isActive: updated.isActive },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Partenaire mis à jour');
  });

  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const partner = await this.prisma.partner.findUnique({ where: { id } });
    if (!partner) {
      throw ApiError.notFound('Partenaire non trouvé');
    }

    await this.prisma.partner.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'PARTNER_DELETED',
      entity: 'Partner',
      entityId: id,
      oldData: { name: partner.name },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });
}

export const partnerController = new PartnerController();
