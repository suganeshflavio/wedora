import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { prisma, type AppPrismaClient } from './config/prisma';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middlewares/error-handler';
import { requestContextMiddleware } from './middlewares/request-context';
import { createAdminRouter } from './modules/admin/admin.routes';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createChatRouter } from './modules/chat/chat.routes';
import { createContributionsRouter } from './modules/contributions/contributions.routes';
import { createGiftGoalsRouter } from './modules/gift-goals/gift-goals.routes';
import { createGuestsRouter } from './modules/guests/guests.routes';
import { healthRouter } from './modules/health/health.routes';
import {
  createEventInvitationsRouter,
  createPublicInvitationsRouter,
} from './modules/invitations/invitations.routes';
import { createMatchesRouter } from './modules/matches/matches.routes';
import { createMatchmakingRouter } from './modules/matchmaking/matchmaking.routes';
import { createOrganisationsRouter } from './modules/organisations/organisations.routes';
import { createPaymentsRouter } from './modules/payments/payments.routes';
import type { OtpSender } from './services/otp.service';
import type { RealtimeHub } from './sockets/realtime-hub';

export interface CreateAppOptions {
  db?: AppPrismaClient;
  otpSender?: OtpSender;
  realtime?: RealtimeHub;
}

export function createApp(options: CreateAppOptions = {}): express.Application {
  const db = options.db ?? prisma;
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestContextMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as express.Request).rawBody = buf;
      },
    }),
  );
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('combined'));
  }

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', createAuthRouter(db, options.otpSender));
  app.use('/api/v1/admin', createAdminRouter(db));
  app.use('/api/v1/organisations', createOrganisationsRouter(db));
  app.use('/api/v1/events', createEventInvitationsRouter(db));
  app.use('/api/v1/invitations', createPublicInvitationsRouter(db));
  app.use('/api/v1/guests', createGuestsRouter(db));
  app.use('/api/v1/matchmaking', createMatchmakingRouter(db, options.realtime));
  app.use('/api/v1/matches', createMatchesRouter(db, options.realtime));
  app.use('/api/v1/chat', createChatRouter(db, options.realtime));
  app.use('/api/v1/gift-goals', createGiftGoalsRouter(db));
  app.use('/api/v1/contributions', createContributionsRouter(db));
  app.use('/api/v1/payments', createPaymentsRouter(db));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
