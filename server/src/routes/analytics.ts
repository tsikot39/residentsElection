import { FastifyInstance } from 'fastify';
import { prisma } from '../db/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';

export async function analyticsRoutes(fastify: FastifyInstance) {
  // Get overall election statistics
  fastify.get('/overview', {
    preHandler: [authenticate, requireRole(['ADMIN'])],
  }, async (request, reply) => {
    try {
      const { electionId } = request.query as { electionId?: string };

      // Get election or use active one
      const election = electionId
        ? await prisma.election.findUnique({ where: { id: electionId } })
        : await prisma.election.findFirst({ where: { status: 'ACTIVE' } });

      if (!election) {
        return reply.code(404).send({ message: 'No election found' });
      }

      // Get total users
      const totalUsers = await prisma.user.count({
        where: { role: { in: ['VOTER', 'CANDIDATE'] } },
      });

      // Get voters who voted (unique by voterId for this election)
      const uniqueVoters = await prisma.vote.findMany({
        where: { electionId: election.id },
        distinct: ['voterId'],
        select: { voterId: true },
      });

      const totalVotes = await prisma.vote.count({
        where: { electionId: election.id },
      });

      const totalCandidates = await prisma.candidate.count({
        where: { electionId: election.id },
      });

      const participationRate = totalUsers > 0 
        ? ((uniqueVoters.length / totalUsers) * 100).toFixed(2)
        : '0';

      return {
        election,
        totalUsers,
        totalVoters: uniqueVoters.length,
        totalVotes,
        totalCandidates,
        totalPositions: election.positions.length,
        participationRate: parseFloat(participationRate),
        averageVotesPerPosition: election.positions.length > 0
          ? (totalVotes / election.positions.length).toFixed(2)
          : '0',
      };
    } catch (error) {
      console.error('Analytics overview error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get participation by department
  fastify.get('/participation/department', {
    preHandler: [authenticate, requireRole(['ADMIN'])],
  }, async (request, reply) => {
    try {
      const { electionId } = request.query as { electionId?: string };

      const election = electionId
        ? await prisma.election.findUnique({ where: { id: electionId } })
        : await prisma.election.findFirst({ where: { status: 'ACTIVE' } });

      if (!election) {
        return reply.code(404).send({ message: 'No election found' });
      }

      // Get all users grouped by department
      const departments = await prisma.user.groupBy({
        by: ['department'],
        where: {
          role: { in: ['VOTER', 'CANDIDATE'] },
          department: { not: null },
        },
        _count: { id: true },
      });

      // Get voters by department
      const votersByDepartment = await prisma.$queryRaw<Array<{ department: string; count: bigint }>>`
        SELECT DISTINCT u.department, COUNT(DISTINCT v."voterId") as count
        FROM votes v
        JOIN users u ON v."voterId" = u.id
        WHERE v."electionId" = ${election.id}
          AND u.department IS NOT NULL
        GROUP BY u.department
      `;

      const stats = departments.map(dept => {
        const voted = votersByDepartment.find(v => v.department === dept.department);
        const votedCount = voted ? Number(voted.count) : 0;
        const total = dept._count.id;
        const rate = total > 0 ? ((votedCount / total) * 100).toFixed(2) : '0';

        return {
          department: dept.department || 'Unknown',
          totalUsers: total,
          voted: votedCount,
          notVoted: total - votedCount,
          participationRate: parseFloat(rate),
        };
      });

      return stats.sort((a, b) => b.participationRate - a.participationRate);
    } catch (error) {
      console.error('Department participation error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get participation by year of residency
  fastify.get('/participation/year', {
    preHandler: [authenticate, requireRole(['ADMIN'])],
  }, async (request, reply) => {
    try {
      const { electionId } = request.query as { electionId?: string };

      const election = electionId
        ? await prisma.election.findUnique({ where: { id: electionId } })
        : await prisma.election.findFirst({ where: { status: 'ACTIVE' } });

      if (!election) {
        return reply.code(404).send({ message: 'No election found' });
      }

      // Get all users grouped by year
      const years = await prisma.user.groupBy({
        by: ['yearOfResidency'],
        where: {
          role: { in: ['VOTER', 'CANDIDATE'] },
          yearOfResidency: { not: null },
        },
        _count: { id: true },
      });

      // Get voters by year
      const votersByYear = await prisma.$queryRaw<Array<{ yearOfResidency: number; count: bigint }>>`
        SELECT DISTINCT u."yearOfResidency", COUNT(DISTINCT v."voterId") as count
        FROM votes v
        JOIN users u ON v."voterId" = u.id
        WHERE v."electionId" = ${election.id}
          AND u."yearOfResidency" IS NOT NULL
        GROUP BY u."yearOfResidency"
      `;

      const stats = years.map(year => {
        const voted = votersByYear.find(v => v.yearOfResidency === year.yearOfResidency);
        const votedCount = voted ? Number(voted.count) : 0;
        const total = year._count.id;
        const rate = total > 0 ? ((votedCount / total) * 100).toFixed(2) : '0';

        return {
          year: year.yearOfResidency || 0,
          totalUsers: total,
          voted: votedCount,
          notVoted: total - votedCount,
          participationRate: parseFloat(rate),
        };
      });

      return stats.sort((a, b) => a.year - b.year);
    } catch (error) {
      console.error('Year participation error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get voting timeline (votes over time)
  fastify.get('/timeline', {
    preHandler: [authenticate, requireRole(['ADMIN'])],
  }, async (request, reply) => {
    try {
      const { electionId, interval = 'hour' } = request.query as { 
        electionId?: string;
        interval?: 'hour' | 'day';
      };

      const election = electionId
        ? await prisma.election.findUnique({ where: { id: electionId } })
        : await prisma.election.findFirst({ where: { status: 'ACTIVE' } });

      if (!election) {
        return reply.code(404).send({ message: 'No election found' });
      }

      const votes = await prisma.vote.findMany({
        where: { electionId: election.id },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      });

      // Group votes by time interval
      const timeline: Record<string, number> = {};
      
      votes.forEach(vote => {
        const date = new Date(vote.createdAt);
        let key: string;
        
        if (interval === 'hour') {
          key = `${date.toISOString().split('T')[0]} ${date.getHours()}:00`;
        } else {
          key = date.toISOString().split('T')[0];
        }
        
        timeline[key] = (timeline[key] || 0) + 1;
      });

      const data = Object.entries(timeline).map(([time, count]) => ({
        time,
        votes: count,
        cumulative: 0, // Will be calculated below
      }));

      // Calculate cumulative
      let cumulative = 0;
      data.forEach(item => {
        cumulative += item.votes;
        item.cumulative = cumulative;
      });

      return data;
    } catch (error) {
      console.error('Timeline error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get position-wise statistics
  fastify.get('/positions', {
    preHandler: [authenticate, requireRole(['ADMIN'])],
  }, async (request, reply) => {
    try {
      const { electionId } = request.query as { electionId?: string };

      const election = electionId
        ? await prisma.election.findUnique({ where: { id: electionId } })
        : await prisma.election.findFirst({ where: { status: 'ACTIVE' } });

      if (!election) {
        return reply.code(404).send({ message: 'No election found' });
      }

      const positionStats = await Promise.all(
        election.positions.map(async (position) => {
          const candidates = await prisma.candidate.count({
            where: { electionId: election.id, position },
          });

          const votes = await prisma.vote.count({
            where: { electionId: election.id, position },
          });

          const uniqueVoters = await prisma.vote.findMany({
            where: { electionId: election.id, position },
            distinct: ['voterId'],
            select: { voterId: true },
          });

          return {
            position,
            candidates,
            totalVotes: votes,
            uniqueVoters: uniqueVoters.length,
            averageVotesPerCandidate: candidates > 0 ? (votes / candidates).toFixed(2) : '0',
          };
        })
      );

      return positionStats;
    } catch (error) {
      console.error('Position stats error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Export detailed report
  fastify.get('/export', {
    preHandler: [authenticate, requireRole(['ADMIN'])],
  }, async (request, reply) => {
    try {
      const { electionId, format = 'json' } = request.query as { 
        electionId?: string;
        format?: 'json' | 'csv';
      };

      const election = electionId
        ? await prisma.election.findUnique({ where: { id: electionId } })
        : await prisma.election.findFirst({ where: { status: 'ACTIVE' } });

      if (!election) {
        return reply.code(404).send({ message: 'No election found' });
      }

      // Get comprehensive data
      const votes = await prisma.vote.findMany({
        where: { electionId: election.id },
        include: {
          voter: {
            select: {
              department: true,
              yearOfResidency: true,
            },
          },
          candidate: {
            include: {
              user: {
                select: { name: true },
              },
            },
          },
        },
      });

      if (format === 'csv') {
        const csvRows = [
          ['Vote ID', 'Position', 'Candidate', 'Voter Department', 'Voter Year', 'Voted At'].join(','),
          ...votes.map(vote => [
            vote.id,
            vote.position,
            vote.candidate.user.name,
            vote.voter.department || 'N/A',
            vote.voter.yearOfResidency || 'N/A',
            vote.createdAt.toISOString(),
          ].join(',')),
        ];

        reply.header('Content-Type', 'text/csv');
        reply.header('Content-Disposition', `attachment; filename="election-report-${election.id}.csv"`);
        return csvRows.join('\n');
      }

      return {
        election,
        totalVotes: votes.length,
        votes: votes.map(v => ({
          id: v.id,
          position: v.position,
          candidate: v.candidate.user.name,
          voterDepartment: v.voter.department,
          voterYear: v.voter.yearOfResidency,
          votedAt: v.createdAt,
        })),
      };
    } catch (error) {
      console.error('Export error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });

  // Get candidate performance analytics
  fastify.get('/candidates/performance', {
    preHandler: [authenticate, requireRole(['ADMIN'])],
  }, async (request, reply) => {
    try {
      const { electionId } = request.query as { electionId?: string };

      const election = electionId
        ? await prisma.election.findUnique({ where: { id: electionId } })
        : await prisma.election.findFirst({ where: { status: 'ACTIVE' } });

      if (!election) {
        return reply.code(404).send({ message: 'No election found' });
      }

      const candidates = await prisma.candidate.findMany({
        where: { electionId: election.id },
        include: {
          user: {
            select: {
              name: true,
              department: true,
              yearOfResidency: true,
            },
          },
          votes: {
            include: {
              voter: {
                select: {
                  department: true,
                  yearOfResidency: true,
                },
              },
            },
          },
        },
      });

      const performance = candidates.map(candidate => {
        const votesByDepartment: Record<string, number> = {};
        const votesByYear: Record<number, number> = {};

        candidate.votes.forEach(vote => {
          if (vote.voter.department) {
            votesByDepartment[vote.voter.department] = 
              (votesByDepartment[vote.voter.department] || 0) + 1;
          }
          if (vote.voter.yearOfResidency) {
            votesByYear[vote.voter.yearOfResidency] = 
              (votesByYear[vote.voter.yearOfResidency] || 0) + 1;
          }
        });

        return {
          id: candidate.id,
          name: candidate.user.name,
          position: candidate.position,
          department: candidate.user.department,
          year: candidate.user.yearOfResidency,
          totalVotes: candidate.votes.length,
          votesByDepartment,
          votesByYear,
          strongestDepartment: Object.entries(votesByDepartment).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None',
          strongestYear: Object.entries(votesByYear).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None',
        };
      });

      return performance.sort((a, b) => b.totalVotes - a.totalVotes);
    } catch (error) {
      console.error('Candidate performance error:', error);
      return reply.code(500).send({ message: 'Internal server error' });
    }
  });
}
