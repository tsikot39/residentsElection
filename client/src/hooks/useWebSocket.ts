import { useEffect, useRef, useState } from 'react';

interface VoteUpdate {
  candidateId: number;
  candidateName: string;
  voteCount: number;
  timestamp: string;
}

interface WebSocketMessage {
  type: 'connected' | 'voteUpdate';
  data?: VoteUpdate;
  message?: string;
  timestamp?: string;
}

export function useWebSocket(url: string, onVoteUpdate?: (update: VoteUpdate) => void) {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    function connect() {
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('WebSocket connected');
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const message: WebSocketMessage = JSON.parse(event.data);
            
            if (message.type === 'connected') {
              console.log('WebSocket:', message.message);
            } else if (message.type === 'voteUpdate' && message.data) {
              console.log('Vote update received:', message.data);
              onVoteUpdate?.(message.data);
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
        };

        ws.onclose = () => {
          console.log('WebSocket disconnected');
          setIsConnected(false);
          
          // Attempt to reconnect after 5 seconds
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log('Attempting to reconnect WebSocket...');
            connect();
          }, 5000);
        };
      } catch (error) {
        console.error('Error creating WebSocket:', error);
      }
    }

    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [url, onVoteUpdate]);

  return { isConnected };
}
