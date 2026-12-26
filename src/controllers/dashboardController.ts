/**
 * Dashboard Controller
 * Handles analytics and dashboard data
 */

import { Response } from 'express';
import { prisma } from '@/config/prisma';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';

export class DashboardController extends BaseController {
  /**
   * GET /dashboard/overview
   * Get overview statistics for dashboard
   */
  overview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const isAdmin = ['ADMIN', 'MANAGER'].includes(req.user!.role);

    if (isAdmin) {
      // Admin/Manager overview
      const [
        totalUsers,
        totalStartups,
        totalPrograms,
        totalApplications,
        totalEvents,
        totalMentorships,
        recentUsers,
        recentStartups,
        recentApplications,
        usersByRole,
        startupsByStatus,
        applicationsByStatus,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.startup.count(),
        prisma.program.count(),
        prisma.application.count(),
        prisma.event.count(),
        prisma.mentorship.count(),
        prisma.user.findMany({ take: 5, orderBy: { createdAt: 'desc' }, select: { id: true, firstName: true, lastName: true, email: true, role: true, status: true, createdAt: true } }),
        prisma.startup.findMany({ take: 5, orderBy: { createdAt: 'desc' }, select: { id: true, name: true, status: true, stage: true, createdAt: true } }),
        prisma.application.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { startup: { select: { name: true } }, program: { select: { name: true } } } }),
        prisma.user.groupBy({ by: ['role'], _count: true }),
        prisma.startup.groupBy({ by: ['status'], _count: true }),
        prisma.application.groupBy({ by: ['status'], _count: true }),
      ]);

      this.success(res, {
        totals: { totalUsers, totalStartups, totalPrograms, totalApplications, totalEvents, totalMentorships },
        recent: { users: recentUsers, startups: recentStartups, applications: recentApplications },
        charts: {
          usersByRole: usersByRole.reduce((acc, r) => ({ ...acc, [r.role]: r._count }), {}),
          startupsByStatus: startupsByStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
          applicationsByStatus: applicationsByStatus.reduce((acc, a) => ({ ...acc, [a.status]: a._count }), {}),
        },
      });
    } else if (req.user!.role === 'STARTUP_FOUNDER') {
      // Founder overview
      const startup = await prisma.startup.findUnique({
        where: { founderId: req.user!.id },
        include: {
          _count: { select: { teamMembers: true, applications: true, documents: true, metrics: true } },
          applications: { include: { program: { select: { name: true, type: true } } } },
        },
      });

      const [mentorships, eventRegistrations, unreadNotifications] = await Promise.all([
        prisma.mentorship.count({ where: { menteeId: req.user!.id } }),
        prisma.eventRegistration.count({ where: { userId: req.user!.id } }),
        prisma.notification.count({ where: { userId: req.user!.id, isRead: false } }),
      ]);

      this.success(res, {
        startup,
        stats: { mentorships, eventRegistrations, unreadNotifications },
      });
    } else if (req.user!.role === 'MENTOR') {
      // Mentor overview
      const mentorProfile = await prisma.mentorProfile.findUnique({
        where: { userId: req.user!.id },
        include: {
          _count: { select: { mentorships: true, programMentors: true } },
          mentorships: { where: { status: 'ACTIVE' }, include: { mentee: { select: { id: true, firstName: true, lastName: true, startup: { select: { name: true } } } } } },
        },
      });

      const [programMentorships, unreadNotifications] = await Promise.all([
        prisma.programMentor.count({ where: { mentorId: mentorProfile?.id || '' } }),
        prisma.notification.count({ where: { userId: req.user!.id, isRead: false } }),
      ]);

      this.success(res, {
        mentorProfile,
        stats: { programMentorships, unreadNotifications },
      });
    } else {
      // Other roles - basic stats
      const [totalStartups, totalPrograms, totalEvents] = await Promise.all([
        prisma.startup.count({ where: { status: { in: ['ACCEPTED', 'ACTIVE', 'GRADUATED'] } } }),
        prisma.program.count({ where: { status: { in: ['OPEN_FOR_APPLICATIONS', 'IN_PROGRESS'] } } }),
        prisma.event.count({ where: { startDate: { gte: new Date() }, status: { in: ['PUBLISHED', 'REGISTRATION_OPEN'] } } }),
      ]);

      this.success(res, {
        totals: { totalStartups, totalPrograms, totalEvents },
      });
    }
  });

  /**
   * GET /dashboard/startups/metrics
   * Get startup metrics for charts
   */
  startupMetrics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { startupId, period = '6months' } = req.query;

    let where: Record<string, any> = {};
    if (startupId) {
      where.startupId = startupId;
    } else if (req.user!.role === 'STARTUP_FOUNDER') {
      const startup = await prisma.startup.findUnique({ where: { founderId: req.user!.id } });
      if (startup) where.startupId = startup.id;
    }

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    switch (period) {
      case '1month': startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1); break;
      case '3months': startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1); break;
      case '6months': startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1); break;
      case '1year': startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1); break;
      default: startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    }

    where.recordedAt = { gte: startDate };

    const metrics = await prisma.metric.findMany({
      where,
      orderBy: { recordedAt: 'asc' },
      include: { startup: { select: { id: true, name: true } } },
    });

    // Group by name for charting
    const grouped = metrics.reduce((acc, m) => {
      if (!acc[m.name]) acc[m.name] = [];
      acc[m.name].push({ value: m.value, unit: m.unit, period: m.period, date: m.recordedAt });
      return acc;
    }, {} as Record<string, Array<{ value: number; unit: string; period: string; date: Date }>>);

    this.success(res, grouped);
  });

  /**
   * GET /dashboard/programs/stats
   * Get program statistics
   */
  programStats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const isAdmin = ['ADMIN', 'MANAGER'].includes(req.user!.role);

    if (!isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    const [total, byType, byStatus, applicationsByProgram, recentPrograms] = await Promise.all([
      prisma.program.count(),
      prisma.program.groupBy({ by: ['type'], _count: true }),
      prisma.program.groupBy({ by: ['status'], _count: true }),
      prisma.application.groupBy({ by: ['programId'], _count: true }),
      prisma.program.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { _count: { select: { applications: true } } } }),
    ]);

    // Get program names for applicationsByProgram
    const programIds = applicationsByProgram.map(a => a.programId);
    const programs = await prisma.program.findMany({
      where: { id: { in: programIds } },
      select: { id: true, name: true },
    });

    this.success(res, {
      total,
      byType: byType.reduce((acc, t) => ({ ...acc, [t.type]: t._count }), {}),
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
      applicationsByProgram: applicationsByProgram.map(a => ({
        program: programs.find(p => p.id === a.programId)?.name || a.programId,
        count: a._count,
      })),
      recentPrograms,
    });
  });

  /**
   * GET /dashboard/events/stats
   * Get event statistics
   */
  eventStats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const isAdmin = ['ADMIN', 'MANAGER'].includes(req.user!.role);

    if (!isAdmin) {
      throw ApiError.forbidden('Accès refusé');
    }

    const [total, byType, byStatus, registrationsByEvent, upcomingEvents] = await Promise.all([
      prisma.event.count(),
      prisma.event.groupBy({ by: ['type'], _count: true }),
      prisma.event.groupBy({ by: ['status'], _count: true }),
      prisma.eventRegistration.groupBy({ by: ['eventId'], _count: true }),
      prisma.event.findMany({
        where: { startDate: { gte: new Date() } },
        take: 5,
        orderBy: { startDate: 'asc' },
        include: { _count: { select: { registrations: true } } },
      }),
    ]);

    const eventIds = registrationsByEvent.map(r => r.eventId);
    const events = await prisma.event.findMany({
      where: { id: { in: eventIds } },
      select: { id: true, title: true },
    });

    this.success(res, {
      total,
      byType: byType.reduce((acc, t) => ({ ...acc, [t.type]: t._count }), {}),
      byStatus: byStatus.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {}),
      registrationsByEvent: registrationsByEvent.map(r => ({
        event: events.find(e => e.id === r.eventId)?.title || r.eventId,
        count: r._count,
      })),
      upcomingEvents,
    });
  });
}

export const dashboardController = new DashboardController();