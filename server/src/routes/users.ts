import { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { prisma } from '../db/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { z } from 'zod';

const updateProfileSchema = z.object({
  name: z.string().min(2),
  department: z.string().optional(),
  yearOfResidency: z.number().int().min(1).max(7).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string().min(6),
});

export async function usersRoutes(fastify: FastifyInstance) {
  // Update profile
  fastify.put('/profile', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const userId = request.user?.userId;
      if (!userId) {
        return reply.code(401).send({ message: 'Unauthorized' });
      }

      const body = updateProfileSchema.parse(request.body);

      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          name: body.name,
          department: body.department,
          yearOfResidency: body.yearOfResidency,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          department: true,
          yearOfResidency: true,
          hasVoted: true,
        },
      });

      return user;
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Change password
  fastify.put('/password', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const userId = request.user?.userId;
      if (!userId) {
        return reply.code(401).send({ message: 'Unauthorized' });
      }

      const body = changePasswordSchema.parse(request.body);

      // Get current user
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return reply.code(404).send({ message: 'User not found' });
      }

      // Verify current password
      const validPassword = await bcrypt.compare(body.currentPassword, user.password);
      if (!validPassword) {
        return reply.code(400).send({ message: 'Current password is incorrect' });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(body.newPassword, 10);

      // Update password
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });

      return { message: 'Password changed successfully' };
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });
}
