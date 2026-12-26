/**
 * Upload Controller
 * Handles file and image uploads
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { Response } from 'express';
import { config } from '@/config';
import { asyncHandler, ApiError } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { BaseController } from '@/controllers/baseController';

const resolvedUploadDir = path.resolve(process.cwd(), config.uploadDir);
if (!fs.existsSync(resolvedUploadDir)) {
  fs.mkdirSync(resolvedUploadDir, { recursive: true });
}

const extraDocumentTypes = [
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/gif',
  'image/svg+xml',
];

const allowedTypes = new Set([...config.allowedMimeTypes, ...extraDocumentTypes]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, resolvedUploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '';
    const safeExt = /^[a-z0-9.]{1,10}$/.test(ext) ? ext : '';
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
    cb(null, unique);
  },
});

export const uploadMiddleware = multer({
  storage,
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

    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = host ? `${protocol}://${host}` : config.appUrl;
    const url = `${baseUrl}/uploads/${req.file.filename}`;

    await this.createAuditLog({
      userId: req.user?.id,
      action: 'FILE_UPLOADED',
      entity: 'Upload',
      entityId: req.file.filename,
      newData: {
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        url,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    this.created(
      res,
      {
        url,
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      },
      'Fichier téléversé avec succès'
    );
  });
}

export const uploadController = new UploadController();

