/**
 * Configuration Management
 * Centralized configuration with validation
 */

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface Config {
  nodeEnv: string;
  port: number;
  apiPrefix: string;
  appUrl: string;
  frontendUrl: string;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  jwtRefreshSecret: string;
  jwtRefreshExpiresIn: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  emailFrom: string;
  contactNotificationEmail?: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
  supabaseUrl?: string;
  supabaseSecretKey?: string;
  supabaseStorageBucket: string;
  supabaseKeepAliveIntervalMs: number;
  corsOrigin: string;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  swaggerEnabled: boolean;
  swaggerPath: string;
  logLevel: string;
}

function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) return defaultValue;
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

function getOptionalEnv(key: string): string | undefined {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
}

function getEnvNumber(key: string, defaultValue?: number): number {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) return defaultValue;
    throw new Error(`Missing required environment variable: ${key}`);
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }
  return parsed;
}

function getEnvBoolean(key: string, defaultValue?: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) return defaultValue;
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.toLowerCase() === 'true';
}

export const config: Config = {
  // Application
  nodeEnv: getEnv('NODE_ENV', 'development'),
  port: getEnvNumber('PORT', 3001),
  apiPrefix: getEnv('API_PREFIX', '/api/v1'),
  appUrl: getEnv('APP_URL', 'http://localhost:3000'),
  frontendUrl: getEnv('FRONTEND_URL', 'http://localhost:3000'),

  // Database
  databaseUrl: getEnv('DATABASE_URL'),

  // JWT
  jwtSecret: getEnv('JWT_SECRET'),
  jwtExpiresIn: getEnv('JWT_EXPIRES_IN', '15m'),
  jwtRefreshSecret: getEnv('JWT_REFRESH_SECRET'),
  jwtRefreshExpiresIn: getEnv('JWT_REFRESH_EXPIRES_IN', '7d'),

  // Email
  smtpHost: getEnv('SMTP_HOST', 'smtp.resend.com'),
  smtpPort: getEnvNumber('SMTP_PORT', 587),
  smtpSecure: getEnvBoolean('SMTP_SECURE', false),
  smtpUser: getEnv('SMTP_USER'),
  smtpPass: getEnv('SMTP_PASS'),
  emailFrom: getEnv('EMAIL_FROM', 'GSHI Incubator <noreply@gshi.cm>'),
  contactNotificationEmail: getOptionalEnv('CONTACT_NOTIFICATION_EMAIL'),

  // File Upload
  maxFileSize: getEnvNumber('MAX_FILE_SIZE', 10485760),
  allowedMimeTypes: getEnv('ALLOWED_MIME_TYPES', 'image/jpeg,image/png,image/webp,application/pdf,video/mp4').split(','),

  // Supabase
  supabaseUrl: getOptionalEnv('SUPABASE_URL'),
  supabaseSecretKey: getOptionalEnv('SUPABASE_SECRET_KEY') ?? getOptionalEnv('SUPABASE_SERVICE_ROLE_KEY'),
  supabaseStorageBucket: getEnv('SUPABASE_STORAGE_BUCKET', 'gshi-uploads'),
  supabaseKeepAliveIntervalMs: getEnvNumber('SUPABASE_KEEP_ALIVE_INTERVAL_MS', 86400000),

  // CORS
  corsOrigin: getEnv('CORS_ORIGIN', 'http://localhost:3000'),

  // Rate Limiting
  rateLimitWindowMs: getEnvNumber('RATE_LIMIT_WINDOW_MS', 900000),
  rateLimitMaxRequests: getEnvNumber('RATE_LIMIT_MAX_REQUESTS', 100),

  // Swagger
  swaggerEnabled: getEnvBoolean('SWAGGER_ENABLED', true),
  swaggerPath: getEnv('SWAGGER_PATH', '/api/docs'),

  // Logging
  logLevel: getEnv('LOG_LEVEL', 'info'),
};

// Validate critical configuration
if (config.nodeEnv === 'production') {
  if (config.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production');
  }
  if (config.jwtRefreshSecret.length < 32) {
    throw new Error('JWT_REFRESH_SECRET must be at least 32 characters in production');
  }
  if (!config.contactNotificationEmail) {
    throw new Error('CONTACT_NOTIFICATION_EMAIL is required in production');
  }
  if (!config.supabaseUrl || !config.supabaseSecretKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) are required in production');
  }
}

export default config;
