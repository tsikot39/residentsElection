import { FastifyInstance } from 'fastify';
import { prisma } from '../db/prisma.js';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { generateToken, sendVerificationEmail, sendPasswordResetEmail } from '../utils/email.js';
import { authRateLimit } from '../middleware/rateLimit.js';

const emailSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string(),
  newPassword: z.string().min(6),
});

export async function securityRoutes(fastify: FastifyInstance) {
  // Resend verification email
  fastify.post('/resend-verification', {
    preHandler: authRateLimit,
  }, async (request, reply) => {
    try {
      const { email } = emailSchema.parse(request.body);

      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        return reply.code(404).send({ message: 'User not found' });
      }

      if (user.emailVerified) {
        return reply.code(400).send({ message: 'Email already verified' });
      }

      // Generate new token
      const token = generateToken();
      await prisma.user.update({
        where: { id: user.id },
        data: { emailVerificationToken: token },
      });

      // Send email
      await sendVerificationEmail(user.email, token, user.name);

      return { message: 'Verification email sent' };
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Verify email
  fastify.post('/verify-email', async (request, reply) => {
    try {
      const { token } = z.object({ token: z.string() }).parse(request.body);

      const user = await prisma.user.findFirst({
        where: { emailVerificationToken: token },
      });

      if (!user) {
        return reply.code(400).send({ message: 'Invalid or expired token' });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerified: true,
          emailVerificationToken: null,
        },
      });

      return { message: 'Email verified successfully' };
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Request password reset
  fastify.post('/forgot-password', {
    preHandler: authRateLimit,
  }, async (request, reply) => {
    try {
      const { email } = emailSchema.parse(request.body);

      const user = await prisma.user.findUnique({
        where: { email },
      });

      // Don't reveal if user exists or not (security practice)
      if (!user) {
        return { message: 'If your email is registered, you will receive a password reset link' };
      }

      // Generate reset token
      const token = generateToken();
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetToken: token,
          passwordResetExpires: expires,
        },
      });

      // Send email
      await sendPasswordResetEmail(user.email, token, user.name);

      return { message: 'If your email is registered, you will receive a password reset link' };
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Reset password
  fastify.post('/reset-password', async (request, reply) => {
    try {
      const { token, newPassword } = resetPasswordSchema.parse(request.body);

      const user = await prisma.user.findFirst({
        where: {
          passwordResetToken: token,
          passwordResetExpires: {
            gt: new Date(),
          },
        },
      });

      if (!user) {
        return reply.code(400).send({ message: 'Invalid or expired reset token' });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password and clear reset token
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          passwordResetToken: null,
          passwordResetExpires: null,
        },
      });

      return { message: 'Password reset successfully' };
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });
}
