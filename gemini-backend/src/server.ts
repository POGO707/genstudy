/**
 * Gemini Smart Tutor AI - Main Server
 * 
 * Production-grade Express server with:
 * - Security middleware
 * - Rate limiting
 * - Request logging
 * - Error handling
 * - Graceful shutdown
 */

import express from 'express';
import morgan from 'morgan';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import {
  helmetMiddleware,
  corsMiddleware,
  rateLimiter,
  authenticateRequest,
  requestIdMiddleware,
  errorHandler,
} from './middleware/security.js';
import apiRoutes from './api/routes.js';

// ============================================
// Initialize Express App
// ============================================

const app = express();

// ============================================
// Middleware Stack
// ============================================

// Request ID (must be first)
app.use(requestIdMiddleware);

// Security headers
app.use(helmetMiddleware);

// CORS
app.use(corsMiddleware);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use(
  morgan(':method :url :status :response-time ms - :res[content-length]', {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  })
);

// Rate limiting
app.use(rateLimiter);

// Authentication
app.use(authenticateRequest);

// ============================================
// API Routes
// ============================================

// API version prefix
app.use(`/api/${config.API_VERSION}`, apiRoutes);

// Legacy route support (redirect to v1)
app.use('/api', apiRoutes);

// ============================================
// Root Endpoint
// ============================================

app.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'Gemini Smart Tutor API',
      version: '1.0.0',
      description: 'AI-powered education platform backend',
      documentation: '/api/docs',
      health: '/api/health',
      endpoints: {
        learn: 'POST /api/learn - Create a new lesson',
        status: 'GET /api/status/:jobId - Check lesson status',
        result: 'GET /api/result/:jobId - Get lesson result',
        cancel: 'POST /api/cancel/:jobId - Cancel a lesson',
        user: 'GET /api/user/me - Get user info',
        subjects: 'GET /api/subjects - List subjects',
      },
    },
  });
});

// ============================================
// 404 Handler
// ============================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
    timestamp: new Date().toISOString(),
    requestId: (req as any).requestId,
  });
});

// ============================================
// Error Handler (must be last)
// ============================================

app.use(errorHandler);

// ============================================
// Start Server
// ============================================

const PORT = config.PORT;

const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
  logger.info(`📚 API Documentation: http://localhost:${PORT}/`);
  logger.info(`🔍 Health Check: http://localhost:${PORT}/api/health`);
  logger.info(`🌍 Environment: ${config.NODE_ENV}`);
});

// ============================================
// Graceful Shutdown
// ============================================

const gracefulShutdown = (signal: string) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown due to timeout');
    process.exit(1);
  }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
});

export default app;
