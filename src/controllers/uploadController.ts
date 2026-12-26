/**
 * Upload Controller
 * Handles file and image uploads
 */

import multer from 'multer';
import { Response } from 'express';
import { config } from '@/config';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';
import { storageService } from '@/services/storageService';

const extraDocumentTypes = [
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/gif',
  'image/svg+xml',
];

const allowedTypes = new Set([...config.allowedMimeTypes, ...extraDocumentTypes]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxFileSize },
  fileFilter: (_req, file, cb) => {
    if (allowedTypes.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(ApiError.badRequest(`Type de fichier non autorisé (${file.mimetype})`));
    }
  },
});

export class UploadController extends BaseController {
  /**
   * POST /uploads
   * Upload a single file or image
   */
  uploadSingle = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      throw ApiError.badRequest('Aucun fichier fourni');
    }

    const upload = await storageService.upload({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    try {
      await this.prisma.auditLog.create({
        data: {
          userId: req.user?.id,
          action: 'FILE_UPLOADED',
          entity: 'Upload',
          entityId: upload.storagePath,
          newData: {
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            size: req.file.size,
            url: upload.url,
            storagePath: upload.storagePath,
            bucket: upload.bucket,
          },
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        },
      });
    } catch (error) {
      try {
        await storageService.remove(upload.storagePath);
      } catch (cleanupError) {
        console.error('Failed to remove orphaned Supabase upload:', cleanupError);
      }
      throw error;
    }

    this.created(
      res,
      {
        url: upload.url,
        filename: upload.filename,
        storagePath: upload.storagePath,
        bucket: upload.bucket,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      },
      'Fichier téléversé avec succès'
    );
  });
}

export const uploadController = new UploadController();

