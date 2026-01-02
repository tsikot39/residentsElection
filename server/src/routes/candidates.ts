import { FastifyInstance } from 'fastify';
import { prisma } from '../db/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { candidateSchema } from '../types/schemas.js';
import { sendCandidateRegistrationEmail } from '../utils/email.js';

export async function candidatesRoutes(fastify: FastifyInstance) {
  // Register as candidate
  fastify.post('/register', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const userId = request.user?.userId;
      if (!userId) {
        return reply.code(401).send({ message: 'Unauthorized' });
      }

      const body = candidateSchema.parse(request.body);

      // Verify election exists and is accepting candidates (UPCOMING or ACTIVE)
      const election = await prisma.election.findUnique({
        where: { id: body.electionId },
      });

      if (!election) {
        return reply.code(404).send({ message: 'Election not found' });
      }

      if (election.status === 'COMPLETED') {
        return reply.code(400).send({ message: 'This election has already completed' });
      }

      // Check if position is valid for this election
      if (!election.positions.includes(body.position)) {
        return reply.code(400).send({ 
          message: `Invalid position. Available positions: ${election.positions.join(', ')}` 
        });
      }

      // Check if user is already a candidate for this position in this election
      const existingCandidate = await prisma.candidate.findUnique({
        where: {
          userId_electionId_position: {
            userId,
            electionId: body.electionId,
            position: body.position,
          },
        },
      });

      if (existingCandidate) {
        return reply.code(400).send({ 
          message: `You are already registered as a candidate for ${body.position} in this election` 
        });
      }

      // Create candidate and update user role if needed
      const candidate = await prisma.$transaction(async (tx) => {
        const newCandidate = await tx.candidate.create({
          data: {
            userId,
            electionId: body.electionId,
            position: body.position,
            manifesto: body.manifesto,
            photoUrl: body.photoUrl || undefined,
            videoUrl: body.videoUrl || undefined,
            socialLinks: body.socialLinks || undefined,
            campaignPdfUrl: body.campaignPdfUrl || undefined,
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                department: true,
                yearOfResidency: true,
                role: true,
              },
            },
            election: {
              select: {
                id: true,
                title: true,
                status: true,
              },
            },
          },
        });

        // Update user role to CANDIDATE if not already
        if (newCandidate.user.role !== 'CANDIDATE') {
          await tx.user.update({
            where: { id: userId },
            data: { role: 'CANDIDATE' },
          });
        }

        return newCandidate;
      });

      // Send confirmation email to the candidate
      await sendCandidateRegistrationEmail(
        candidate.user.email,
        candidate.user.name,
        candidate.election.title,
        candidate.position,
        candidate.manifesto
      ).catch(err => {
        console.error('Failed to send candidate registration email:', err);
        // Don't fail the registration if email fails
      });

      return candidate;
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      console.error('Candidate registration error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get all candidates (with optional election filter)
  fastify.get('/', {
    preHandler: authenticate,
  }, async (request: any, reply) => {
    try {
      const { electionId, position } = request.query;

      const where: any = {};
      if (electionId) where.electionId = electionId;
      if (position) where.position = position;

      const candidates = await prisma.candidate.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true,
              yearOfResidency: true,
            },
          },
          election: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return candidates.map(c => ({
        ...c,
        voteCount: c._count.votes,
        _count: undefined,
      }));
    } catch (error) {
      console.error('Get candidates error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get candidate by ID
  fastify.get('/:id', {
    preHandler: authenticate,
  }, async (request: any, reply) => {
    try {
      const { id } = request.params;

      const candidate = await prisma.candidate.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true,
              yearOfResidency: true,
            },
          },
          election: {
            select: {
              id: true,
              title: true,
              description: true,
              status: true,
              startDate: true,
              endDate: true,
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
        },
      });

      if (!candidate) {
        return reply.code(404).send({ message: 'Candidate not found' });
      }

      return {
        ...candidate,
        voteCount: candidate._count.votes,
        _count: undefined,
      };
    } catch (error) {
      console.error('Get candidate error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get candidate full profile (for dedicated profile page)
  fastify.get('/:id/profile', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const { id } = request.params as { id: string };

      const candidate = await prisma.candidate.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true,
              yearOfResidency: true,
            },
          },
          election: {
            select: {
              id: true,
              title: true,
              description: true,
              status: true,
              startDate: true,
              endDate: true,
            },
          },
          qas: {
            orderBy: {
              createdAt: 'desc',
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
        },
      });

      if (!candidate) {
        return reply.code(404).send({ message: 'Candidate not found' });
      }

      return candidate;
    } catch (error) {
      console.error('Get candidate profile error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });
}
