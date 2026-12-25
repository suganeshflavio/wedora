import { apiPaginatedRequest, apiRequest, buildQueryString } from './api-client';

export type BusinessType = 'PLANNER' | 'VENUE' | 'PHOTOGRAPHY' | 'MAKEUP' | 'CATERING' | 'MUSIC' | 'DECOR' | 'OTHER';
export type BusinessLeadStatus = 'NEW' | 'CONTACTED' | 'ONBOARDED' | 'CLOSED';

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  PLANNER: 'Wedding planner / event company',
  VENUE: 'Marriage hall / venue',
  PHOTOGRAPHY: 'Photography & films',
  MAKEUP: 'Makeup artist',
  CATERING: 'Caterer',
  MUSIC: 'DJ / band / musicians',
  DECOR: 'Decor & flowers',
  OTHER: 'Other wedding business',
};

export interface BusinessLeadInput {
  businessType: BusinessType;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  website?: string | null;
  message?: string | null;
  /** Honeypot; always empty for real people. */
  companyUrl?: string | null;
}

export interface BusinessLead {
  id: string;
  businessType: BusinessType;
  businessTypeLabel: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  website: string | null;
  message: string | null;
  status: BusinessLeadStatus;
  statusLabel: string;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBusinessLeadParams {
  status?: BusinessLeadStatus;
  businessType?: BusinessType;
  q?: string;
  page?: number;
  limit?: number;
}

export const createBusinessLead = (input: BusinessLeadInput) =>
  apiRequest<{ received: boolean }>('/api/v1/business-leads', { method: 'POST', body: JSON.stringify(input) });

export const fetchAdminBusinessLeads = (params: AdminBusinessLeadParams) =>
  apiPaginatedRequest<BusinessLead>(`/api/v1/admin/business-leads${buildQueryString({ ...params })}`);

export const updateAdminBusinessLead = (id: string, status: BusinessLeadStatus, adminNote: string | null) =>
  apiRequest<BusinessLead>(`/api/v1/admin/business-leads/${id}`, { method: 'PATCH', body: JSON.stringify({ status, adminNote }) });
