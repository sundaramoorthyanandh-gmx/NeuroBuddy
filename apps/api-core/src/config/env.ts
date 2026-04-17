import dotenv from 'dotenv';
import path from 'path';

// Load .env from monorepo root
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3001', 10),
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // OpenAI
  OPENAI_API_KEY: requireEnv('OPENAI_API_KEY'),
  OPENAI_DEFAULT_MODEL: process.env.OPENAI_DEFAULT_MODEL || 'gpt-4o',

  // VoyageAI — required only for lawyer profession preset
  VOYAGE_API_KEY: process.env.VOYAGE_API_KEY || '',

  // Database
  DATABASE_URL: requireEnv('DATABASE_URL'),

  // Redis
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',

  // Qdrant
  QDRANT_URL: process.env.QDRANT_URL || 'http://localhost:6333',
  QDRANT_API_KEY: process.env.QDRANT_API_KEY || '',

  // Python Parser sidecar
  PYTHON_PARSER_URL: process.env.PYTHON_PARSER_URL || 'http://localhost:8000',

  // Clerk
  CLERK_SECRET_KEY: requireEnv('CLERK_SECRET_KEY'),

  // Cron
  REMINDER_CRON_SCHEDULE: process.env.REMINDER_CRON_SCHEDULE || '0 * * * *',
} as const;
