import { Router } from 'express';
import type { HealthStatusPayload } from '@wedora/shared-types';
import { env } from '../../config/env';
import { sendSuccess } from '../../utils/api-response';

export const healthRouter = Router();

/**
 * @openapi
 * /api/v1/health:
 *   get:
 *     summary: Service liveness health check
 *     tags: [System]
 *     responses:
 *       200:
 *         description: API server is healthy
 */
healthRouter.get('/', (_req, res) => {
  const payload: HealthStatusPayload = {
    service: 'wedora-api',
    status: 'ok',
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    version: '1.0.0',
  };

  sendSuccess(res, payload);
});
