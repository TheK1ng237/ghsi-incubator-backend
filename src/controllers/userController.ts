/**
 * User Controller
 * Handles user management (admin/manager)
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';

export class UserController extends BaseController {
  /**
   * GET /users
   * List all users with pagination and filters
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { role, status, search } = req.query;

    const where: Record<string, any> = {};
    if (role) where.role = role;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const result = await this.paginate(this.prisma.user, pagination, where, {
      startup: { select: { id: true, name: true, status: true } },
      mentorProfile: { select: { id: true, title: true, isActive: true } },
    });

    this.paginated(res, result);
  });

  /**
   * GET /users/:id
   * Get user by ID
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        startup: {
          select: { id: true, name: true, slug: true, status: true, stage: true },
        },
        mentorProfile: true,
        _count: {
          select: {
            applications: true,
            mentorships: true,
            eventRegistrations: true,
          },
        },
      },
    });

    if (!user) {
      throw ApiError.notFound('Utilisateur non trouvé');
    }

    this.success(res, user);
  });

  /**
   * PUT /users/:id
   * Update user (admin/manager)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw ApiError.notFound('Utilisateur non trouvé');
    }

    if (req.user!.role === 'MANAGER') {
      if (data.role !== undefined) {
        throw ApiError.forbidden('Un gestionnaire ne peut pas modifier les rôles');
      }
      if (user.role === 'ADMIN') {
        throw ApiError.forbidden('Un gestionnaire ne peut pas modifier un compte administrateur');
      }
    }

    // Prevent self-demotion
    if (req.user!.id === id && data.role && data.role !== user.role) {
      throw ApiError.forbidden('Vous ne pouvez pas modifier votre propre rôle');
    }

    if (data.status === 'ACTIVE') {
      data.emailVerified = true;
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        role: true,
        status: true,
        emailVerified: true,
        updatedAt: true,
      },
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'USER_UPDATED',
      entity: 'User',
      entityId: id,
      oldData: { role: user.role, status: user.status },
      newData: { role: updated.role, status: updated.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Utilisateur mis à jour');
  });

  /**
   * DELETE /users/:id
   * Delete user (admin only)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    if (req.user!.id === id) {
      throw ApiError.forbidden('Vous ne pouvez pas supprimer votre propre compte');
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw ApiError.notFound('Utilisateur non trouvé');
    }

    await this.prisma.user.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'USER_DELETED',
      entity: 'User',
      entityId: id,
      oldData: { email: user.email, role: user.role },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  /**
   * GET /users/stats/overview
   * Get user statistics
   */
  stats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const [total, byRole, byStatus, recent] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.groupBy({ by: ['role'], _count: true }),
      this.prisma.user.groupBy({ by: ['status'], _count: true }),
      this.prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true, createdAt: true },
      }),
    ]);

    this.success(res, {
      total,
      byRole: byRole.reduce((acc, r) => ({ ...acc, [r.role]: r._count }), {}),
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
      recent,
    });
  });
}

export const userController = new UserController();