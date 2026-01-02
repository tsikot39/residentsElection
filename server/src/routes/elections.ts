import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate } from '../middleware/auth';
import { createAuditLog } from '../utils/audit.js';

const createElectionSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  positions: z.array(z.string()).optional(),
  votingType: z.enum(['STANDARD', 'RANKED_CHOICE', 'APPROVAL']).default('STANDARD'),
  maxRankings: z.number().int().positive().default(3),
  eligibilityRules: z.object({
    departments: z.array(z.string()).optional(),
    years: z.array(z.number()).optional(),
  }).optional(),
  allowRunoff: z.boolean().default(false),
  runoffThreshold: z.number().min(0).max(1).default(0.5),
  templateId: z.string().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED']),
});

export async function electionsRoutes(fastify: FastifyInstance) {
  // Get all elections
  fastify.get('/', async (request, reply) => {
    try {
      const elections = await prisma.election.findMany({
        orderBy: {
          createdAt: 'desc',
        },
      });

      return elections;
    } catch (error) {
      console.error('Error fetching elections:', error);
      return reply.status(500).send({ error: 'Failed to fetch elections' });
    }
  });

  // Create election (Admin only)
  fastify.post('/', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const data = createElectionSchema.parse(request.body);

      const election = await prisma.election.create({
        data: {
          title: data.title,
          description: data.description,
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          positions: data.positions || [],
          votingType: data.votingType,
          maxRankings: data.maxRankings,
          eligibilityRules: data.eligibilityRules || null,
          allowRunoff: data.allowRunoff,
          runoffThreshold: data.runoffThreshold,
          templateId: data.templateId,
          status: 'UPCOMING',
        },
      });

      // Create audit log
      await createAuditLog({
        userId: user.userId,
        action: 'CREATE_ELECTION',
        entity: 'Election',
        entityId: election.id,
        changes: {
          title: data.title,
          description: data.description,
          startDate: data.startDate,
          endDate: data.endDate,
        },
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
      });

      return election;
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      console.error('Error creating election:', error);
      return reply.status(500).send({ error: 'Failed to create election' });
    }
  });

  // Update election status (Admin only)
  fastify.patch('/:id/status', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const data = updateStatusSchema.parse(request.body);

      const previousElection = await prisma.election.findUnique({ where: { id } });
      if (!previousElection) {
        return reply.status(404).send({ error: 'Election not found' });
      }

      const election = await prisma.election.update({
        where: { id },
        data: { status: data.status },
      });

      // Create audit log
      await createAuditLog({
        userId: user.userId,
        action: 'UPDATE_ELECTION_STATUS',
        entity: 'Election',
        entityId: id,
        changes: {
          electionTitle: previousElection.title,
          previousStatus: previousElection.status,
          newStatus: data.status,
        },
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
      });

      return election;
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      console.error('Error updating election:', error);
      return reply.status(500).send({ error: 'Failed to update election' });
    }
  });

  // Delete election (Admin only)
  fastify.delete('/:id', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const election = await prisma.election.findUnique({ where: { id } });
      if (!election) {
        return reply.status(404).send({ error: 'Election not found' });
      }

      await prisma.election.delete({
        where: { id },
      });

      // Create audit log
      await createAuditLog({
        userId: user.userId,
        action: 'DELETE_ELECTION',
        entity: 'Election',
        entityId: id,
        changes: {
          deletedElection: {
            title: election.title,
            description: election.description,
            status: election.status,
            startDate: election.startDate,
            endDate: election.endDate,
          },
        },
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
      });

      return { message: 'Election deleted successfully' };
    } catch (error) {
      console.error('Error deleting election:', error);
      return reply.status(500).send({ error: 'Failed to delete election' });
    }
  });

  // Save election as template (Admin only)
  fastify.post('/:id/save-template', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const sourceElection = await prisma.election.findUnique({ where: { id } });
      if (!sourceElection) {
        return reply.status(404).send({ error: 'Election not found' });
      }

      // Create template from election
      const template = await prisma.election.create({
        data: {
          title: `${sourceElection.title} (Template)`,
          description: sourceElection.description,
          startDate: new Date(), // Placeholder dates
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          positions: sourceElection.positions,
          votingType: sourceElection.votingType,
          maxRankings: sourceElection.maxRankings,
          eligibilityRules: sourceElection.eligibilityRules,
          allowRunoff: sourceElection.allowRunoff,
          runoffThreshold: sourceElection.runoffThreshold,
          status: 'UPCOMING',
          isTemplate: true,
        },
      });

      return {
        message: 'Election saved as template',
        templateId: template.id,
      };
    } catch (error) {
      console.error('Error saving template:', error);
      return reply.status(500).send({ error: 'Failed to save template' });
    }
  });

  // Get all templates
  fastify.get('/templates', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const templates = await prisma.election.findMany({
        where: { isTemplate: true },
        orderBy: { createdAt: 'desc' },
      });

      return templates;
    } catch (error) {
      console.error('Error fetching templates:', error);
      return reply.status(500).send({ error: 'Failed to fetch templates' });
    }
  });

  // Check voter eligibility for election
  fastify.get('/:id/check-eligibility', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };

    try {
      const election = await prisma.election.findUnique({ where: { id } });
      if (!election) {
        return reply.status(404).send({ error: 'Election not found' });
      }

      const userDetails = await prisma.user.findUnique({
        where: { id: user.userId },
        select: {
          department: true,
          yearOfResidency: true,
        },
      });

      if (!userDetails) {
        return reply.status(404).send({ error: 'User not found' });
      }

      // Import eligibility check
      const { checkVoterEligibility } = await import('../utils/rankedVoting.js');
      const eligibility = checkVoterEligibility(userDetails, election.eligibilityRules);

      return {
        eligible: eligibility.eligible,
        reason: eligibility.reason,
        rules: election.eligibilityRules,
      };
    } catch (error) {
      console.error('Error checking eligibility:', error);
      return reply.status(500).send({ error: 'Failed to check eligibility' });
    }
  });
}
