'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { BarChart3, TrendingUp, Users, Target, MoreHorizontal, Download, Filter, ChevronDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ReportsPage() {
  const { data: dashboard, isLoading: loadingDashboard, error: errorDashboard } = useQuery<any>({
    queryKey: ['reports-dashboard'],
    queryFn: async () => {
      const res = await api.get('/reports/dashboard');
      return res.data;
    },
  });

  const { data: funnel, isLoading: loadingFunnel, error: errorFunnel } = useQuery<any[]>({
    queryKey: ['reports-funnel'],
    queryFn: async () => {
      const res = await api.get('/reports/funnel');
      return res.data;
    },
  });

  const { data: sources, isLoading: loadingSources, error: errorSources } = useQuery<any[]>({
    queryKey: ['reports-sources'],
    queryFn: async () => {
      const res = await api.get('/reports/sources');
      return res.data;
    },
  });

  const isLoading = loadingDashboard || loadingFunnel || loadingSources;
  const hasError = errorDashboard || errorFunnel || errorSources;

  const totalApps = dashboard?.totalApplications || 1;
  const totalHired = funnel?.reduce((sum: number, f: any) => sum + (f.hiredCount || 0), 0) || 0;
  const conversionRate = totalApps > 0 ? ((totalHired / totalApps) * 100).toFixed(1) : '0';
  const topFunnelStage = funnel?.[0]?.newCount || 1;

  return (
    <div className="h-full flex flex-col space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Báo Cáo & Thống Kê</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Phân tích hiệu quả tuyển dụng toàn hệ thống</p>
        </div>
      </div>

      {hasError && (
        <div className="bg-red-50 border border-red-200 rounded-[16px] p-6 text-center">
          <p className="text-sm font-bold text-red-600">Không thể tải dữ liệu báo cáo</p>
          <p className="text-xs text-red-500 mt-1">Vui lòng thử lại sau hoặc liên hệ quản trị viên.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         {[
           { title: 'Tỷ lệ chuyển đổi', value: `${conversionRate}%`, change: `${totalHired} người được tuyển`, icon: Target, color: 'bg-[#E3F5FF]' },
           { title: 'Tổng hồ sơ', value: totalApps, change: `${dashboard?.totalCandidates || 0} ứng viên`, icon: TrendingUp, color: 'bg-[#E5ECF6]' },
           { title: 'Phỏng vấn chờ', value: dashboard?.pendingInterviews || 0, change: `${dashboard?.totalJobs || 0} tin đang mở`, icon: BarChart3, color: 'bg-[#BAEDBD]' },
         ].map((kpi, i) => (
           <div key={i} className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-6 flex items-center justify-between shadow-sm">
              <div>
                <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-1">{kpi.title}</p>
                <div className="text-2xl font-bold text-[#1C1C1C]">{loadingDashboard ? '...' : kpi.value}</div>
                <p className="text-[10px] font-bold text-[#1C1C1C]/40 mt-1">{kpi.change}</p>
              </div>
              <div className={cn("w-12 h-12 rounded-[14px] flex items-center justify-center text-[#1C1C1C]", kpi.color)}>
                 <kpi.icon className="w-6 h-6" />
              </div>
           </div>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-8 shadow-sm flex flex-col">
           <div className="flex items-center justify-between mb-10">
              <h3 className="text-sm font-bold text-[#1C1C1C]">Phễu Tuyển Dụng (Funnel)</h3>
           </div>

           <div className="flex-1 space-y-6">
             {loadingFunnel ? (
               <div className="py-12 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#1C1C1C]/20" /></div>
             ) : funnel?.length ? (
               funnel.map((item: any, i: number) => (
                 <div key={i} className="space-y-2">
                    <div className="flex justify-between text-xs font-bold text-[#1C1C1C]">
                       <span className="opacity-60">{item.jobTitle}</span>
                       <span>{item.total} đơn</span>
                    </div>
                    <div className="flex gap-1 h-4 rounded-full overflow-hidden bg-[#F7F9FB]">
                       {item.newCount > 0 && <div className="bg-[#E3F5FF] h-full" style={{ width: `${(item.newCount / topFunnelStage) * 100}%` }} />}
                       {item.screeningCount > 0 && <div className="bg-[#E5ECF6] h-full" style={{ width: `${(item.screeningCount / topFunnelStage) * 100}%` }} />}
                       {item.interviewCount > 0 && <div className="bg-[#E3E5FF] h-full" style={{ width: `${(item.interviewCount / topFunnelStage) * 100}%` }} />}
                       {item.offerCount > 0 && <div className="bg-[#FFD384] h-full" style={{ width: `${(item.offerCount / topFunnelStage) * 100}%` }} />}
                       {item.hiredCount > 0 && <div className="bg-[#BAEDBD] h-full" style={{ width: `${(item.hiredCount / topFunnelStage) * 100}%` }} />}
                    </div>
                 </div>
               ))
             ) : (
               <div className="py-12 text-center text-xs text-[#1C1C1C]/40">Chưa có dữ liệu phễu</div>
             )}
           </div>
        </div>

        <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-8 shadow-sm flex flex-col">
           <div className="flex items-center justify-between mb-8">
              <h3 className="text-sm font-bold text-[#1C1C1C]">Phân Bổ Nguồn Ứng Viên</h3>
           </div>

           <div className="flex-1 flex flex-col items-center justify-center">
             {loadingSources ? (
               <Loader2 className="w-5 h-5 animate-spin text-[#1C1C1C]/20" />
             ) : sources?.length ? (
               <>
                 <div className="relative w-48 h-48 rounded-full border-[20px] border-[#F7F9FB] border-t-[#E3F5FF] border-r-[#E5ECF6] flex items-center justify-center mb-8">
                    <div className="text-center">
                      <span className="text-2xl font-bold text-[#1C1C1C]">{sources.reduce((s: number, c: any) => s + c.count, 0)}</span>
                      <p className="text-[8px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">Tổng</p>
                    </div>
                 </div>

                 <div className="w-full grid grid-cols-2 gap-4">
                    {sources.map((s: any, i: number) => {
                      const colors = ['bg-[#E3F5FF]', 'bg-[#E3E5FF]', 'bg-[#E5ECF6]', 'bg-[#BAEDBD]', 'bg-[#FFD384]'];
                      return (
                        <div key={i} className="flex items-center gap-2">
                          <div className={cn("w-2 h-2 rounded-full", colors[i % colors.length])} />
                          <span className="text-[10px] font-bold text-[#1C1C1C]/60 truncate">{s.source}</span>
                          <span className="text-[10px] font-bold text-[#1C1C1C] ml-auto">{s.count}</span>
                        </div>
                      );
                    })}
                 </div>
               </>
             ) : (
               <div className="text-xs text-[#1C1C1C]/40">Chưa có dữ liệu nguồn</div>
             )}
           </div>
        </div>
      </div>
    </div>
  );
}
