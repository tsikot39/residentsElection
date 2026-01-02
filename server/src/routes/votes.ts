import { FastifyInstance } from 'fastify';
import { prisma } from '../db/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { voteSchema } from '../types/schemas.js';
import { broadcastVoteUpdate } from '../websocket/index.js';
import { generateVerificationCode, sendVoteConfirmationEmail } from '../utils/email.js';
import { voteRateLimit } from '../middleware/rateLimit.js';
import { checkVoterEligibility, validateRankedBallot, calculateRankedChoiceResults } from '../utils/rankedVoting.js';
import { z } from 'zod';

const rankedVoteSchema = z.object({
  electionId: z.string(),
  position: z.string(),
  rankings: z.array(z.object({
    candidateId: z.string(),
    rank: z.number().int().positive(),
  })).min(1),
});

export async function votesRoutes(fastify: FastifyInstance) {
  // Cast a vote
  fastify.post('/', {
    preHandler: [voteRateLimit, authenticate],
  }, async (request: AuthRequest, reply) => {
    try {
      const body = voteSchema.parse(request.body);
      const userId = request.user?.userId;

      if (!userId) {
        return reply.code(401).send({ message: 'Unauthorized' });
      }

      // Get the candidate to determine election and position
      const candidate = await prisma.candidate.findUnique({
        where: { id: body.candidateId },
        include: {
          election: true,
          user: true,
        },
      });

      if (!candidate) {
        return reply.code(404).send({ message: 'Candidate not found' });
      }

      // Check if election is active
      if (candidate.election.status !== 'ACTIVE') {
        return reply.code(400).send({ message: 'This election is not currently active' });
      }

      // Check if user has already voted for this position in this election
      const existingVote = await prisma.vote.findUnique({
        where: {
          electionId_voterId_position: {
            electionId: candidate.electionId,
            voterId: userId,
            position: candidate.position,
          },
        },
      });

      if (existingVote) {
        return reply.code(400).send({ 
          message: `You have already voted for ${candidate.position} in this election` 
        });
      }

      // Get user details
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return reply.code(404).send({ message: 'User not found' });
      }

      // Generate verification code
      const verificationCode = generateVerificationCode();

      // Create vote
      const vote = await prisma.vote.create({
        data: {
          electionId: candidate.electionId,
          voterId: userId,
          candidateId: body.candidateId,
          position: candidate.position,
          verificationCode,
        },
      });

      // Get updated vote count for this candidate
      const voteCount = await prisma.vote.count({
        where: {
          candidateId: body.candidateId,
          electionId: candidate.electionId,
          position: candidate.position,
        },
      });

      // Send vote confirmation email
      try {
        await sendVoteConfirmationEmail(
          user.email,
          user.name,
          candidate.user.name,
          verificationCode
        );
      } catch (emailError) {
        console.error('Failed to send vote confirmation email:', emailError);
        // Continue - don't fail vote if email fails
      }

      // Broadcast real-time update
      broadcastVoteUpdate({
        candidateId: parseInt(candidate.id),
        candidateName: candidate.user.name,
        voteCount,
        timestamp: new Date().toISOString(),
      });

      return { 
        message: `Vote cast successfully for ${candidate.position}`, 
        vote,
        verificationCode,
        position: candidate.position,
      };
    } catch (error: any) {
      if (error.code === 'P2002') {
        return reply.code(400).send({ message: 'You have already voted for this position in this election' });
      }
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      console.error('Vote error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get election results
  fastify.get('/results', {
    preHandler: authenticate,
  }, async (request, reply) => {
    try {
      // Get all elections with their candidates and votes
      const elections = await prisma.election.findMany({
        where: { status: 'ACTIVE' },
        include: {
          candidates: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  department: true,
                  yearOfResidency: true,
                },
              },
              _count: {
                select: {
                  votes: true,
                },
              },
            },
          },
        },
      });

      // Group results by election and position
      const results = elections.map(election => {
        const positionResults: Record<string, any[]> = {};
        
        // Group candidates by position
        election.candidates.forEach(candidate => {
          if (!positionResults[candidate.position]) {
            positionResults[candidate.position] = [];
          }
          
          positionResults[candidate.position].push({
            ...candidate,
            voteCount: candidate._count.votes,
            _count: undefined,
          });
        });

        // Sort candidates within each position by vote count
        Object.keys(positionResults).forEach(position => {
          positionResults[position].sort((a, b) => b.voteCount - a.voteCount);
        });

        return {
          electionId: election.id,
          electionTitle: election.title,
          positions: positionResults,
        };
      });

      return results;
    } catch (error) {
      console.error('Results error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get user's voting status
  fastify.get('/status', {
    preHandler: authenticate,
  }, async (request: AuthRequest, reply) => {
    try {
      const userId = request.user?.userId;

      if (!userId) {
        return reply.code(401).send({ message: 'Unauthorized' });
      }

      // Get all active elections
      const activeElections = await prisma.election.findMany({
        where: { status: 'ACTIVE' },
      });

      // For each election, check which positions the user has voted for
      const votingStatus = await Promise.all(
        activeElections.map(async (election) => {
          const votedPositions = await prisma.vote.findMany({
            where: {
              electionId: election.id,
              voterId: userId,
            },
            select: {
              position: true,
            },
          });

          const voted = votedPositions.map(v => v.position);
          const remaining = election.positions.filter(p => !voted.includes(p));

          return {
            electionId: election.id,
            electionTitle: election.title,
            positions: election.positions,
            votedPositions: voted,
            remainingPositions: remaining,
          };
        })
      );

      return votingStatus;
    } catch (error) {
      console.error('Status error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Cast a ranked-choice vote
  fastify.post('/ranked', {
    preHandler: [voteRateLimit, authenticate],
  }, async (request: AuthRequest, reply) => {
    try {
      const body = rankedVoteSchema.parse(request.body);
      const userId = request.user?.userId;

      if (!userId) {
        return reply.code(401).send({ message: 'Unauthorized' });
      }

      // Get election
      const election = await prisma.election.findUnique({
        where: { id: body.electionId },
        include: {
          candidates: {
            where: { position: body.position },
            select: { id: true, user: { select: { name: true } } },
          },
        },
      });

      if (!election) {
        return reply.code(404).send({ message: 'Election not found' });
      }

      // Check if election supports ranked voting
      if (election.votingType !== 'RANKED_CHOICE') {
        return reply.code(400).send({ 
          message: 'This election does not support ranked-choice voting' 
        });
      }

      // Check if election is active
      if (election.status !== 'ACTIVE') {
        return reply.code(400).send({ message: 'This election is not currently active' });
      }

      // Check voter eligibility
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return reply.code(404).send({ message: 'User not found' });
      }

      const eligibility = checkVoterEligibility(user, election.eligibilityRules);
      if (!eligibility.eligible) {
        return reply.code(403).send({ message: eligibility.reason });
      }

      // Validate ballot
      const candidateIds = election.candidates.map((c) => c.id);
      const validation = validateRankedBallot(
        body.rankings,
        election.maxRankings,
        candidateIds
      );

      if (!validation.valid) {
        return reply.code(400).send({ message: validation.error });
      }

      // Check if user has already voted for this position
      const existingVote = await prisma.rankedVote.findUnique({
        where: {
          electionId_voterId_position: {
            electionId: body.electionId,
            voterId: userId,
            position: body.position,
          },
        },
      });

      if (existingVote) {
        return reply.code(400).send({
          message: `You have already voted for ${body.position} in this election`,
        });
      }

      // Generate verification code
      const verificationCode = generateVerificationCode();

      // Create ranked vote
      const rankedVote = await prisma.rankedVote.create({
        data: {
          electionId: body.electionId,
          voterId: userId,
          position: body.position,
          rankings: body.rankings,
          verificationCode,
        },
      });

      // Get first-choice candidate for confirmation email
      const firstChoice = body.rankings.find((r) => r.rank === 1);
      const firstChoiceCandidate = election.candidates.find(
        (c) => c.id === firstChoice?.candidateId
      );

      // Send confirmation email
      if (firstChoiceCandidate) {
        try {
          await sendVoteConfirmationEmail(
            user.email,
            user.name,
            firstChoiceCandidate.user.name,
            body.position,
            verificationCode
          );
        } catch (emailError) {
          console.error('Failed to send vote confirmation email:', emailError);
        }
      }

      return {
        message: `Ranked vote cast successfully for ${body.position}`,
        rankedVote,
        verificationCode,
        position: body.position,
      };
    } catch (error: any) {
      if (error.code === 'P2002') {
        return reply.code(400).send({
          message: 'You have already voted for this position in this election',
        });
      }
      if (error.name === 'ZodError') {
        return reply.code(400).send({ message: 'Invalid input', errors: error.errors });
      }
      console.error('Ranked vote error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get ranked-choice results for a position
  fastify.get('/ranked-results/:electionId/:position', {
    preHandler: authenticate,
  }, async (request, reply) => {
    try {
      const { electionId, position } = request.params as { electionId: string; position: string };

      const election = await prisma.election.findUnique({
        where: { id: electionId },
      });

      if (!election) {
        return reply.code(404).send({ message: 'Election not found' });
      }

      if (election.votingType !== 'RANKED_CHOICE') {
        return reply.code(400).send({
          message: 'This election does not use ranked-choice voting',
        });
      }

      const results = await calculateRankedChoiceResults(electionId, position);

      return {
        electionId,
        position,
        votingType: 'RANKED_CHOICE',
        results,
      };
    } catch (error) {
      console.error('Ranked results error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });
}
