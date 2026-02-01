/**
 * Security Middleware
 * 
 * - Helmet for security headers
 * - CORS configuration
 * - Rate limiting
 * - Request sanitization
 */

import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import type { Request, Response, NextFunction } from 'express';
import { config, corsOrigins } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { RateLimitError } from '../utils/errors.js';

// ============================================
// Helmet Security Headers
// ============================================

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      connectSrc: ["'self'", 'https:'],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'", 'https:'],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false, // Allow embedded content
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter: true,
});

// ============================================
// CORS Configuration
// ============================================

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) {
      return callback(null, true);
    }

    if (corsOrigins.includes(origin) || config.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked request from: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],
  credentials: true,
  maxAge: 86400, // 24 hours
});

// ============================================
// Rate Limiting
// ============================================

export const rateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response, next: NextFunction, options: any) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    throw new RateLimitError();
  },
  keyGenerator: (req: Request) => {
    // Use user ID if authenticated, otherwise IP
    return (req as any).userId || req.ip || 'unknown';
  },
  skip: (req: Request) => {
    // Skip rate limiting for health checks
    return req.path === '/health';
  },
});

// Stricter rate limit for AI endpoints
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 AI requests per hour
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response, next: NextFunction) => {
    logger.warn(`AI rate limit exceeded for IP: ${req.ip}`);
    throw new RateLimitError(
      'AI request limit exceeded. Please try again in an hour.'
    );
  },
  keyGenerator: (req: Request) => {
    return (req as any).userId || req.ip || 'unknown';
  },
});

// ============================================
// Request Sanitization
// ============================================

export const sanitizeRequest = (req: Request, res: Response, next: NextFunction): void => {
  // Remove potentially dangerous characters from query params
  if (req.query) {
    for (const key of Object.keys(req.query)) {
      const value = req.query[key];
      if (typeof value === 'string') {
        req.query[key] = value.replace(/[<>]/g, '');
      }
    }
  }

  // Log request (without sensitive data)
  logger.info('Request received', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  next();
};

// ============================================
// Authentication Middleware
// ============================================

export const authenticateRequest = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      // Allow anonymous requests with generated ID
      (req as any).userId = `anon-${Date.now()}`;
      (req as any).isAnonymous = true;
      return next();
    }

    // Check for Bearer token
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_AUTH_HEADER',
          message: 'Authorization header must be: Bearer <token>',
        },
        timestamp: new Date().toISOString(),
        requestId: (req as any).requestId,
      });
      return;
    }

    const token = parts[1];

    // In production, verify Firebase token
    // const decodedToken = await verifyIdToken(token);
    // (req as any).userId = decodedToken.uid;
    // (req as any).isAnonymous = false;

    // For development, extract user ID from token or generate
    (req as any).userId = `user-${token.substring(0, 8)}`;
    (req as any).isAnonymous = false;

    next();
  } catch (error) {
    logger.error('Authentication failed:', error);
    res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_FAILED',
        message: 'Invalid or expired token',
      },
      timestamp: new Date().toISOString(),
      requestId: (req as any).requestId,
    });
  }
};

// ============================================
// Request ID Middleware
// ============================================

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const requestId = req.get('X-Request-ID') || `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  (req as any).requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
};

// ============================================
// Error Handler
// ============================================

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const requestId = (req as any).requestId || 'unknown';

  // Log error (without sensitive data)
  logger.error('Request error', {
    error: err.message,
    stack: config.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
    requestId,
  });

  // Handle known error types
  if ((err as any).statusCode) {
    const appError = err as any;
    res.status(appError.statusCode).json({
      success: false,
      error: {
        code: appError.code || 'UNKNOWN_ERROR',
        message: appError.message,
        ...(appError.details && { details: appError.details }),
        ...(appError.retryable !== undefined && { retryable: appError.retryable }),
      },
      timestamp: new Date().toISOString(),
      requestId,
    });
    return;
  }

  // Handle CORS errors
  if (err.message === 'Not allowed by CORS') {
    res.status(403).json({
      success: false,
      error: {
        code: 'CORS_ERROR',
        message: 'Origin not allowed',
      },
      timestamp: new Date().toISOString(),
      requestId,
    });
    return;
  }

  // Generic error response
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: config.NODE_ENV === 'production' 
        ? 'An unexpected error occurred' 
        : err.message,
    },
    timestamp: new Date().toISOString(),
    requestId,
  });
};
