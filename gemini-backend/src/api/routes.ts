/**
 * API Routes
 * 
 * RESTful endpoints for the Gemini Smart Tutor API
 */

import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { aiRateLimiter } from '../middleware/security.js';
import { singleImageUpload, processUploadedImage, validateBase64Image } from '../middleware/upload.js';
import { createLessonJob, getJobStatus, getJobResult, cancelJob } from '../services/jobQueue.js';
import { getOrCreateUser, updateUserStats } from '../services/firebase.js';
import { logger, createModuleLogger } from '../utils/logger.js';
import { BadRequestError, NotFoundError, ValidationError } from '../utils/errors.js';
import type { CreateLessonRequest, LessonInput } from '../models/types.js';

const apiLogger = createModuleLogger('api');
const router = Router();

// ============================================
// Validation Schemas
// ============================================

const createLessonSchema = z.object({
  text: z.string().max(10000).optional(),
  subjectHint: z.string().max(100).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  language: z.string().length(2).optional(), // ISO 639-1
  imageBase64: z.string().optional(),
});

// ============================================
// Health Check
// ============================================

router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      environment: process.env.NODE_ENV,
    },
  });
});

// ============================================
// POST /api/learn - Create a new lesson
// ============================================

router.post(
  '/learn',
  aiRateLimiter,
  ...singleImageUpload('image'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const isAnonymous = (req as any).isAnonymous;

      apiLogger.info('Create lesson request', { userId, isAnonymous });

      // Validate request body
      const validationResult = createLessonSchema.safeParse(req.body);
      if (!validationResult.success) {
        throw new ValidationError(
          'Invalid request data',
          validationResult.error.flatten().fieldErrors
        );
      }

      const data = validationResult.data;

      // Determine input type
      let inputType: LessonInput['type'] = 'text';
      let imageBase64: string | undefined;
      let mimeType: string | undefined;

      // Check for uploaded file
      if (req.file) {
        inputType = 'image';
        const processed = await processUploadedImage(req.file);
        imageBase64 = processed.base64;
        mimeType = processed.mimeType;
      }
      // Check for base64 image in body
      else if (data.imageBase64) {
        const validation = validateBase64Image(data.imageBase64);
        if (!validation.valid) {
          throw new BadRequestError(validation.error!);
        }
        inputType = 'image';
        imageBase64 = data.imageBase64.split(',')[1]; // Remove data URI prefix
        mimeType = validation.mimeType;
      }

      // Check if text is also provided
      if (data.text && inputType === 'image') {
        inputType = 'both';
      }

      // Validate that we have at least one input
      if (!data.text && !imageBase64) {
        throw new BadRequestError('Either text or image is required');
      }

      // Build lesson input
      const lessonInput: LessonInput = {
        type: inputType,
        text: data.text,
        imageBase64,
        mimeType,
        subjectHint: data.subjectHint,
        difficultyPreference: data.difficulty,
        language: data.language || 'en',
      };

      // Create user if not exists
      await getOrCreateUser(userId);

      // Create lesson job
      const { jobId, estimatedTimeSeconds } = await createLessonJob(userId, lessonInput);

      apiLogger.info('Lesson job created', { jobId, userId });

      res.status(202).json({
        success: true,
        data: {
          jobId,
          status: 'pending',
          message: 'Lesson generation started',
          estimatedTimeSeconds,
          pollIntervalSeconds: 3,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// GET /api/status/:jobId - Get job status
// ============================================

router.get(
  '/status/:jobId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { jobId } = req.params;

      if (!jobId || jobId.length < 10) {
        throw new BadRequestError('Invalid job ID');
      }

      const status = await getJobStatus(jobId);

      res.json({
        success: true,
        data: {
          jobId,
          ...status,
          startedAt: new Date(),
          estimatedCompletionAt: new Date(Date.now() + 120000), // 2 min estimate
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// GET /api/result/:jobId - Get job result
// ============================================

router.get(
  '/result/:jobId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { jobId } = req.params;
      const userId = (req as any).userId;

      if (!jobId || jobId.length < 10) {
        throw new BadRequestError('Invalid job ID');
      }

      const result = await getJobResult(jobId);

      // Update user stats if lesson completed successfully
      if (result.status === 'completed' && result.output) {
        await updateUserStats(
          userId,
          result.output.metadata.estimatedTimeMinutes,
          result.output.metadata.subject
        );
      }

      res.json({
        success: true,
        data: {
          jobId,
          ...result,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// POST /api/cancel/:jobId - Cancel a job
// ============================================

router.post(
  '/cancel/:jobId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { jobId } = req.params;

      if (!jobId || jobId.length < 10) {
        throw new BadRequestError('Invalid job ID');
      }

      const cancelled = await cancelJob(jobId);

      if (!cancelled) {
        throw new NotFoundError('Job not found or already completed');
      }

      res.json({
        success: true,
        data: {
          jobId,
          status: 'cancelled',
          message: 'Job cancelled successfully',
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// GET /api/user/me - Get current user
// ============================================

router.get(
  '/user/me',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const user = await getOrCreateUser(userId);

      res.json({
        success: true,
        data: {
          id: user.id,
          isAnonymous: user.isAnonymous,
          preferences: user.preferences,
          stats: user.stats,
          createdAt: user.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// PUT /api/user/preferences - Update preferences
// ============================================

router.put(
  '/user/preferences',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).userId;
      const { language, difficulty, emailNotifications } = req.body;

      // Validate inputs
      const validDifficulties = ['beginner', 'intermediate', 'advanced'];
      if (difficulty && !validDifficulties.includes(difficulty)) {
        throw new BadRequestError(`Invalid difficulty: ${difficulty}`);
      }

      // TODO: Update user preferences in database

      res.json({
        success: true,
        data: {
          message: 'Preferences updated',
          preferences: {
            language,
            difficulty,
            emailNotifications,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// GET /api/subjects - List available subjects
// ============================================

router.get('/subjects', (req: Request, res: Response) => {
  const subjects = [
    { id: 'mathematics', name: 'Mathematics', icon: '🔢' },
    { id: 'physics', name: 'Physics', icon: '⚛️' },
    { id: 'chemistry', name: 'Chemistry', icon: '⚗️' },
    { id: 'biology', name: 'Biology', icon: '🧬' },
    { id: 'computer-science', name: 'Computer Science', icon: '💻' },
    { id: 'history', name: 'History', icon: '📜' },
    { id: 'geography', name: 'Geography', icon: '🌍' },
    { id: 'literature', name: 'Literature', icon: '📚' },
    { id: 'economics', name: 'Economics', icon: '📈' },
    { id: 'languages', name: 'Languages', icon: '🗣️' },
  ];

  res.json({
    success: true,
    data: subjects,
  });
});

// ============================================
// Error handling for this router
// ============================================

router.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  next(err);
});

export default router;
