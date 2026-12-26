/**
 * Base Controller
 * Common controller functionality and response helpers
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export class BaseController {
  protected prisma = prisma;

  /**
   * Send success response
   */
  protected success<T>(res: Response, data: T, message: string = 'Opération réussie', statusCode: number = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Send paginated response
   */
  protected paginated<T>(res: Response, result: PaginatedResult<T>, message: string = 'Opération réussie') {
    return res.json({
      success: true,
      message,
      data: result.data,
      meta: result.meta,
    });
  }

  /**
   * Send created response
   */
  protected created<T>(res: Response, data: T, message: string = 'Créé avec succès') {
    return this.success(res, data, message, 201);
  }

  /**
   * Send no content response
   */
  protected noContent(res: Response) {
    return res.status(204).send();
  }

  /**
   * Parse pagination params from query
   */
  protected getPaginationParams(query: Record<string, any>): PaginationParams {
    const page = Math.max(1, parseInt(query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit as string) || 10));
    const sortBy = query.sortBy as string | undefined;
    const sortOrder = (query.sortOrder as 'asc' | 'desc') || 'desc';

    return { page, limit, sortBy, sortOrder };
  }

  /**
   * Build Prisma orderBy from pagination params
   */
  protected buildOrderBy(sortBy?: string, sortOrder: 'asc' | 'desc' = 'desc'): Record<string, 'asc' | 'desc'> | undefined {
    if (!sortBy) return undefined;
    return { [sortBy]: sortOrder };
  }

  /**
   * Build Prisma where clause from filters
   */
  protected buildWhere(filters: Record<string, any>, allowedFields: string[]): Record<string, any> {
    const where: Record<string, any> = {};

    for (const [key, value] of Object.entries(filters)) {
      if (allowedFields.includes(key) && value !== undefined && value !== '') {
        // Handle special operators
        if (key.endsWith('_gte')) {
          const field = key.replace('_gte', '');
          where[field] = { ...where[field], gte: value };
        } else if (key.endsWith('_lte')) {
          const field = key.replace('_lte', '');
          where[field] = { ...where[field], lte: value };
        } else if (key.endsWith('_contains')) {
          const field = key.replace('_contains', '');
          where[field] = { contains: value, mode: 'insensitive' };
        } else if (key.endsWith('_in')) {
          const field = key.replace('_in', '');
          where[field] = { in: Array.isArray(value) ? value : value.split(',') };
        } else {
          where[key] = value;
        }
      }
    }

    return where;
  }

  /**
   * Execute paginated query
   */
  protected async paginate<T>(
    model: any,
    params: PaginationParams,
    where: Record<string, any> = {},
    include?: Record<string, any>
  ): Promise<PaginatedResult<T>> {
    const { page, limit, sortBy, sortOrder } = params;
    const skip = (page - 1) * limit;
    const orderBy = this.buildOrderBy(sortBy, sortOrder);

    const [data, total] = await Promise.all([
      model.findMany({
        where,
        include,
        orderBy,
        skip,
        take: limit,
      }),
      model.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Create audit log entry
   */
  protected async createAuditLog(data: {
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    oldData?: Record<string, any>;
    newData?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
  }) {
    try {
      await this.prisma.auditLog.create({ data });
    } catch (error) {
      console.error('Failed to create audit log:', error);
    }
  }
}