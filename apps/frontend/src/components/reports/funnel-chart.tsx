import { Loader2 } from 'lucide-react';
import { FunnelStage } from '@/lib/reports-api';

interface FunnelChartProps {
  funnel: FunnelStage[] | undefined;
  loading: boolean;
}

/** Funnel chart for the reports page (SnowUI palette, semantic tokens). */
export function FunnelChart({ funnel, loading }: FunnelChartProps) {
  // Quy mô chuẩn hoá = newCount lớn nhất trong TOÀN BỘ danh sách (chống chia 0).
  // Cũ: lấy newCount của job ĐẦU → job đầu = 0 ⇒ mẫu 1 ⇒ 20000%.
  const maxNewCount = Math.max(1, ...(funnel ?? []).map((f) => f.newCount || 0));
  const pct = (count: number) => `${Math.min(100, (count / maxNewCount) * 100)}%`;
  return (
    <div className="snow-card p-8 flex flex-col flex-1">
      <h3 className="text-sm font-bold text-foreground mb-8">
        Phễu Tuyển Dụng (Funnel)
      </h3>

      <div className="flex-1 space-y-6">
        {loading ? (
          <div className="py-12 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground/30" />
          </div>
        ) : funnel?.length ? (
          funnel.map((item) => (
            <div key={item.jobTitle} className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-foreground">
                <span className="opacity-60">{item.jobTitle}</span>
                <span>{item.total} đơn</span>
              </div>
              <div className="flex gap-1 h-4 rounded-full overflow-hidden bg-secondary">
                {item.newCount > 0 && (
                  <div
                    className="bg-blue-200 h-full"
                    style={{ width: pct(item.newCount) }}
                  />
                )}
                {item.screeningCount > 0 && (
                  <div
                    className="bg-blue-300 h-full"
                    style={{ width: pct(item.screeningCount) }}
                  />
                )}
                {item.interviewCount > 0 && (
                  <div
                    className="bg-indigo-200 h-full"
                    style={{ width: pct(item.interviewCount) }}
                  />
                )}
                {item.offerCount > 0 && (
                  <div
                    className="bg-amber-200 h-full"
                    style={{ width: pct(item.offerCount) }}
                  />
                )}
                {item.hiredCount > 0 && (
                  <div
                    className="bg-emerald-300 h-full"
                    style={{ width: pct(item.hiredCount) }}
                  />
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="py-12 text-center text-xs text-muted-foreground/40">
            Chưa có dữ liệu phễu
          </div>
        )}
      </div>
    </div>
  );
}
