import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SourceStat } from '@/lib/reports-api';

interface SourcesChartProps {
  sources: SourceStat[] | undefined;
  loading: boolean;
}

const ringColors = [
  'bg-blue-200',
  'bg-indigo-200',
  'bg-sky-200',
  'bg-emerald-300',
  'bg-amber-200',
];

/** Sources breakdown donut for the reports page (SnowUI palette). */
export function SourcesChart({ sources, loading }: SourcesChartProps) {
  const total = sources?.reduce((s, c) => s + c.count, 0) ?? 0;

  return (
    <div className="snow-card p-8 flex flex-col flex-1">
      <h3 className="text-sm font-bold text-foreground mb-6">
        Phân Bổ Nguồn Ứng Viên
      </h3>

      <div className="flex-1 flex flex-col items-center justify-center">
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground/30" />
        ) : sources?.length ? (
          <>
            <div
              className={cn(
                'relative w-48 h-48 rounded-full border-[20px] border-secondary flex items-center justify-center mb-8',
                'border-t-blue-200 border-r-sky-200',
              )}
            >
              <div className="text-center">
                <span className="text-2xl font-bold text-foreground">{total}</span>
                <p className="text-[8px] font-bold text-muted-foreground/20 uppercase tracking-widest">
                  Tổng
                </p>
              </div>
            </div>

            <div className="w-full grid grid-cols-2 gap-4">
              {sources.map((s, i) => (
                <div key={s.source} className="flex items-center gap-2">
                  <div
                    className={cn(
                      'w-2 h-2 rounded-full',
                      ringColors[i % ringColors.length],
                    )}
                  />
                  <span className="text-[10px] font-bold text-muted-foreground/60 truncate">
                    {s.source}
                  </span>
                  <span className="text-[10px] font-bold text-foreground ml-auto">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-xs text-muted-foreground/40">
            Chưa có dữ liệu nguồn
          </div>
        )}
      </div>
    </div>
  );
}
