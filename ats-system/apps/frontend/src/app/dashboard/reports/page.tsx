'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { BarChart3, TrendingUp, Users, Target, MoreHorizontal, Download, Filter, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ReportsPage() {
  const { data: stats, isLoading } = useQuery<any>({
    queryKey: ['recruitment-reports'],
    queryFn: async () => {
      // Mock data for advanced reports
      return {
        funnel: [
          { stage: 'Ứng viên mới', count: 450, color: 'bg-[#E3F5FF]' },
          { stage: 'Sàng lọc CV', count: 320, color: 'bg-[#E5ECF6]' },
          { stage: 'Phỏng vấn', count: 120, color: 'bg-[#E3E5FF]' },
          { stage: 'Đánh giá', count: 65, color: 'bg-[#FFD384]' },
          { stage: 'Đề nghị (Offer)', count: 28, color: 'bg-[#BAEDBD]' },
        ],
      };
    },
  });

  return (
    <div className="h-full flex flex-col space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Báo Cáo & Thống Kê</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Phân tích hiệu quả tuyển dụng toàn hệ thống</p>
        </div>
        <div className="flex items-center gap-2">
           <Button onClick={() => toast.info('Tính năng xuất dữ liệu (Export) đang được hoàn thiện.')} variant="outline" className="h-10 rounded-xl border-[#1C1C1C]/5 bg-white text-[#1C1C1C]/60 font-bold text-[10px] uppercase tracking-widest px-4 gap-2 shadow-sm">
             <Download className="w-3.5 h-3.5" /> Xuất dữ liệu
           </Button>
           <Button onClick={() => toast.info('Tính năng tùy chỉnh bộ lọc sẽ có trong bản cập nhật tới.')} className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-4 h-10 font-bold text-[10px] uppercase tracking-widest">
             <Filter className="w-3.5 h-3.5 mr-1.5" /> Tùy chỉnh
           </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         {[
           { title: 'Tỷ lệ chuyển đổi', value: '15.4%', change: '+2.1%', icon: Target, color: 'bg-[#E3F5FF]' },
           { title: 'Thời gian tuyển trung bình', value: '18 ngày', change: '-3 ngày', icon: TrendingUp, color: 'bg-[#E5ECF6]' },
           { title: 'Chi phí mỗi nhân sự', value: '$1.2K', change: '-$200', icon: BarChart3, color: 'bg-[#BAEDBD]' },
         ].map((kpi, i) => (
           <div key={i} className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-6 flex items-center justify-between shadow-sm">
              <div>
                <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-1">{kpi.title}</p>
                <div className="text-2xl font-bold text-[#1C1C1C]">{kpi.value}</div>
                <p className={cn("text-[10px] font-bold mt-1", i === 1 || i === 2 ? "text-emerald-500" : "text-blue-500")}>{kpi.change} <span className="opacity-40">so với tháng trước</span></p>
              </div>
              <div className={cn("w-12 h-12 rounded-[14px] flex items-center justify-center text-[#1C1C1C]", kpi.color)}>
                 <kpi.icon className="w-6 h-6" />
              </div>
           </div>
         ))}
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recruitment Funnel */}
        <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-8 shadow-sm flex flex-col">
           <div className="flex items-center justify-between mb-10">
              <h3 className="text-sm font-bold text-[#1C1C1C]">Phễu Tuyển Dụng (Funnel)</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-[#1C1C1C]/40"><MoreHorizontal className="w-4 h-4" /></Button>
           </div>
           
           <div className="flex-1 space-y-6">
              {stats?.funnel.map((item: any, i: number) => (
                <div key={i} className="space-y-2">
                   <div className="flex justify-between text-xs font-bold text-[#1C1C1C]">
                      <span className="opacity-60">{item.stage}</span>
                      <span>{item.count}</span>
                   </div>
                   <div className="h-2 w-full bg-[#F7F9FB] rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full rounded-full transition-all duration-1000", item.color)} 
                        style={{ width: `${(item.count / stats.funnel[0].count) * 100}%` }}
                      />
                   </div>
                </div>
              ))}
           </div>
        </div>

        {/* Source Distribution */}
        <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-8 shadow-sm flex flex-col">
           <div className="flex items-center justify-between mb-8">
              <h3 className="text-sm font-bold text-[#1C1C1C]">Phân Bổ Nguồn Ứng Viên</h3>
              <Button variant="ghost" className="h-8 text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest gap-2">
                Export <ChevronDown className="w-3 h-3" />
              </Button>
           </div>

           <div className="flex-1 flex flex-col items-center justify-center">
              {/* Simulated Donut Chart */}
              <div className="relative w-48 h-48 rounded-full border-[20px] border-[#F7F9FB] border-t-[#E3F5FF] border-r-[#E5ECF6] flex items-center justify-center mb-8">
                 <div className="text-center">
                   <span className="text-2xl font-bold text-[#1C1C1C]">1.2K</span>
                   <p className="text-[8px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">Total App</p>
                 </div>
              </div>

              <div className="w-full grid grid-cols-2 gap-4">
                 {[
                   { name: 'Google Ads', color: 'bg-[#E3F5FF]', value: '45%' },
                   { name: 'LinkedIn', color: 'bg-[#E3E5FF]', value: '25%' },
                   { name: 'Facebook', color: 'bg-[#E5ECF6]', value: '15%' },
                   { name: 'Referral', color: 'bg-[#BAEDBD]', value: '15%' },
                 ].map((s, i) => (
                   <div key={i} className="flex items-center gap-2">
                     <div className={cn("w-2 h-2 rounded-full", s.color)} />
                     <span className="text-[10px] font-bold text-[#1C1C1C]/60 truncate">{s.name}</span>
                     <span className="text-[10px] font-bold text-[#1C1C1C] ml-auto">{s.value}</span>
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
