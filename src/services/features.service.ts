import type { FeatureKey } from '@/lib/features';
import { apiRequest } from './api-client';

export interface AdminFeatureItem {
  key: FeatureKey;
  label: string;
  description: string;
  enabled: boolean;
}

export interface AdminFeatures {
  items: AdminFeatureItem[];
  updatedAt: string | null;
  updatedBy: string | null;
}

export const fetchFeatures = () => apiRequest<{ features: Record<FeatureKey, boolean> }>('/api/v1/features');
export const fetchAdminFeatures = () => apiRequest<AdminFeatures>('/api/v1/admin/features');
export const updateAdminFeatures = (features: Partial<Record<FeatureKey, boolean>>) =>
  apiRequest<AdminFeatures>('/api/v1/admin/features', { method: 'PUT', body: JSON.stringify({ features }) });
