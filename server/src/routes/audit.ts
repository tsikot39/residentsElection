import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { authenticate } from '../middleware/auth.js';

const querySchema = z.object({
  action: z.string().optional(),
  entity: z.string().optional(),
  userId: z.string().optional(),
  limit: z.string().optional(),
  offset: z.string().optional(),
});

export async function auditRoutes(fastify: FastifyInstance) {
  // Get audit logs (Admin only)
  fastify.get('/', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const query = querySchema.parse(request.query);
      const limit = parseInt(query.limit || '50');
      const offset = parseInt(query.offset || '0');

      const where: any = {};
      
      if (query.action) {
        where.action = query.action;
      }
      
      if (query.entity) {
        where.entity = query.entity;
      }
      
      if (query.userId) {
        where.userId = query.userId;
      }

      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          include: {
            user: {
              select: {
                name: true,
                email: true,
                role: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: limit,
          skip: offset,
        }),
        prisma.auditLog.count({ where }),
      ]);

      return {
        logs,
        total,
        limit,
        offset,
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      console.error('Error fetching audit logs:', error);
      return reply.status(500).send({ error: 'Failed to fetch audit logs' });
    }
  });

  // Get audit log stats (Admin only)
  fastify.get('/stats', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const [actionCounts, recentActivity] = await Promise.all([
        prisma.auditLog.groupBy({
          by: ['action'],
          _count: {
            id: true,
          },
        }),
        prisma.auditLog.findMany({
          take: 10,
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        }),
      ]);

      const actionStats = actionCounts.map(item => ({
        action: item.action,
        count: item._count.id,
      }));

      return {
        actionStats,
        recentActivity,
      };
    } catch (error) {
      console.error('Error fetching audit log stats:', error);
      return reply.status(500).send({ error: 'Failed to fetch audit log stats' });
    }
  });

  // Export audit logs as CSV (Admin only)
  fastify.get('/export', { preHandler: [authenticate] }, async (request, reply) => {
    const user = (request as any).user;

    if (user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const logs = await prisma.auditLog.findMany({
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // Generate CSV
      const headers = ['Date', 'User', 'Email', 'Action', 'Entity', 'Entity ID', 'IP Address'];
      const rows = logs.map(log => [
        new Date(log.createdAt).toISOString(),
        log.user.name,
        log.user.email,
        log.action,
        log.entity,
        log.entityId || '',
        log.ipAddress || '',
      ]);

      const csv = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
      ].join('\n');

      reply.header('Content-Type', 'text/csv');
      reply.header('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString()}.csv"`);
      return csv;
    } catch (error) {
      console.error('Error exporting audit logs:', error);
      return reply.status(500).send({ error: 'Failed to export audit logs' });
    }
  });
}
