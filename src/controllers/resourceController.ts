/**
 * Resource Controller
 * Handles resources (documents, templates, guides, etc.)
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class ResourceController extends BaseController {
  /**
   * GET /resources
   * List resources with pagination and filters
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { type, isPublic, search, authorId, tags } = req.query;

    const where: Record<string, any> = {};
    if (type) where.type = type;
    if (isPublic !== undefined) where.isPublic = isPublic === 'true';
    if (authorId) where.authorId = authorId;
    if (tags) where.tags = { hasSome: (tags as string).split(',') };
    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    // Non-admin users only see public resources
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      where.isPublic = true;
    }

    const result = await this.paginate(this.prisma.resource, pagination, where, {
      author: { select: { id: true, firstName: true, lastName: true, avatar: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /resources/public
   * Get public resources (public)
   */
  getPublic = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { type, tags } = req.query;

    const where: Record<string, any> = { isPublic: true };
    if (type) where.type = type;
    if (tags) where.tags = { hasSome: (tags as string).split(',') };

    const result = await this.paginate(this.prisma.resource, pagination, where, {
      author: { select: { id: true, firstName: true, lastName: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /resources/:id
   * Get resource by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const resource = await this.prisma.resource.findUnique({
      where: { id },
      include: { author: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
    });

    if (!resource) {
      throw ApiError.notFound('Ressource non trouvée');
    }

    if (!resource.isPublic && !['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      throw ApiError.notFound('Ressource non trouvée');
    }

    this.success(res, resource);
  });

  /**
   * POST /resources/:id/download
   * Track download and return resource URL
   */
  download = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const resource = await this.prisma.resource.findUnique({ where: { id } });
    if (!resource) {
      throw ApiError.notFound('Ressource non trouvée');
    }

    if (!resource.isPublic && !['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      throw ApiError.forbidden('Accès refusé');
    }

    // Increment download count
    await this.prisma.resource.update({
      where: { id },
      data: { downloadCount: { increment: 1 } },
    });

    this.success(res, { url: resource.url }, 'Téléchargement autorisé');
  });

  /**
   * POST /resources
   * Create resource (admin/manager)
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Check slug uniqueness
    const existing = await this.prisma.resource.findUnique({ where: { slug: data.slug } });
    if (existing) {
      throw ApiError.conflict('Ce slug est déjà utilisé');
    }

    const resource = await this.prisma.resource.create({
      data: { ...data, authorId: req.user!.id },
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'RESOURCE_CREATED',
      entity: 'Resource',
      entityId: resource.id,
      newData: { title: resource.title, type: resource.type },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, resource, 'Ressource créée');
  });

  /**
   * PUT /resources/:id
   * Update resource (admin/manager or author)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const resource = await this.prisma.resource.findUnique({ where: { id } });
    if (!resource) {
      throw ApiError.notFound('Ressource non trouvée');
    }

    const isAuthor = resource.authorId === req.user!.id;
    const isAdmin = ['ADMIN', 'MANAGER'].includes(req.user!.role);

    if (!isAuthor && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    // Check slug uniqueness if changed
    if (data.slug && data.slug !== resource.slug) {
      const existing = await this.prisma.resource.findUnique({ where: { slug: data.slug } });
      if (existing) {
        throw ApiError.conflict('Ce slug est déjà utilisé');
      }
    }

    const updated = await this.prisma.resource.update({
      where: { id },
      data,
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'RESOURCE_UPDATED',
      entity: 'Resource',
      entityId: id,
      oldData: { title: resource.title, isPublic: resource.isPublic },
      newData: { title: updated.title, isPublic: updated.isPublic },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Ressource mise à jour');
  });

  /**
   * DELETE /resources/:id
   * Delete resource (admin or author)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const resource = await this.prisma.resource.findUnique({ where: { id } });
    if (!resource) {
      throw ApiError.notFound('Ressource non trouvée');
    }

    const isAuthor = resource.authorId === req.user!.id;
    const isAdmin = ['ADMIN'].includes(req.user!.role);

    if (!isAuthor && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    await this.prisma.resource.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'RESOURCE_DELETED',
      entity: 'Resource',
      entityId: id,
      oldData: { title: resource.title },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  /**
   * GET /resources/types/list
   * Get available resource types
   */
  getTypes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const types = [
      { value: 'DOCUMENT', label: 'Document' },
      { value: 'TEMPLATE', label: 'Modèle' },
      { value: 'GUIDE', label: 'Guide' },
      { value: 'VIDEO', label: 'Vidéo' },
      { value: 'TOOL', label: 'Outil' },
      { value: 'CASE_STUDY', label: 'Étude de cas' },
    ];

    this.success(res, types);
  });
}

export const resourceController = new ResourceController();