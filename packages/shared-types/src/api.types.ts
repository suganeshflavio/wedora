export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  requestId?: string;
}

export interface ApiResponse<TData> {
  success: boolean;
  data: TData | null;
  error: ApiErrorPayload | null;
  timestamp: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResponse<TItem> {
  success: boolean;
  data: TItem[];
  meta: PaginationMeta;
  error: ApiErrorPayload | null;
  timestamp: string;
}

export interface HealthStatusPayload {
  service: string;
  status: 'ok' | 'degraded';
  environment: string;
  uptimeSeconds: number;
  version: string;
}
