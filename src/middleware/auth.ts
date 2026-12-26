/**
 * Authentication Middleware
 * JWT verification and role-based access control
 */

import { Request, Response, NextFunction } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '@/config';
import { prisma } from '@/config/prisma';
import { ApiError } from '@/middleware/errorHandler';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    status: string;
  };
  token?: string;
}

// Verify access token
export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Token d\'accès requis');
    }

    const token = authHeader.split(' ')[1];
    req.token = token;

    // Verify token
    const decoded = jwt.verify(token, config.jwtSecret) as {
      id: string;
      email: string;
      role: string;
    };

    // Check if user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
      },
    });

    if (!user) {
      throw ApiError.unauthorized('Utilisateur non trouvé');
    }

    if (user.status !== 'ACTIVE') {
      throw ApiError.forbidden('Compte non actif ou suspendu');
    }

    if (!user.emailVerified) {
      throw ApiError.forbidden('Veuillez vérifier votre email');
    }

    // Attach user to request
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return next(ApiError.unauthorized('Token expiré'));
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return next(ApiError.unauthorized('Token invalide'));
    }
    next(error);
  }
};

// Optional authentication (doesn't throw if no token)
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwtSecret) as {
      id: string;
      email: string;
      role: string;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
      },
    });

    if (user && user.status === 'ACTIVE' && user.emailVerified) {
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
      };
    }

    next();
  } catch {
    // Ignore errors, continue without auth
    next();
  }
};

// Role-based access control
export const authorize = (...allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentification requise'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('Accès refusé : permissions insuffisantes'));
    }

    next();
  };
};

// Resource ownership check
export const authorizeOwner = (getResourceUserId: (req: AuthenticatedRequest) => Promise<string> | string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentification requise'));
    }

    // Admins and managers can access everything
    if (['ADMIN', 'MANAGER'].includes(req.user.role)) {
      return next();
    }

    try {
      const resourceUserId = await getResourceUserId(req);
      if (resourceUserId !== req.user.id) {
        return next(ApiError.forbidden('Accès refusé : vous n\'êtes pas le propriétaire de cette ressource'));
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};

// Generate tokens
export const generateTokens = (user: { id: string; email: string; role: string }) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'] }
  );

  const refreshToken = jwt.sign(
    { id: user.id, type: 'refresh' },
    config.jwtRefreshSecret,
    { expiresIn: config.jwtRefreshExpiresIn as SignOptions['expiresIn'] }
  );

  return { accessToken, refreshToken };
};

// Verify refresh token
export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, config.jwtRefreshSecret) as { id: string; type: string };
};

// Decode token without verification (for debugging)
export const decodeToken = (token: string) => {
  return jwt.decode(token);
};