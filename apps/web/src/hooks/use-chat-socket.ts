'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { CONNECT_KEYS } from '@/hooks/use-connect';
import { webEnv } from '@/lib/env';
import { getStoredAccessToken } from '@/services/api-client';

export function useChatSocket(eventId: string, conversationId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!eventId || !conversationId) return;

    const token = getStoredAccessToken();
    const socket: Socket = io(webEnv.socketUrl, {
      withCredentials: true,
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      socket.emit('chat:join', { eventId, conversationId });
    });

    socket.on('chat:message', () => {
      void queryClient.invalidateQueries({
        queryKey: CONNECT_KEYS.messages(eventId, conversationId),
      });
      void queryClient.invalidateQueries({
        queryKey: CONNECT_KEYS.conversations(eventId),
      });
    });

    socket.on('match:unmatched', () => {
      void queryClient.invalidateQueries({ queryKey: ['connect', eventId] });
    });

    return () => {
      socket.emit('chat:leave', { conversationId });
      socket.disconnect();
    };
  }, [eventId, conversationId, queryClient]);
}
