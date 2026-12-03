'use client';

import { useQuery } from '@tanstack/react-query';
import { reportsApi, ReportsDashboard, FunnelStage, SourceStat } from '@/lib/reports-api';
import { ReportKpiCards } from '@/components/reports/report-kpi-cards';
import { FunnelChart } from '@/components/reports/funnel-chart';
import { SourcesChart } from '@/components/reports/sources-chart';

export default function ReportsPage() {
  const {
    data: dashboard,
    isLoading: loadingDashboard,
    error: errorDashboard } = useQuery<ReportsDashboard>({
    queryKey: ['reports-dashboard'],
    queryFn: () => reportsApi.getDashboard() });

  const {
    data: funnel,
    isLoading: loadingFunnel,
    error: errorFunnel } = useQuery<FunnelStage[]>({
    queryKey: ['reports-funnel'],
    queryFn: () => reportsApi.getFunnel() });

  const {
    data: sources,
    isLoading: loadingSources,
    error: errorSources } = useQuery<SourceStat[]>({
    queryKey: ['reports-sources'],
    queryFn: () => reportsApi.getSources() });

  const isLoading = loadingDashboard || loadingFunnel || loadingSources;
  const hasError = errorDashboard || errorFunnel || errorSources;

  return (
    <div className="h-full flex flex-col space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Báo Cáo & Thống Kê</h2>
          <p className="text-xs font-medium text-muted-foreground/50 uppercase tracking-widest mt-1">
            Phân tích hiệu quả tuyển dụng toàn hệ thống
          </p>
        </div>
      </div>

      {hasError && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-[16px] p-6 text-center">
          <p className="text-sm font-bold text-destructive">
            Không thể tải dữ liệu báo cáo
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Vui lòng thử lại sau hoặc liên hệ quản trị viên.
          </p>
        </div>
      )}

      {!isLoading && !hasError && (
        <ReportKpiCards
          dashboard={dashboard}
          funnel={funnel}
          loadingDashboard={loadingDashboard}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <FunnelChart
          funnel={funnel}
          loading={loadingFunnel}
        />
        <SourcesChart sources={sources} loading={loadingSources} />
      </div>
    </div>
  );
}
