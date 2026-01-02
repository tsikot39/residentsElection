import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../../config/env';

export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole;
}

/**
 * Generate a JWT token for testing
 */
export function generateTestToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '1h' });
}

/**
 * Generate authorization header for testing
 */
export function generateAuthHeader(payload: TokenPayload): Record<string, string> {
  const token = generateTestToken(payload);
  return {
    Authorization: `Bearer ${token}`,
  };
}

/**
 * Generate admin auth header
 */
export function generateAdminAuthHeader(userId: string = 'test-admin-id'): Record<string, string> {
  return generateAuthHeader({
    userId,
    email: 'admin@test.com',
    role: UserRole.ADMIN,
  });
}

/**
 * Generate voter auth header
 */
export function generateVoterAuthHeader(userId: string = 'test-voter-id'): Record<string, string> {
  return generateAuthHeader({
    userId,
    email: 'voter@test.com',
    role: UserRole.VOTER,
  });
}

/**
 * Generate candidate auth header
 */
export function generateCandidateAuthHeader(userId: string = 'test-candidate-id'): Record<string, string> {
  return generateAuthHeader({
    userId,
    email: 'candidate@test.com',
    role: UserRole.CANDIDATE,
  });
}
