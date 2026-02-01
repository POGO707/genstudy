/**
 * File Upload Middleware
 * 
 * - Multer configuration
 * - File type validation
 * - File size limits
 * - Image processing
 */

import multer from 'multer';
import type { Request, Response, NextFunction } from 'express';
import { config, allowedImageTypes, maxFileSizeBytes } from '../config/index.js';
import { logger, createModuleLogger } from '../utils/logger.js';
import {
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
  BadRequestError,
} from '../utils/errors.js';

const uploadLogger = createModuleLogger('upload');

// ============================================
// Multer Configuration
// ============================================

// Memory storage (for processing before upload to cloud)
const storage = multer.memoryStorage();

// File filter for images
const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
): void => {
  uploadLogger.debug('File upload attempt', {
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
  });

  // Check MIME type
  if (!allowedImageTypes.includes(file.mimetype)) {
    uploadLogger.warn('Rejected file: invalid type', {
      mimetype: file.mimetype,
      allowed: allowedImageTypes,
    });
    callback(
      new UnsupportedMediaTypeError(
        `Invalid file type: ${file.mimetype}. Allowed types: ${allowedImageTypes.join(', ')}`
      )
    );
    return;
  }

  // Validate file extension
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
  
  if (!allowedExtensions.includes(ext)) {
    uploadLogger.warn('Rejected file: invalid extension', { ext });
    callback(
      new UnsupportedMediaTypeError(
        `Invalid file extension: ${ext}. Allowed: ${allowedExtensions.join(', ')}`
      )
    );
    return;
  }

  callback(null, true);
};

// Create multer upload instance
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSizeBytes,
    files: 1, // Only allow single file uploads
    fields: 10, // Max number of non-file fields
    fieldSize: 1024 * 1024, // 1MB max field size
  },
});

// ============================================
// Upload Error Handler
// ============================================

export const handleUploadError = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (err instanceof multer.MulterError) {
    uploadLogger.error('Multer error:', err);

    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        next(
          new PayloadTooLargeError(
            `File too large. Maximum size is ${config.MAX_FILE_SIZE_MB}MB`
          )
        );
        return;

      case 'LIMIT_FILE_COUNT':
        next(new BadRequestError('Too many files. Only one file allowed'));
        return;

      case 'LIMIT_FIELD_KEY':
        next(new BadRequestError('Field name too long'));
        return;

      case 'LIMIT_FIELD_VALUE':
        next(new BadRequestError('Field value too long'));
        return;

      case 'LIMIT_FIELD_COUNT':
        next(new BadRequestError('Too many fields'));
        return;

      case 'LIMIT_UNEXPECTED_FILE':
        next(new BadRequestError(`Unexpected field: ${err.field}`));
        return;

      default:
        next(new BadRequestError(`Upload error: ${err.message}`));
        return;
    }
  }

  // Pass other errors to next handler
  next(err);
};

// ============================================
// Image Processing Helper
// ============================================

export interface ProcessedImage {
  buffer: Buffer;
  base64: string;
  mimeType: string;
  originalName: string;
  size: number;
  width?: number;
  height?: number;
}

export const processUploadedImage = async (
  file: Express.Multer.File
): Promise<ProcessedImage> => {
  try {
    // Convert to base64 for AI processing
    const base64 = file.buffer.toString('base64');

    // Log processing info (without sensitive data)
    uploadLogger.info('Image processed', {
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    });

    return {
      buffer: file.buffer,
      base64,
      mimeType: file.mimetype,
      originalName: file.originalname,
      size: file.size,
    };
  } catch (error) {
    uploadLogger.error('Image processing failed:', error);
    throw new BadRequestError('Failed to process image');
  }
};

// ============================================
// Single Image Upload Middleware
// ============================================

export const singleImageUpload = (fieldName: string = 'image') => {
  return [
    upload.single(fieldName),
    handleUploadError,
  ];
};

// ============================================
// Validate Base64 Image
// ============================================

export const validateBase64Image = (base64String: string): { valid: boolean; mimeType?: string; error?: string } => {
  try {
    // Check if it's a valid base64 string
    const base64Pattern = /^data:image\/(jpeg|png|webp);base64,/;
    const match = base64String.match(base64Pattern);

    if (!match) {
      return {
        valid: false,
        error: 'Invalid base64 image format. Must start with data:image/[type];base64,',
      };
    }

    const mimeType = `image/${match[1]}`;

    // Check if allowed type
    if (!allowedImageTypes.includes(mimeType)) {
      return {
        valid: false,
        error: `Image type ${mimeType} not allowed. Allowed: ${allowedImageTypes.join(', ')}`,
      };
    }

    // Estimate size
    const base64Data = base64String.replace(base64Pattern, '');
    const sizeBytes = (base64Data.length * 3) / 4;

    if (sizeBytes > maxFileSizeBytes) {
      return {
        valid: false,
        error: `Image too large. Maximum size: ${config.MAX_FILE_SIZE_MB}MB`,
      };
    }

    return { valid: true, mimeType };
  } catch (error) {
    return {
      valid: false,
      error: 'Invalid base64 image data',
    };
  }
};
