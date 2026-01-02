import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3000'),
  HOST: z.string().default('0.0.0.0'),

  // Database
  DATABASE_URL: z.string().url(),

  // Security
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  ENCRYPTION_KEY: z.string().length(32, 'ENCRYPTION_KEY must be exactly 32 characters'),

  // Email
  RESEND_API_KEY: z.string().optional(),
  FROM_EMAIL: z.string().email().default('noreply@localhost'),
  FROM_NAME: z.string().default('Residents Election'),

  // File Storage
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Frontend
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),

  // Rate Limiting
  RATE_LIMIT_MAX: z.string().transform(Number).default('100'),
  RATE_LIMIT_WINDOW: z.string().transform(Number).default('900000'), // 15 minutes

  // Cookies
  COOKIE_SECRET: z.string().min(32).optional(),
});

export type Env = z.infer<typeof envSchema>;

let env: Env;

try {
  env = envSchema.parse(process.env);
  
  // Production validation
  if (env.NODE_ENV === 'production') {
    const productionChecks = {
      JWT_SECRET: env.JWT_SECRET.includes('change-this') || env.JWT_SECRET.length < 32,
      ENCRYPTION_KEY: env.ENCRYPTION_KEY.includes('change-this') || env.ENCRYPTION_KEY.length !== 32,
      DATABASE_URL: env.DATABASE_URL.includes('localhost'),
    };

    const warnings: string[] = [];
    
    if (productionChecks.JWT_SECRET) warnings.push('⚠️  JWT_SECRET should be a strong secret in production');
    if (productionChecks.ENCRYPTION_KEY) warnings.push('⚠️  ENCRYPTION_KEY should be a strong 32-char secret in production');
    if (productionChecks.DATABASE_URL) warnings.push('⚠️  DATABASE_URL should not use localhost in production');
    if (!env.RESEND_API_KEY) warnings.push('⚠️  RESEND_API_KEY is not set - emails will only log to console');
    if (!env.CLOUDINARY_CLOUD_NAME) warnings.push('⚠️  Cloudinary not configured - files will use local storage');

    if (warnings.length > 0) {
      console.warn('\n🔒 Production Environment Warnings:\n' + warnings.join('\n'));
    }
  }

  console.log(`✅ Environment configuration validated (${env.NODE_ENV})`);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('❌ Invalid environment configuration:');
    error.errors.forEach((err) => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
    process.exit(1);
  }
  throw error;
}

export default env;
