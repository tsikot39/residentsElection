import { FastifyRequest, FastifyReply } from 'fastify';

export interface AuthRequest extends FastifyRequest {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
}

export async function authenticate(request: AuthRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.code(401).send({ message: 'Unauthorized' });
  }
}

export function requireRole(roles: string[]) {
  return async (request: AuthRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      if (!request.user || !roles.includes(request.user.role)) {
        reply.code(403).send({ message: 'Forbidden' });
      }
    } catch (err) {
      reply.code(401).send({ message: 'Unauthorized' });
    }
  };
}
