/**
 * Contact Controller
 * Handles contact form submissions
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';
import { emailService } from '@/services/emailService';

export class ContactController extends BaseController {
  /**
   * POST /contacts
   * Submit contact form (public)
   */
  create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    const contact = await this.prisma.contact.create({
      data,
    });

    try {
      await emailService.sendContactNotification(contact);
    } catch (error) {
      console.error('Failed to send contact notification email:', error);
      throw ApiError.internal('Message enregistré, mais la notification email a échoué');
    }

    await this.createAuditLog({
      userId: req.user?.id,
      action: 'CONTACT_CREATED',
      entity: 'Contact',
      entityId: contact.id,
      newData: { email: contact.email, subject: contact.subject },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, contact, 'Message envoyé avec succès. Nous vous répondrons dans les plus brefs délais.');
  });

  /**
   * GET /contacts
   * List contacts (admin/manager)
   */
  list = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const pagination = this.getPaginationParams(req.query);
    const { status, search } = req.query;

    const where: Record<string, any> = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
        { subject: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const result = await this.paginate(this.prisma.contact, pagination, where);

    this.paginated(res, result);
  });

  /**
   * GET /contacts/:id
   * Get contact by ID (admin/manager)
   */
  getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const contact = await this.prisma.contact.findUnique({ where: { id } });

    if (!contact) {
      throw ApiError.notFound('Message non trouvé');
    }

    this.success(res, contact);
  });

  /**
   * PUT /contacts/:id
   * Update contact status (admin/manager)
   */
  update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const data = req.body;

    const contact = await this.prisma.contact.findUnique({ where: { id } });
    if (!contact) {
      throw ApiError.notFound('Message non trouvé');
    }

    const updated = await this.prisma.contact.update({
      where: { id },
      data,
    });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'CONTACT_UPDATED',
      entity: 'Contact',
      entityId: id,
      oldData: { status: contact.status },
      newData: { status: updated.status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, updated, 'Message mis à jour');
  });

  /**
   * DELETE /contacts/:id
   * Delete contact (admin)
   */
  delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    const contact = await this.prisma.contact.findUnique({ where: { id } });
    if (!contact) {
      throw ApiError.notFound('Message non trouvé');
    }

    await this.prisma.contact.delete({ where: { id } });

    await this.createAuditLog({
      userId: req.user!.id,
      action: 'CONTACT_DELETED',
      entity: 'Contact',
      entityId: id,
      oldData: { email: contact.email, subject: contact.subject },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.noContent(res);
  });

  /**
   * GET /contacts/stats/overview
   * Get contact statistics (admin/manager)
   */
  stats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const [total, byStatus, unread] = await Promise.all([
      this.prisma.contact.count(),
      this.prisma.contact.groupBy({ by: ['status'], _count: true }),
      this.prisma.contact.count({ where: { status: 'NEW' } }),
    ]);

    this.success(res, {
      total,
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
      unread,
    });
  });
}

export const contactController = new ContactController();