import type { FastifyInstance } from 'fastify';

export interface VoteUpdatePayload {
  candidateId: number;
  candidateName: string;
  voteCount: number;
  timestamp: string;
}

// Store connected clients
const clients = new Set<any>();

export function setupWebSocket(fastify: FastifyInstance) {
  fastify.get('/ws', { websocket: true }, (connection, req) => {
    clients.add(connection);
    
    console.log('WebSocket client connected. Total clients:', clients.size);
    
    // Send initial connection message
    connection.socket.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to election results feed',
      timestamp: new Date().toISOString(),
    }));

    connection.socket.on('close', () => {
      clients.delete(connection);
      console.log('WebSocket client disconnected. Total clients:', clients.size);
    });

    connection.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(connection);
    });
  });
}

export function broadcastVoteUpdate(payload: VoteUpdatePayload) {
  const message = JSON.stringify({
    type: 'voteUpdate',
    data: payload,
  });

  clients.forEach((client) => {
    try {
      if (client.socket.readyState === 1) { // 1 = OPEN
        client.socket.send(message);
      }
    } catch (error) {
      console.error('Error broadcasting to client:', error);
    }
  });

  console.log(`Broadcasted vote update to ${clients.size} clients:`, payload);
}
