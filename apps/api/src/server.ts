import http from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { startEmailNotificationWorker } from './jobs/email-notifications.job';
import { attachChatSocketServer } from './sockets/chat.socket';
import { createDeferredRealtimeHub } from './sockets/realtime-hub';

function bootstrap(): void {
  const realtime = createDeferredRealtimeHub();
  const app = createApp({ db: prisma, realtime });
  const httpServer = http.createServer(app);

  attachChatSocketServer(httpServer, prisma, realtime);

  const stopEmailWorker = env.EMAIL_NOTIFICATIONS_ENABLED
    ? startEmailNotificationWorker(prisma)
    : () => undefined;

  httpServer.listen(env.PORT, () => {
    console.info(`Wedora API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (): void => {
    stopEmailWorker();
    httpServer.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap();
