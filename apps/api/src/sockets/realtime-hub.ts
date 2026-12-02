import type { Server as SocketIOServer } from 'socket.io';

export interface RealtimeHub {
  emitToUser(userId: string, event: string, payload: unknown): void;
  emitToConversation(conversationId: string, event: string, payload: unknown): void;
  bind?(io: SocketIOServer): void;
}

export function createDeferredRealtimeHub(): RealtimeHub {
  let boundIo: SocketIOServer | null = null;

  return {
    bind(io: SocketIOServer) {
      boundIo = io;
    },
    emitToUser(userId, event, payload) {
      boundIo?.to(`user:${userId}`).emit(event, payload);
    },
    emitToConversation(conversationId, event, payload) {
      boundIo?.to(`conv:${conversationId}`).emit(event, payload);
    },
  };
}

export const noopRealtimeHub: RealtimeHub = {
  emitToUser() {},
  emitToConversation() {},
};
