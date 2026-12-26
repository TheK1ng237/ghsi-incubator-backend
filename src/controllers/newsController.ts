/**
 * News Controller
 * Handles news/articles management
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class NewsController extends BaseController {
  /**
   * GET /news
   * List news with pagination and filters
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { type, isPublished, search, authorId } = req.query;

    const where: Record<string, any> = {};
    if (type) where.type = type;
    if (isPublished !== undefined) where.isPublished = isPublished === 'true';
    if (authorId) where.authorId = authorId;
    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { excerpt: { contains: search as string, mode: 'insensitive' } },
        { content: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    // Non-admin users only see published news
    if (!['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      where.isPublished = true;
      where.publishedAt = { lte: new Date() };
    }

    const result = await this.paginate(this.prisma.news, pagination, where, {
      author: { select: { id: true, firstName: true, lastName: true, avatar: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /news/published
   * Get published news (public)
   */
  getPublished = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { type, limit } = req.query;

    const where: Record<string, any> = {
      isPublished: true,
      publishedAt: { lte: new Date() },
    };
    if (type) where.type = type;

    const take = limit ? parseInt(limit as string) : undefined;

    const result = await this.paginate(this.prisma.news, pagination, where, {
      author: { select: { id: true, firstName: true, lastName: true, avatar: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /news/:id
   * Get news by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const news = await this.prisma.news.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatar: true, email: true } },
      },
    });

    if (!news) {
      throw ApiError.notFound('Article non trouvé');
    }

    // Check access for unpublished
    if (!news.isPublished && !['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      throw ApiError.notFound('Article non trouvé');
    }

    this.success(res, news);
  });

  /**
   * GET /news/slug/:slug
   * Get news by slug
   */
  getBySlug = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { slug } = req.params;

    const news = await this.prisma.news.findUnique({
      where: { slug },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
    });

    if (!news) {
      throw ApiError.notFound('Article non trouvé');
    }

    if (!news.isPublished && !['ADMIN', 'MANAGER'].includes(req.user!.role)) {
      throw ApiError.notFound('Article non trouvé');
    }

    this.success(res, news);
  });

  /**
   * POST /news
   * Create news (admin/manager)
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Check slug uniqueness
    const existing = await this.prisma.news.findUnique({ where: { slug: data.slug } });
    if (existing) {
      throw ApiError.conflict('Ce slug est déjà utilisé');
    }

    const news = await this.prisma.news.create({
      data: {
        ...data,
        authorId: req.user!.id,
        publishedAt: data.isPublished ? new Date() : null,
      },
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'NEWS_CREATED',
      entity: 'News',
      entityId: news.id,
      newData: { title: news.title, type: news.type, isPublished: news.isPublished },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, news, 'Article créé');
  });

  /**
   * PUT /news/:id
   * Update news (admin/manager or author)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const news = await this.prisma.news.findUnique({ where: { id } });
    if (!news) {
      throw ApiError.notFound('Article non trouvé');
    }

    // Check permission
    const isAuthor = news.authorId === req.user!.id;
    const isAdmin = ['ADMIN', 'MANAGER'].includes(req.user!.role);

    if (!isAuthor && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    // Authors can't change published status
    if (isAuthor && !isAdmin && data.isPublished !== undefined) {
      delete data.isPublished;
    }

    // Check slug uniqueness if changed
    if (data.slug && data.slug !== news.slug) {
      const existing = await this.prisma.news.findUnique({ where: { slug: data.slug } });
      if (existing) {
        throw ApiError.conflict('Ce slug est déjà utilisé');
      }
    }

    // Set publishedAt when publishing
    if (data.isPublished && !news.isPublished) {
      data.publishedAt = new Date();
    }

    const updated = await this.prisma.news.update({
      where: { id },
      data,
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'NEWS_UPDATED',
      entity: 'News',
      entityId: id,
      oldData: { title: news.title, isPublished: news.isPublished },
      newData: { title: updated.title, isPublished: updated.isPublished },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Article mis à jour');
  });

  /**
   * DELETE /news/:id
   * Delete news (admin or author)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const news = await this.prisma.news.findUnique({ where: { id } });
    if (!news) {
      throw ApiError.notFound('Article non trouvé');
    }

    const isAuthor = news.authorId === req.user!.id;
    const isAdmin = ['ADMIN'].includes(req.user!.role);

    if (!isAuthor && !isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    await this.prisma.news.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'NEWS_DELETED',
      entity: 'News',
      entityId: id,
      oldData: { title: news.title },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  /**
   * GET /news/types/list
   * Get available news types
   */
  getTypes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const types = [
      { value: 'ANNOUNCEMENT', label: 'Annonce' },
      { value: 'SUCCESS_STORY', label: 'Success Story' },
      { value: 'EVENT_RECAP', label: 'Récapitulatif d\'événement' },
      { value: 'PARTNER_NEWS', label: 'Actualité partenaire' },
      { value: 'INDUSTRY_INSIGHT', label: 'Insight secteur' },
    ];

    this.success(res, types);
  });
}

export const newsController = new NewsController();