import { cn } from '@/lib/utils';

interface LoadingSkeletonProps {
  className?: string;
  rows?: number;
  type?: 'card' | 'table' | 'list' | 'stat';
}

export function LoadingSkeleton({ className, rows = 3, type = 'card' }: LoadingSkeletonProps) {
  if (type === 'stat') {
    return (
      <div className={cn('grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6', className)}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 border border-[#1C1C1C]/5 shadow-sm animate-pulse">
            <div className="h-3 bg-[#1C1C1C]/5 rounded w-24 mb-4" />
            <div className="h-8 bg-[#1C1C1C]/5 rounded w-16 mb-2" />
            <div className="h-2 bg-[#1C1C1C]/5 rounded w-20" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className={cn('bg-white rounded-[16px] border border-[#1C1C1C]/5 overflow-hidden', className)}>
        <div className="p-6 space-y-4">
          <div className="h-4 bg-[#1C1C1C]/5 rounded w-32 animate-pulse" />
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 py-3 border-b border-[#1C1C1C]/5 last:border-0 animate-pulse">
              <div className="w-10 h-10 bg-[#1C1C1C]/5 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-[#1C1C1C]/5 rounded w-48" />
                <div className="h-2 bg-[#1C1C1C]/5 rounded w-32" />
              </div>
              <div className="h-6 bg-[#1C1C1C]/5 rounded-full w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'list') {
    return (
      <div className={cn('space-y-4', className)}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-6 animate-pulse">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-[#1C1C1C]/5 rounded-[12px]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-[#1C1C1C]/5 rounded w-40" />
                <div className="h-3 bg-[#1C1C1C]/5 rounded w-60" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-6 shadow-sm animate-pulse">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-[#1C1C1C]/5 rounded-xl" />
            <div className="space-y-2">
              <div className="h-4 bg-[#1C1C1C]/5 rounded w-32" />
              <div className="h-3 bg-[#1C1C1C]/5 rounded w-24" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-3 bg-[#1C1C1C]/5 rounded w-full" />
            <div className="h-3 bg-[#1C1C1C]/5 rounded w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
