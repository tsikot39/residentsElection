import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import websocket from '@fastify/websocket';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import rateLimit from '@fastify/rate-limit';
import helmet from '@fastify/helmet';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import path from 'path';
import { fileURLToPath } from 'url';
import env from './config/env.js';
import { authRoutes } from './routes/auth.js';
import { candidatesRoutes } from './routes/candidates.js';
import { votesRoutes } from './routes/votes.js';
import { usersRoutes } from './routes/users.js';
import { adminRoutes } from './routes/admin.js';
import { electionsRoutes } from './routes/elections.js';
import { securityRoutes } from './routes/security.js';
import twoFactorRoutes from './routes/twoFactor.js';
import { auditRoutes } from './routes/audit.js';
import { analyticsRoutes } from './routes/analytics.js';
import { notificationRoutes } from './routes/notifications.js';
import { uploadRoutes } from './routes/upload.js';
import { setupWebSocket } from './websocket/index.js';
import { reminderService } from './utils/reminderService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fastify = Fastify({
  logger: {
    level: env.NODE_ENV === 'development' ? 'info' : 'error',
  },
});

// Register Swagger for API documentation
await fastify.register(swagger, {
  openapi: {
    info: {
      title: 'Residents Election API',
      description: 'API for managing resident doctor elections with ranked-choice voting',
      version: '1.0.0',
    },
    servers: [
      {
        url: env.NODE_ENV === 'development' ? 'http://localhost:3000' : env.FRONTEND_URL,
        description: env.NODE_ENV === 'development' ? 'Development server' : 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    tags: [
      { name: 'Authentication', description: 'User authentication endpoints' },
      { name: 'Elections', description: 'Election management' },
      { name: 'Candidates', description: 'Candidate registration and profiles' },
      { name: 'Votes', description: 'Voting and results' },
      { name: 'Admin', description: 'Administrative functions' },
      { name: 'Analytics', description: 'Analytics and reporting' },
    ],
  },
});

await fastify.register(swaggerUi, {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true,
  },
  staticCSP: true,
});

// Register security headers with Helmet
await fastify.register(helmet, {
  contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
  crossOriginEmbedderPolicy: false, // Allow embedding for WebSockets
});

// Register plugins
await fastify.register(cors, {
  origin: env.NODE_ENV === 'development' 
    ? ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000']
    : env.FRONTEND_URL,
  credentials: true,
});

await fastify.register(jwt, {
  secret: env.JWT_SECRET,
});

// Register rate limiting
await fastify.register(rateLimit, {
  max: env.RATE_LIMIT_MAX,
  timeWindow: env.RATE_LIMIT_WINDOW,
  errorResponseBuilder: () => ({
    error: 'Too many requests',
    message: 'Rate limit exceeded. Please try again later.',
    statusCode: 429,
  }),
});

// Register WebSocket
await fastify.register(websocket);

// Register multipart for file uploads
await fastify.register(multipart, {
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

// Serve static files (uploaded images)
await fastify.register(fastifyStatic, {
  root: path.join(__dirname, '../uploads'),
  prefix: '/uploads/',
});

// Health check
fastify.get('/', async () => {
  return { 
    status: 'ok',
    message: 'Resident Doctors Election API',
    version: '1.0.0',
  };
});

fastify.get('/health', async () => {
  return { status: 'healthy' };
});

// Register routes
await fastify.register(authRoutes, { prefix: '/auth' });
await fastify.register(securityRoutes, { prefix: '/security' });
await fastify.register(twoFactorRoutes, { prefix: '/2fa' });
await fastify.register(uploadRoutes, { prefix: '/upload' });
await fastify.register(candidatesRoutes, { prefix: '/candidates' });
await fastify.register(votesRoutes, { prefix: '/votes' });
await fastify.register(usersRoutes, { prefix: '/users' });
await fastify.register(adminRoutes, { prefix: '/admin' });
await fastify.register(electionsRoutes, { prefix: '/elections' });
await fastify.register(auditRoutes, { prefix: '/audit' });
await fastify.register(analyticsRoutes, { prefix: '/analytics' });
await fastify.register(notificationRoutes, { prefix: '/api' });

// Setup WebSocket
setupWebSocket(fastify);

// Start server
const start = async () => {
  try {
    await fastify.listen({ port: env.PORT, host: env.HOST });
    
    // Start the reminder service for automated voting reminders
    reminderService.start();
    
    console.log('🚀 Server is running!');
    console.log(`📍 URL: http://localhost:${env.PORT}`);
    console.log(`📚 API Docs: http://localhost:${env.PORT}/docs`);
    console.log(`🌍 Environment: ${env.NODE_ENV}`);
    console.log('📧 Reminder service started');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing server');
  reminderService.stop();
  await fastify.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing server');
  reminderService.stop();
  await fastify.close();
  process.exit(0);
});

start();
