/**
 * Authentication Controller
 * Handles login, register, token refresh, password reset
 */

import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@/config/prisma';
import { config } from '@/config';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { generateTokens, verifyRefreshToken } from '@/middleware/auth';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { schemas } from '@/middleware/validation';
import { emailService } from '@/services/emailService';

export class AuthController extends BaseController {
  /**
   * POST /auth/register
   * Register a new user
   */
  register = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = req.body;

    // Check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw ApiError.conflict('Cet email est déjà utilisé');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 12);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        role: data.role || 'STARTUP_FOUNDER',
        status: 'PENDING_VERIFICATION',
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Store refresh token
    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Create audit log
    await this.createAuditLog({
      userId: user.id,
      action: 'USER_REGISTERED',
      entity: 'User',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(res, {
      user,
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 minutes
    }, 'Inscription réussie. Veuillez vérifier votre email.');
  });

  /**
   * POST /auth/login
   * Login user
   */
  login = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { email, password, rememberMe } = req.body;

    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw ApiError.unauthorized('Email ou mot de passe incorrect');
    }

    // Check password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw ApiError.unauthorized('Email ou mot de passe incorrect');
    }

    // Check status
    if (user.status !== 'ACTIVE') {
      if (user.status === 'PENDING_VERIFICATION') {
        throw ApiError.forbidden('Veuillez vérifier votre email avant de vous connecter');
      }
      throw ApiError.forbidden('Compte suspendu ou inactif');
    }

    if (!user.emailVerified) {
      throw ApiError.forbidden('Veuillez vérifier votre email');
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Store refresh token
    const expiresIn = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + expiresIn),
      },
    });

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Create audit log
    await this.createAuditLog({
      userId: user.id,
      action: 'USER_LOGIN',
      entity: 'User',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    // Return user data (without password)
    const { passwordHash: _, ...userData } = user;

    this.success(res, {
      user: userData,
      accessToken,
      refreshToken,
      expiresIn: 900,
    }, 'Connexion réussie');
  });

  /**
   * POST /auth/refresh
   * Refresh access token
   */
  refresh = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { refreshToken } = req.body;

    // Verify refresh token
    let decoded: { id: string; type: string };
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized('Refresh token invalide ou expiré');
    }

    // Check if refresh token exists in database
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
    });

    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      throw ApiError.unauthorized('Refresh token invalide ou expiré');
    }

    // Get user
    const user = await this.prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, status: true, emailVerified: true },
    });

    if (!user || user.status !== 'ACTIVE' || !user.emailVerified) {
      throw ApiError.unauthorized('Utilisateur non autorisé');
    }

    // Revoke old refresh token
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    // Generate new tokens
    const tokens = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Store new refresh token
    await this.prisma.refreshToken.create({
      data: {
        token: tokens.refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    this.success(res, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900,
    }, 'Token rafraîchi');
  });

  /**
   * POST /auth/logout
   * Logout user (revoke refresh token)
   */
  logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { revokedAt: new Date() },
      });
    }

    // Also revoke all refresh tokens for this user (optional: only current session)
    if (req.user) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: req.user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      await this.createAuditLog({
        userId: req.user.id,
        action: 'USER_LOGOUT',
        entity: 'User',
        entityId: req.user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    }

    this.success(res, null, 'Déconnexion réussie');
  });

  /**
   * POST /auth/forgot-password
   * Request password reset
   */
  forgotPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { email } = req.body;

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    // Always return success to prevent email enumeration
    if (!user) {
      return this.success(res, null, 'Si cet email existe, un lien de réinitialisation a été envoyé');
    }

    const resetToken = jwt.sign(
      { id: user.id, email: user.email, purpose: 'PASSWORD_RESET' },
      config.jwtSecret,
      { expiresIn: '30m' },
    );
    const resetUrl = `${config.frontendUrl}/fr/reset-password?token=${encodeURIComponent(resetToken)}`;

    try {
      await emailService.sendPasswordResetEmail(user.email, resetUrl);
    } catch (error) {
      console.error('Password reset email failed:', error);
    }

    await this.createAuditLog({
      userId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      entity: 'User',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, null, 'Si cet email existe, un lien de réinitialisation a été envoyé');
  });

  /**
   * POST /auth/reset-password
   * Reset password with token
   */
  resetPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { token, password } = req.body;
    let decoded: { id: string; email: string; purpose?: string };
    try {
      decoded = jwt.verify(token, config.jwtSecret) as typeof decoded;
    } catch {
      throw ApiError.badRequest('Lien de réinitialisation invalide ou expiré');
    }

    if (decoded.purpose !== 'PASSWORD_RESET') {
      throw ApiError.badRequest('Lien de réinitialisation invalide');
    }

    const user = await this.prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || user.email !== decoded.email) {
      throw ApiError.badRequest('Lien de réinitialisation invalide');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });
    await this.prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.createAuditLog({
      userId: user.id,
      action: 'PASSWORD_RESET',
      entity: 'User',
      entityId: user.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, null, 'Mot de passe réinitialisé avec succès');
  });

  /**
   * POST /auth/change-password
   * Change password (authenticated)
   */
  changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user!.id;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw ApiError.notFound('Utilisateur non trouvé');
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      throw ApiError.unauthorized('Mot de passe actuel incorrect');
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    // Revoke all refresh tokens (force re-login)
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.createAuditLog({
      userId,
      action: 'PASSWORD_CHANGED',
      entity: 'User',
      entityId: userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.success(res, null, 'Mot de passe modifié avec succès. Veuillez vous reconnecter.');
  });

  /**
   * GET /auth/me
   * Get current user profile
   */
  me = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.prisma.user.findUnique({
      where: { id: req.user!.id },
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
          select: { id: true, name: true, slug: true, status: true },
        },
        mentorProfile: {
          select: { id: true, title: true, isActive: true },
        },
      },
    });

    if (!user) {
      throw ApiError.notFound('Utilisateur non trouvé');
    }

    this.success(res, user);
  });
}

export const authController = new AuthController();