import type { ElementType } from 'react';
import { BarChart3, Target, TrendingUp } from 'lucide-react';
import { ReportsDashboard, FunnelStage } from '@/lib/reports-api';

interface ReportKpiCardsProps {
  dashboard: ReportsDashboard | undefined;
  funnel: FunnelStage[] | undefined;
  loadingDashboard: boolean;
}

interface KpiDef {
  title: string;
  value: string | number;
  change: string;
  icon: ElementType;
}

function buildKpis(
  dashboard: ReportsDashboard | undefined,
  funnel: FunnelStage[] | undefined,
  loadingDashboard: boolean,
): KpiDef[] {
  const totalApps = dashboard?.totalApplications ?? 1;
  const totalHired = funnel?.reduce((s, f) => s + (f.hiredCount || 0), 0) ?? 0;
  const conversionRate =
    totalApps > 0 ? ((totalHired / totalApps) * 100).toFixed(1) : '0';

  return [
    {
      title: 'Tỷ lệ chuyển đổi',
      value: `${conversionRate}%`,
      change: `${totalHired} người được tuyển`,
      icon: Target },
    {
      title: 'Tổng hồ sơ',
      value: loadingDashboard ? '...' : totalApps,
      change: `${dashboard?.totalCandidates ?? 0} ứng viên`,
      icon: TrendingUp },
    {
      title: 'Phỏng vấn chờ',
      value: dashboard?.pendingInterviews ?? 0,
      change: `${dashboard?.totalJobs ?? 0} tin đang mở`,
      icon: BarChart3 },
  ];
}

/** KPI summary tiles for the reports dashboard (SnowUI, semantic tokens). */
export function ReportKpiCards({
  dashboard,
  funnel,
  loadingDashboard }: ReportKpiCardsProps) {
  const kpis = buildKpis(dashboard, funnel, loadingDashboard);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {kpis.map((kpi) => (
        <div
          key={kpi.title}
          className="snow-card p-6 flex items-center justify-between"
        >
          <div>
            <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest mb-1">
              {kpi.title}
            </p>
            <div className="text-2xl font-bold text-foreground">
              {kpi.value}
            </div>
            <p className="text-[10px] font-bold text-muted-foreground/50 mt-1">
              {kpi.change}
            </p>
          </div>
          <div className="w-12 h-12 rounded-[14px] flex items-center justify-center bg-secondary text-foreground">
            <kpi.icon className="w-6 h-6" />
          </div>
        </div>
      ))}
    </div>
  );
}
