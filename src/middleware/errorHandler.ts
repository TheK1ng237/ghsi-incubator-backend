/**
 * Error Handling Middleware
 * Centralized error handling for the API
 */

import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { config } from '@/config';

export interface AppError extends Error {
  statusCode?: number;
  status?: string;
  isOperational?: boolean;
  errors?: Array<{ field: string; message: string }>;
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly status: string;
  public readonly isOperational: boolean;
  public readonly errors?: Array<{ field: string; message: string }>;

  constructor(message: string, statusCode: number = 500, errors?: Array<{ field: string; message: string }>) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
    this.isOperational = true;
    this.errors = errors;

    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static badRequest(message: string, errors?: Array<{ field: string; message: string }>) {
    return new ApiError(message, 400, errors);
  }

  static unauthorized(message: string = 'Non authentifié') {
    return new ApiError(message, 401);
  }

  static forbidden(message: string = 'Accès refusé') {
    return new ApiError(message, 403);
  }

  static notFound(message: string = 'Ressource non trouvée') {
    return new ApiError(message, 404);
  }

  static conflict(message: string = 'Conflit de données') {
    return new ApiError(message, 409);
  }

  static tooManyRequests(message: string = 'Trop de requêtes') {
    return new ApiError(message, 429);
  }

  static internal(message: string = 'Erreur interne du serveur') {
    return new ApiError(message, 500);
  }
}

// Handle Zod validation errors
const handleZodError = (err: ZodError): ApiError => {
  const errors = err.errors.map(e => ({
    field: e.path.join('.'),
    message: e.message,
  }));
  return ApiError.badRequest('Erreur de validation', errors);
};

// Handle Prisma errors
const handlePrismaError = (err: Prisma.PrismaClientKnownRequestError): ApiError => {
  switch (err.code) {
    case 'P2002': {
      const target = err.meta?.target as string[] | undefined;
      const field = target?.[0] || 'champ';
      return ApiError.conflict(`Ce ${field} est déjà utilisé`);
    }
    case 'P2025':
      return ApiError.notFound('Enregistrement non trouvé');
    case 'P2003':
      return ApiError.badRequest('Référence invalide : l\'enregistrement lié n\'existe pas');
    default:
      return ApiError.internal('Erreur de base de données');
  }
};

// Handle JWT errors
const handleJwtError = (): ApiError => {
  return ApiError.unauthorized('Token invalide ou expiré');
};

// Send error response in development
const sendErrorDev = (err: AppError, res: Response) => {
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message,
    errors: err.errors,
    stack: err.stack,
  });
};

// Send error response in production
const sendErrorProd = (err: AppError, res: Response) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
    return;
  }

  // Programming or unknown error: don't leak error details
  console.error('ERROR 💥:', err);

  res.status(500).json({
    success: false,
    message: 'Une erreur inattendue s\'est produite',
  });
};

// Global error handler
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let error = { ...err } as AppError;
  error.message = err.message;

  // Log error
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  // Handle specific error types
  if (err instanceof ZodError) {
    error = handleZodError(err);
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    error = handlePrismaError(err);
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    error = handleJwtError();
  } else if (err instanceof ApiError) {
    error = err;
  }

  // Send response based on environment
  if (config.nodeEnv === 'development') {
    sendErrorDev(error, res);
  } else {
    sendErrorProd(error, res);
  }
};

// 404 handler
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} non trouvée`,
  });
};

// Async wrapper to catch errors in async route handlers
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};