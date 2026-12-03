import api from '@/lib/api';

export interface ReportsDashboard {
  totalApplications: number;
  totalCandidates: number;
  totalJobs: number;
  pendingInterviews: number;
  hired: number;
  rejected: number;
  inProgress: number;
}

export interface FunnelStage {
  jobTitle: string;
  total: number;
  newCount: number;
  screeningCount: number;
  interviewCount: number;
  offerCount: number;
  hiredCount: number;
}

export interface SourceStat {
  source: string;
  count: number;
}

/**
 * Report data layer.
 * All calls go through the BFF (`apps/api`) which proxies to the NestJS backend
 * (`apps/backend`, port 7860) for `/reports/*`. The BFF response interceptor in
 * `api.ts` unwraps the `{ success, data }` envelope, so each method returns the
 * raw payload directly.
 */
export const reportsApi = {
  async getDashboard(): Promise<ReportsDashboard> {
    const res = await api.get('/reports/dashboard');
    return res.data;
  },

  async getFunnel(): Promise<FunnelStage[]> {
    const res = await api.get('/reports/funnel');
    return res.data;
  },

  async getSources(): Promise<SourceStat[]> {
    const res = await api.get('/reports/sources');
    return res.data;
  } };
