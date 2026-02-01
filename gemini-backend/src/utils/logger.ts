/**
 * Winston Logger Configuration
 * 
 * - Logs to console in development
 * - Never logs sensitive user content
 * - Structured JSON logging in production
 */

import winston from 'winston';
import { config } from '../config/index.js';

const { combine, timestamp, json, errors, printf, colorize } = winston.format;

// Custom format for development
const devFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let msg = `${timestamp} [${level}]: ${message}`;
  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }
  return msg;
});

// Create logger instance
export const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  defaultMeta: {
    service: 'gemini-smart-tutor-api',
    environment: config.NODE_ENV,
  },
  transports: [
    new winston.transports.Console({
      format: combine(
        timestamp(),
        config.NODE_ENV === 'development' 
          ? combine(colorize(), devFormat)
          : json()
      ),
    }),
  ],
  // Don't exit on uncaught errors
  exitOnError: false,
});

// Create a child logger for specific modules
export const createModuleLogger = (module: string) => {
  return logger.child({ module });
};

// Sanitize log data to remove sensitive information
export const sanitizeLogData = (data: unknown): unknown => {
  if (typeof data !== 'object' || data === null) {
    return data;
  }

  const sensitiveKeys = [
    'password',
    'token',
    'apiKey',
    'api_key',
    'secret',
    'authorization',
    'cookie',
    'email',
    'phone',
  ];

  const sanitized = { ...data as Record<string, unknown> };

  for (const key of Object.keys(sanitized)) {
    const lowerKey = key.toLowerCase();
    if (sensitiveKeys.some(sk => lowerKey.includes(sk))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object') {
      sanitized[key] = sanitizeLogData(sanitized[key]);
    }
  }

  return sanitized;
};

// Log request metadata without content
export const logRequest = (
  req: { method: string; path: string; ip?: string; userAgent?: string },
  metadata?: Record<string, unknown>
) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.userAgent,
    ...sanitizeLogData(metadata),
  });
};

// Log AI operation without content
export const logAIOperation = (
  operation: string,
  agent: string,
  jobId: string,
  durationMs: number,
  success: boolean,
  error?: string
) => {
  logger.info('AI operation completed', {
    operation,
    agent,
    jobId,
    durationMs,
    success,
    error: error || undefined,
  });
};
