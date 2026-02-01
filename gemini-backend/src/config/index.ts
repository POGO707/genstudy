/**
 * Central Configuration Module
 * 
 * Loads and validates all environment variables.
 * Throws clear errors if required config is missing.
 */

import dotenv from 'dotenv';
import { z } from 'zod';
import { logger } from '../utils/logger.js';

// Load .env file
dotenv.config();

// Define configuration schema with Zod for validation
const configSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3000'),
  API_VERSION: z.string().default('v1'),

  // Gemini AI
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash-exp'),
  GEMINI_VISION_MODEL: z.string().default('gemini-2.0-flash-exp'),

  // Firebase
  FIREBASE_PROJECT_ID: z.string().min(1, 'FIREBASE_PROJECT_ID is required'),
  FIREBASE_PRIVATE_KEY: z.string().min(1, 'FIREBASE_PRIVATE_KEY is required'),
  FIREBASE_CLIENT_EMAIL: z.string().email('FIREBASE_CLIENT_EMAIL must be valid'),
  FIREBASE_STORAGE_BUCKET: z.string().min(1, 'FIREBASE_STORAGE_BUCKET is required'),

  // Redis
  REDIS_URL: z.string().default('redis://localhost:6379'),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('60000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default('30'),

  // File Upload
  MAX_FILE_SIZE_MB: z.string().transform(Number).default('10'),
  ALLOWED_IMAGE_TYPES: z.string().default('image/jpeg,image/png,image/webp'),
  UPLOAD_TIMEOUT_MS: z.string().transform(Number).default('30000'),

  // AI Pipeline
  AI_TIMEOUT_MS: z.string().transform(Number).default('120000'),
  AI_MAX_RETRIES: z.string().transform(Number).default('3'),
  QUALITY_THRESHOLD: z.string().transform(Number).default('0.7'),

  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),

  // CORS
  CORS_ORIGINS: z.string().default('http://localhost:3000'),

  // Security
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
});

// Security: Mask API key in logs
const maskKey = (key: string): string => {
  if (key.length < 10) return '***';
  return `${key.substring(0, 4)}...${key.substring(key.length - 4)}`;
};

// Parse and validate configuration
const parseConfig = () => {
  try {
    const config = configSchema.parse(process.env);
    
    // Log config loaded (with masked sensitive values)
    logger.info('✅ Configuration loaded successfully', {
      nodeEnv: config.NODE_ENV,
      port: config.PORT,
      geminiKey: maskKey(config.GEMINI_API_KEY),
      firebaseProject: config.FIREBASE_PROJECT_ID,
    });
    
    return config;
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.errors.map(e => e.path.join('.')).join(', ');
      logger.error(`❌ Configuration validation failed: ${missingVars}`);
      throw new Error(
        `Missing or invalid environment variables: ${missingVars}\n` +
        `Please check your .env file and ensure all required variables are set.`
      );
    }
    throw error;
  }
};

export const config = parseConfig();

// Export typed configuration object
export type Config = typeof config;

// Helper to check if running in production
export const isProduction = config.NODE_ENV === 'production';

// Helper to check if running in development
export const isDevelopment = config.NODE_ENV === 'development';

// Parse CORS origins into array
export const corsOrigins = config.CORS_ORIGINS.split(',').map(origin => origin.trim());

// Parse allowed image types into array
export const allowedImageTypes = config.ALLOWED_IMAGE_TYPES.split(',').map(type => type.trim());

// Max file size in bytes
export const maxFileSizeBytes = config.MAX_FILE_SIZE_MB * 1024 * 1024;
