'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Search,
  ChevronRight,
  Mail,
  User
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

export default function HROnboardingPage() {
  const [search, setSearch] = useState('');

  const { data: onboardingData, isLoading } = useQuery<any[]>({
    queryKey: ['hr-all-onboarding'],
    queryFn: async () => {
      const res = await api.get('/employees/all-onboarding');
      return res.data;
    },
  });

  const filteredData = onboardingData?.filter(item => 
    item.fullName?.toLowerCase().includes(search.toLowerCase()) ||
    item.email.toLowerCase().includes(search.toLowerCase())
  );

  const getProgress = (tasks: any[]) => {
    if (!tasks || tasks.length === 0) return 0;
    const completed = tasks.filter(t => t.isCompleted).length;
    return Math.round((completed / tasks.length) * 100);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1C1C1C]">Tiến độ Onboarding</h1>
          <p className="text-sm text-[#1C1C1C]/40 font-medium uppercase tracking-widest mt-1">Theo dõi quá trình hội nhập của nhân sự mới</p>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
          <Input 
            placeholder="Tìm theo tên hoặc email..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 w-80 pl-10 bg-white border-[#1C1C1C]/5 rounded-2xl text-xs font-semibold placeholder:text-[#1C1C1C]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-[#E3F5FF] rounded-[32px] p-6 border border-[#1C1C1C]/5">
           <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center mb-4">
              <Users className="w-5 h-5 text-blue-500" />
           </div>
           <div className="text-2xl font-black text-[#1C1C1C]">{onboardingData?.length || 0}</div>
           <div className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 mt-1">Tổng nhân sự mới</div>
        </div>

        <div className="bg-[#E5ECF6] rounded-[32px] p-6 border border-[#1C1C1C]/5">
           <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center mb-4">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
           </div>
           <div className="text-2xl font-black text-[#1C1C1C]">
             {onboardingData?.filter(u => getProgress(u.onboardingTasks) === 100).length || 0}
           </div>
           <div className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 mt-1">Đã hoàn tất 100%</div>
        </div>

        <div className="md:col-span-2 bg-white rounded-[32px] p-6 border border-[#1C1C1C]/5 flex items-center gap-6">
           <div className="flex-1">
              <h4 className="text-sm font-bold text-[#1C1C1C]">Hiệu suất hội nhập</h4>
              <p className="text-xs text-[#1C1C1C]/40 font-medium mt-1">
                {onboardingData?.length 
                  ? `${Math.round(onboardingData.filter(u => getProgress(u.onboardingTasks) === 100).length / onboardingData.length * 100)}% nhân viên đã hoàn tất`
                  : 'Chưa có dữ liệu'}
              </p>
           </div>
           <TrendingUp className="w-12 h-12 text-[#1C1C1C]/5" />
        </div>
      </div>

      <div className="bg-white rounded-[32px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1C1C]/5 bg-[#F7F9FB]/50">
                <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#1C1C1C]/40">Nhân viên</th>
                <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#1C1C1C]/40">Tiến độ</th>
                <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#1C1C1C]/40">Hành động cuối</th>
                <th className="px-8 py-5 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-[#1C1C1C]/40">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {isLoading ? (
                <tr><td colSpan={4} className="px-8 py-20 text-center text-xs font-bold opacity-20 uppercase tracking-[0.2em]">Đang tải dữ liệu...</td></tr>
              ) : filteredData?.length === 0 ? (
                <tr><td colSpan={4} className="px-8 py-20 text-center text-xs font-bold opacity-20 uppercase tracking-[0.2em]">Không tìm thấy nhân sự phù hợp</td></tr>
              ) : (
                filteredData?.map((item) => {
                  const progress = getProgress(item.onboardingTasks);
                  return (
                    <tr key={item.id} className="group hover:bg-[#F7F9FB] transition-all cursor-pointer">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                           <div className="w-11 h-11 rounded-2xl bg-[#E5ECF6] flex items-center justify-center font-black text-[#1C1C1C]/30 text-lg">
                             {item.fullName?.charAt(0) || item.email.charAt(0).toUpperCase()}
                           </div>
                           <div>
                              <div className="font-bold text-sm text-[#1C1C1C]">{item.fullName || 'Chưa cập nhật tên'}</div>
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#1C1C1C]/30 uppercase tracking-widest mt-1">
                                <Mail className="w-3 h-3" /> {item.email}
                              </div>
                           </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="w-48">
                           <div className="flex items-center justify-between mb-2">
                             <span className={cn(
                               "text-[10px] font-black tracking-widest uppercase",
                               progress === 100 ? "text-green-500" : "text-blue-500"
                             )}>
                               {progress}%
                             </span>
                             <span className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase">
                               {item.onboardingTasks.filter((t:any) => t.isCompleted).length}/{item.onboardingTasks.length}
                             </span>
                           </div>
                           <Progress value={progress} className="h-1.5" />
                        </div>
                      </td>
                      <td className="px-8 py-6">
                         <div className="flex items-center gap-2 text-[10px] font-bold text-[#1C1C1C]/60 italic font-medium">
                           <Clock className="w-3.5 h-3.5 opacity-30" />
                           {progress === 100 ? 'Đã hoàn tất toàn bộ' : 'Đang trong quá trình hội nhập'}
                         </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <Link href={`/dashboard/employee/onboarding?userId=${item.id}`} className="h-9 px-4 rounded-xl bg-[#1C1C1C]/5 text-[#1C1C1C] text-[10px] font-bold uppercase tracking-widest hover:bg-[#1C1C1C] hover:text-white transition-all inline-flex items-center gap-2">
                          Xem chi tiết <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
