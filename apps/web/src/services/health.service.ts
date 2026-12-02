import type { HealthStatusPayload } from '@wedora/shared-types';
import { apiRequest } from './api-client';

export function fetchApiHealth(): Promise<HealthStatusPayload> {
  return apiRequest<HealthStatusPayload>('/api/v1/health');
}
