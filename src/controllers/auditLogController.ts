/**
 * Audit Log Controller
 * Exposes platform-wide audit logs for administrators
 */

import { Response } from 'express';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';

export class AuditLogController extends BaseController {
  /**
   * GET /audit-logs
   * List audit logs with pagination and filters (admin only)
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    if (!pagination.sortBy) {
      pagination.sortBy = 'createdAt';
      pagination.sortOrder = 'desc';
    }

    const { action, entity, userId, search, startDate, endDate } = req.query;

    const where: Record<string, any> = {};
    if (action) where.action = { contains: action as string, mode: 'insensitive' };
    if (entity) where.entity = entity;
    if (userId) where.userId = userId;

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    if (search) {
      where.OR = [
        { action: { contains: search as string, mode: 'insensitive' } },
        { entity: { contains: search as string, mode: 'insensitive' } },
        { entityId: { contains: search as string, mode: 'insensitive' } },
        { ipAddress: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const result = await this.paginate<any>(this.prisma.auditLog, pagination, where);

    const userIds = Array.from(
      new Set(result.data.map((log) => log.userId).filter((id): id is string => Boolean(id)))
    );

    const users = userIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, firstName: true, lastName: true, email: true, role: true },
        })
      : [];

    const userMap = new Map(users.map((u) => [u.id, u]));

    const enriched = result.data.map((log) => ({
      ...log,
      user: log.userId ? userMap.get(log.userId) ?? null : null,
    }));

    this.paginated(res, { data: enriched, meta: result.meta });
  });

  /**
   * GET /audit-logs/stats
   * Get audit log overview statistics (admin only)
   */
  stats = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [total, last24h, byEntity, byAction] = await Promise.all([
      this.prisma.auditLog.count(),
      this.prisma.auditLog.count({ where: { createdAt: { gte: since24h } } }),
      this.prisma.auditLog.groupBy({ by: ['entity'], _count: true }),
      this.prisma.auditLog.groupBy({
        by: ['action'],
        _count: true,
        orderBy: { _count: { action: 'desc' } },
        take: 10,
      }),
    ]);

    this.success(res, {
      total,
      last24h,
      byEntity: byEntity.reduce((acc, e) => ({ ...acc, [e.entity]: e._count }), {}),
      topActions: byAction.map((a) => ({ action: a.action, count: a._count })),
    });
  });

  /**
   * GET /audit-logs/:id
   * Get single audit log detail (admin only)
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const log = await this.prisma.auditLog.findUnique({ where: { id } });
    if (!log) {
      throw ApiError.notFound('Log introuvable');
    }

    const user = log.userId
      ? await this.prisma.user.findUnique({
          where: { id: log.userId },
          select: { id: true, firstName: true, lastName: true, email: true, role: true },
        })
      : null;

    this.success(res, { ...log, user });
  });
}

export const auditLogController = new AuditLogController();

