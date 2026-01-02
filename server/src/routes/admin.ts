import { FastifyInstance } from 'fastify';
import { prisma } from '../db/prisma';
import { authenticate } from '../middleware/auth';
import { createAuditLog } from '../utils/audit.js';

export async function adminRoutes(fastify: FastifyInstance) {
  // Get all users
  fastify.get('/users', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    
    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          department: true,
          yearOfResidency: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return users;
    } catch (error) {
      console.error('Error fetching users:', error);
      return reply.status(500).send({ error: 'Failed to fetch users' });
    }
  });

  // Get stats
  fastify.get('/stats', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    
    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const [totalUsers, totalCandidates, totalVotes, votedUsers] = await Promise.all([
        prisma.user.count(),
        prisma.candidate.count(),
        prisma.vote.count(),
        prisma.vote.groupBy({ by: ['voterId'], _count: true }),
      ]);
      
      const usersWhoVoted = votedUsers.length;

      const voterTurnout = totalUsers > 0 ? (usersWhoVoted / totalUsers) * 100 : 0;

      return {
        totalUsers,
        totalCandidates,
        totalVotes,
        voterTurnout,
      };
    } catch (error) {
      console.error('Error fetching stats:', error);
      return reply.status(500).send({ error: 'Failed to fetch stats' });
    }
  });

  // Get analytics data
  fastify.get('/analytics', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    
    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      // Get votes by department
      const usersByDepartment = await prisma.user.groupBy({
        by: ['department'],
        _count: {
          id: true,
        },
        where: {
          department: {
            not: null,
          },
        },
      });

      const votedByDepartment = await prisma.vote.groupBy({
        by: ['voterId'],
      });
      
      const voterIds = votedByDepartment.map(v => v.voterId);
      const votedByDept = await prisma.user.groupBy({
        by: ['department'],
        _count: {
          id: true,
        },
        where: {
          id: { in: voterIds },
          department: {
            not: null,
          },
        },
      });

      const departmentData = usersByDepartment.map(dept => {
        const voted = votedByDept.find(v => v.department === dept.department)?._count.id || 0;
        return {
          department: dept.department || 'Unknown',
          total: dept._count.id,
          voted: voted,
          turnout: dept._count.id > 0 ? (voted / dept._count.id) * 100 : 0,
        };
      });

      // Get votes by year
      const usersByYear = await prisma.user.groupBy({
        by: ['yearOfResidency'],
        _count: {
          id: true,
        },
        where: {
          yearOfResidency: {
            not: null,
          },
        },
      });

      const votedByYear = await prisma.user.groupBy({
        by: ['yearOfResidency'],
        _count: {
          id: true,
        },
        where: {
          id: { in: voterIds },
          yearOfResidency: {
            not: null,
          },
        },
      });

      const yearData = usersByYear.map(year => {
        const voted = votedByYear.find(v => v.yearOfResidency === year.yearOfResidency)?._count.id || 0;
        return {
          year: `Year ${year.yearOfResidency}`,
          total: year._count.id,
          voted: voted,
          turnout: year._count.id > 0 ? (voted / year._count.id) * 100 : 0,
        };
      }).sort((a, b) => parseInt(a.year.replace('Year ', '')) - parseInt(b.year.replace('Year ', '')));

      // Get role distribution
      const roleDistribution = await prisma.user.groupBy({
        by: ['role'],
        _count: {
          id: true,
        },
      });

      const roleData = roleDistribution.map(role => ({
        role: role.role,
        count: role._count.id,
      }));

      return {
        departmentData,
        yearData,
        roleData,
      };
    } catch (error) {
      console.error('Error fetching analytics:', error);
      return reply.status(500).send({ error: 'Failed to fetch analytics' });
    }
  });

  // Delete user
  fastify.delete('/users/:id', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    
    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      // Check if user is admin (cannot delete admins)
      const targetUser = await prisma.user.findUnique({ where: { id } });
      if (!targetUser) {
        return reply.status(404).send({ error: 'User not found' });
      }

      if (targetUser.role === 'ADMIN') {
        return reply.status(403).send({ error: 'Cannot delete admin users' });
      }

      // Delete in transaction to handle cascading deletes
      await prisma.$transaction(async (tx) => {
        // Delete votes first
        await tx.vote.deleteMany({ where: { userId: id } });
        
        // Delete candidate record if exists
        await tx.candidate.deleteMany({ where: { userId: id } });
        
        // Delete user
        await tx.user.delete({ where: { id } });
      });

      // Create audit log
      await createAuditLog({
        userId: user.userId,
        action: 'DELETE_USER',
        entity: 'User',
        entityId: id,
        changes: {
          deletedUser: {
            email: targetUser.email,
            name: targetUser.name,
            role: targetUser.role,
          },
        },
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
      });

      return { message: 'User deleted successfully' };
    } catch (error) {
      console.error('Error deleting user:', error);
      return reply.status(500).send({ error: 'Failed to delete user' });
    }
  });

  // Reset user vote
  fastify.post('/users/:id/reset-vote', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;
    const { id } = request.params as { id: string };
    
    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const targetUser = await prisma.user.findUnique({ where: { id } });
      if (!targetUser) {
        return reply.status(404).send({ error: 'User not found' });
      }

      await prisma.$transaction(async (tx) => {
        // Delete user's vote
        await tx.vote.deleteMany({ where: { userId: id } });
        
        // Update hasVoted flag
        await tx.user.update({
          where: { id },
          data: { hasVoted: false },
        });
      });

      // Create audit log
      await createAuditLog({
        userId: user.userId,
        action: 'RESET_VOTE',
        entity: 'User',
        entityId: id,
        changes: {
          affectedUser: {
            email: targetUser.email,
            name: targetUser.name,
          },
          previousState: { hasVoted: targetUser.hasVoted },
          newState: { hasVoted: false },
        },
        ipAddress: request.ip,
        userAgent: request.headers['user-agent'],
      });

      return { message: 'Vote reset successfully' };
    } catch (error) {
      console.error('Error resetting vote:', error);
      return reply.status(500).send({ error: 'Failed to reset vote' });
    }
  });
}
