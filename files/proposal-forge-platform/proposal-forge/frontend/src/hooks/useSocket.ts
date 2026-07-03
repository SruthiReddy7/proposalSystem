import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

export interface AgentProgressEvent {
  agent: string;
  message: string;
  progress: number;
  timestamp: string;
}

export interface PipelineEvent {
  projectId: string;
  success?: boolean;
  totalTokensUsed?: number;
  totalTimeMs?: number;
  timestamp: string;
}

interface UseSocketOptions {
  projectId: string;
  onAgentProgress?: (event: AgentProgressEvent) => void;
  onAgentStarted?: (event: { agent: string; timestamp: string }) => void;
  onAgentCompleted?: (event: { agent: string; success: boolean; tokensUsed: number; timestamp: string }) => void;
  onPipelineStarted?: (event: PipelineEvent) => void;
  onPipelineCompleted?: (event: PipelineEvent) => void;
}

export function useSocket({
  projectId,
  onAgentProgress,
  onAgentStarted,
  onAgentCompleted,
  onPipelineStarted,
  onPipelineCompleted,
}: UseSocketOptions) {
  const socketRef = useRef<Socket | null>(null);

  const connect = useCallback(() => {
    socketRef.current = io(import.meta.env.VITE_WS_URL || '', {
      path: '/socket.io',
      transports: ['websocket'],
    });

    socketRef.current.on('connect', () => {
      socketRef.current?.emit('join:project', projectId);
    });

    if (onAgentProgress) socketRef.current.on('agent:progress', onAgentProgress);
    if (onAgentStarted) socketRef.current.on('agent:started', onAgentStarted);
    if (onAgentCompleted) socketRef.current.on('agent:completed', onAgentCompleted);
    if (onPipelineStarted) socketRef.current.on('pipeline:started', onPipelineStarted);
    if (onPipelineCompleted) socketRef.current.on('pipeline:completed', onPipelineCompleted);
  }, [projectId, onAgentProgress, onAgentStarted, onAgentCompleted, onPipelineStarted, onPipelineCompleted]);

  const disconnect = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return { socket: socketRef.current, disconnect, connect };
}
