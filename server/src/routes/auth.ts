import { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { prisma } from '../db/prisma.js';
import { loginSchema, registerSchema } from '../types/schemas.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { generateToken, sendVerificationEmail } from '../utils/email.js';
import { verifyTOTP, verifyBackupCode } from '../utils/twoFactor.js';

export async function authRoutes(fastify: FastifyInstance) {
  // Register
  fastify.post('/register', async (request, reply) => {
    try {
      const body = registerSchema.parse(request.body);

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email: body.email },
      });

      if (existingUser) {
        return reply.code(400).send({ message: 'User already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(body.password, 10);

      // Generate verification token
      const verificationToken = generateToken();

      // Create user
      const user = await prisma.user.create({
        data: {
          email: body.email,
          password: hashedPassword,
          name: body.name,
          department: body.department,
          yearOfResidency: body.yearOfResidency,
          emailVerificationToken: verificationToken,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          department: true,
          yearOfResidency: true,
          emailVerified: true,
        },
      });

      // Send verification email
      try {
        await sendVerificationEmail(user.email, verificationToken, user.name);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
        // Continue - don't fail registration if email fails
      }

      // Generate token
      const token = fastify.jwt.sign({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      return { 
        token, 
        user,
        message: 'Registration successful. Please check your email to verify your account.',
      };
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Login
  fastify.post('/login', async (request, reply) => {
    try {
      const body = loginSchema.parse(request.body);

      // Find user
      const user = await prisma.user.findUnique({
        where: { email: body.email },
      });

      if (!user) {
        return reply.code(401).send({ message: 'Invalid credentials' });
      }

      // Verify password
      const validPassword = await bcrypt.compare(body.password, user.password);
      if (!validPassword) {
        return reply.code(401).send({ message: 'Invalid credentials' });
      }

      // Check if 2FA is enabled
      if (user.twoFactorEnabled) {
        // Generate a temporary token for 2FA verification
        const tempToken = fastify.jwt.sign(
          {
            userId: user.id,
            email: user.email,
            role: user.role,
            temp2FA: true,
          },
          { expiresIn: '5m' } // 5 minute expiry for 2FA verification
        );

        return {
          requires2FA: true,
          tempToken,
          message: 'Please enter your 2FA code',
        };
      }

      // Generate token
      const token = fastify.jwt.sign({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const { password, twoFactorSecret, backupCodes, ...userWithoutSensitiveData } = user;

      return { token, user: userWithoutSensitiveData };
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Verify 2FA and complete login
  fastify.post('/verify-2fa', async (request, reply) => {
    try {
      const { tempToken, code, useBackupCode } = request.body as {
        tempToken: string;
        code: string;
        useBackupCode?: boolean;
      };

      // Verify temporary token
      const decoded = fastify.jwt.verify(tempToken) as {
        userId: string;
        email: string;
        role: string;
        temp2FA?: boolean;
      };

      if (!decoded.temp2FA) {
        return reply.code(401).send({ message: 'Invalid token' });
      }

      // Get user
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user || !user.twoFactorEnabled) {
        return reply.code(401).send({ message: 'Invalid request' });
      }

      let isValid = false;

      if (useBackupCode) {
        // Verify backup code
        const result = verifyBackupCode(code, user.backupCodes);
        isValid = result.valid;

        if (isValid) {
          // Update backup codes (remove used one)
          await prisma.user.update({
            where: { id: user.id },
            data: { backupCodes: result.remainingCodes },
          });
        }
      } else {
        // Verify TOTP token
        if (!user.twoFactorSecret) {
          return reply.code(400).send({ message: '2FA secret not found' });
        }
        isValid = verifyTOTP(code, user.twoFactorSecret);
      }

      if (!isValid) {
        return reply.code(401).send({ message: 'Invalid verification code' });
      }

      // Generate final token
      const token = fastify.jwt.sign({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const { password, twoFactorSecret, backupCodes, ...userWithoutSensitiveData } = user;

      return { token, user: userWithoutSensitiveData };
    } catch (error: any) {
      if (error.name === 'JsonWebTokenError') {
        return reply.code(401).send({ message: 'Invalid token' });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get current user
  fastify.get('/me', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: request.user?.userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          department: true,
          yearOfResidency: true,
        },
      });

      if (!user) {
        return reply.code(404).send({ message: 'User not found' });
      }

      return user;
    } catch (error) {
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });
}
