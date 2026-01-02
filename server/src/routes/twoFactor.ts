import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  generateTwoFactorSecret,
  generateQRCode,
  verifyTOTP,
  generateBackupCodes,
  hashBackupCode,
  verifyBackupCode,
} from '../utils/twoFactor.js';

// Request schemas
const setupTwoFactorSchema = z.object({});

const enableTwoFactorSchema = z.object({
  token: z.string().min(6).max(6),
});

const disableTwoFactorSchema = z.object({
  password: z.string().min(6),
});

const verifyTwoFactorSchema = z.object({
  token: z.string().min(6),
  useBackupCode: z.boolean().optional(),
});

export default async function twoFactorRoutes(fastify: FastifyInstance) {
  // Setup 2FA - Generate secret and QR code
  fastify.post('/setup', async (request, reply) => {
    try {
      await request.jwtVerify();
      const userId = request.user.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      if (user.twoFactorEnabled) {
        return reply.status(400).send({ error: '2FA is already enabled' });
      }

      // Generate new secret
      const { secret, otpauthUrl } = generateTwoFactorSecret(user.email);
      const qrCode = await generateQRCode(otpauthUrl!);

      // Store secret temporarily (will be saved when user confirms)
      await prisma.user.update({
        where: { id: userId },
        data: { twoFactorSecret: secret },
      });

      return reply.send({
        secret,
        qrCode,
        message: 'Scan the QR code with your authenticator app',
      });
    } catch (error) {
      console.error('Error setting up 2FA:', error);
      return reply.status(500).send({ error: 'Failed to setup 2FA' });
    }
  });

  // Enable 2FA - Verify token and enable
  fastify.post('/enable', async (request, reply) => {
    try {
      await request.jwtVerify();
      const userId = request.user.id;

      const body = enableTwoFactorSchema.parse(request.body);

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      if (user.twoFactorEnabled) {
        return reply.status(400).send({ error: '2FA is already enabled' });
      }

      if (!user.twoFactorSecret) {
        return reply.status(400).send({ error: 'Please setup 2FA first' });
      }

      // Verify the token
      const isValid = verifyTOTP(body.token, user.twoFactorSecret);

      if (!isValid) {
        return reply.status(400).send({ error: 'Invalid verification code' });
      }

      // Generate backup codes
      const backupCodes = generateBackupCodes();
      const hashedCodes = backupCodes.map(hashBackupCode);

      // Enable 2FA and save backup codes
      await prisma.user.update({
        where: { id: userId },
        data: {
          twoFactorEnabled: true,
          backupCodes: hashedCodes,
        },
      });

      return reply.send({
        message: '2FA enabled successfully',
        backupCodes,
        warning: 'Save these backup codes in a secure place. You will not see them again.',
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      console.error('Error enabling 2FA:', error);
      return reply.status(500).send({ error: 'Failed to enable 2FA' });
    }
  });

  // Disable 2FA - Requires password confirmation
  fastify.post('/disable', async (request, reply) => {
    try {
      await request.jwtVerify();
      const userId = request.user.id;

      const body = disableTwoFactorSchema.parse(request.body);

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      if (!user.twoFactorEnabled) {
        return reply.status(400).send({ error: '2FA is not enabled' });
      }

      // Verify password
      const bcrypt = await import('bcryptjs');
      const isValidPassword = await bcrypt.compare(body.password, user.password);

      if (!isValidPassword) {
        return reply.status(401).send({ error: 'Invalid password' });
      }

      // Disable 2FA
      await prisma.user.update({
        where: { id: userId },
        data: {
          twoFactorEnabled: false,
          twoFactorSecret: null,
          backupCodes: [],
        },
      });

      return reply.send({ message: '2FA disabled successfully' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      console.error('Error disabling 2FA:', error);
      return reply.status(500).send({ error: 'Failed to disable 2FA' });
    }
  });

  // Verify 2FA token during login
  fastify.post('/verify', async (request, reply) => {
    try {
      const body = verifyTwoFactorSchema.parse(request.body);

      // Get user ID from JWT (should be from a temporary token)
      await request.jwtVerify();
      const userId = request.user.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      if (!user.twoFactorEnabled) {
        return reply.status(400).send({ error: '2FA is not enabled' });
      }

      let isValid = false;
      let remainingCodes = user.backupCodes;

      if (body.useBackupCode) {
        // Verify backup code
        const result = verifyBackupCode(body.token, user.backupCodes);
        isValid = result.valid;
        remainingCodes = result.remainingCodes;

        if (isValid) {
          // Update backup codes (remove used one)
          await prisma.user.update({
            where: { id: userId },
            data: { backupCodes: remainingCodes },
          });
        }
      } else {
        // Verify TOTP token
        if (!user.twoFactorSecret) {
          return reply.status(400).send({ error: '2FA secret not found' });
        }
        isValid = verifyTOTP(body.token, user.twoFactorSecret);
      }

      if (!isValid) {
        return reply.status(400).send({ error: 'Invalid verification code' });
      }

      return reply.send({
        message: '2FA verified successfully',
        remainingBackupCodes: remainingCodes.length,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      console.error('Error verifying 2FA:', error);
      return reply.status(500).send({ error: 'Failed to verify 2FA' });
    }
  });

  // Get 2FA status
  fastify.get('/status', async (request, reply) => {
    try {
      await request.jwtVerify();
      const userId = request.user.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          twoFactorEnabled: true,
          backupCodes: true,
        },
      });

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      return reply.send({
        enabled: user.twoFactorEnabled,
        backupCodesRemaining: user.backupCodes.length,
      });
    } catch (error) {
      console.error('Error getting 2FA status:', error);
      return reply.status(500).send({ error: 'Failed to get 2FA status' });
    }
  });
}
