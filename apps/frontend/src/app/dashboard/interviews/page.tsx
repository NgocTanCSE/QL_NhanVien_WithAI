'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Video, MapPin, Search, Plus, Filter, ChevronLeft, ChevronRight, Briefcase, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function InterviewsPage() {
  const [view, setView] = useState<'list' | 'calendar'>('list');

  const { data: interviews, isLoading, error } = useQuery<any[]>({
    queryKey: ['dashboard-interviews'],
    queryFn: async () => {
      const res = await api.get('/interviews');
      return res.data;
    },
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const getMonthLabel = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
  };

  const interviewsByDate = interviews?.reduce((acc: Record<string, any[]>, iv: any) => {
    const dateKey = new Date(iv.scheduledAt).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(iv);
    return acc;
  }, {} as Record<string, any[]>) || {};

  return (
    <div className="h-full flex flex-col space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Lịch Phỏng Vấn</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Sắp xếp & Quản lý các buổi phỏng vấn</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-[16px] p-6 text-center">
          <p className="text-sm font-bold text-red-600">Không thể tải lịch phỏng vấn</p>
          <p className="text-xs text-red-500 mt-1">Vui lòng thử lại sau.</p>
        </div>
      )}

      <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <h3 className="text-sm font-bold text-[#1C1C1C]">
            {interviews?.length ? getMonthLabel(interviews[0].scheduledAt) : 'Lịch phỏng vấn'}
          </h3>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F7F9FB] rounded-lg">
           <Button
            variant="ghost"
            onClick={() => setView('list')}
            className={cn("h-7 px-3 text-[10px] font-bold uppercase rounded-md transition-all", view === 'list' && "bg-white shadow-sm")}
           >
             Danh sách
           </Button>
           <Button
            variant="ghost"
            onClick={() => setView('calendar')}
            className={cn("h-7 px-3 text-[10px] font-bold uppercase rounded-md transition-all", view === 'calendar' && "bg-white shadow-sm")}
           >
             Lịch biểu
           </Button>
        </div>
      </div>

      {view === 'list' ? (
        <div className="space-y-4">
          {isLoading ? (
            <div className="py-20 flex items-center justify-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-[#1C1C1C]/20" />
              <span className="text-[#1C1C1C]/20 font-bold uppercase tracking-widest text-xs">Đang tải...</span>
            </div>
          ) : !interviews?.length ? (
            <div className="py-20 text-center">
              <Calendar className="w-12 h-12 text-[#1C1C1C]/10 mx-auto mb-4" />
              <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Chưa có lịch phỏng vấn nào</p>
            </div>
          ) : (
            interviews.map((iv) => (
              <div key={iv.id} className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:shadow-md transition-shadow group">
                 <div className="flex items-center gap-6">
                   <div className="w-14 h-14 rounded-[12px] bg-[#E3F5FF] flex flex-col items-center justify-center text-[#1C1C1C]">
                      <span className="text-[10px] font-bold uppercase opacity-60 leading-none mb-1">
                        {new Date(iv.scheduledAt).toLocaleDateString('vi-VN', { month: 'short' })}
                      </span>
                      <span className="text-xl font-bold leading-none">
                        {new Date(iv.scheduledAt).getDate()}
                      </span>
                   </div>

                   <div>
                     <div className="flex items-center gap-2 mb-1">
                       <h4 className="font-bold text-[#1C1C1C] text-sm">
                         {iv.application?.candidate?.fullName || 'Ứng viên'}
                       </h4>
                       <Badge className={cn("text-[8px] font-bold uppercase py-0 px-1.5 shadow-none rounded-md",
                         iv.status === 'COMPLETED' ? "bg-emerald-50 text-emerald-600" :
                         iv.status === 'CANCELLED' ? "bg-red-50 text-red-600" :
                         "bg-[#F7F9FB] text-[#1C1C1C]/60"
                       )}>
                          {iv.status}
                       </Badge>
                     </div>
                     <div className="flex items-center gap-3 text-xs text-[#1C1C1C]/40 font-medium">
                       <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" /> {iv.application?.job?.title || 'N/A'}</span>
                       <span className="flex items-center gap-1 font-bold text-[#1C1C1C]/60">• {iv.title}</span>
                     </div>
                   </div>
                 </div>

                 <div className="flex flex-col md:items-end gap-3 w-full md:w-auto border-t md:border-t-0 pt-4 md:pt-0 border-[#1C1C1C]/5">
                   <div className="flex items-center gap-4 text-xs font-bold text-[#1C1C1C]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#1C1C1C]/20" /> {formatTime(iv.scheduledAt)}
                      </div>
                      {iv.meetingLink && (
                        <a href={iv.meetingLink} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-blue-600 hover:underline">
                          <Video className="w-3.5 h-3.5" /> {iv.format === 'ONLINE' ? 'Google Meet' : 'Offline'}
                        </a>
                      )}
                   </div>
                   <div className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">
                      {iv.assignments?.length ? `Phỏng vấn bởi: ${iv.assignments.map((a: any) => a.user?.email).join(', ')}` : 'Chưa phân công'}
                   </div>
                 </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {isLoading ? (
            <div className="py-20 flex items-center justify-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-[#1C1C1C]/20" />
            </div>
          ) : !interviews?.length ? (
            <div className="py-20 text-center">
              <Calendar className="w-12 h-12 text-[#1C1C1C]/10 mx-auto mb-4" />
              <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Chưa có lịch phỏng vấn nào</p>
            </div>
          ) : (
            Object.entries(interviewsByDate).map(([date, items]) => (
              <div key={date} className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-6 shadow-sm">
                <h4 className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-4">{date}</h4>
                <div className="space-y-3">
                  {(items as any[]).map((iv: any) => (
                    <div key={iv.id} className="flex items-center gap-4 p-3 rounded-xl bg-[#F7F9FB] hover:bg-[#E3F5FF] transition-colors">
                      <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-xs font-bold text-[#1C1C1C]/60">
                        {formatTime(iv.scheduledAt)}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-[#1C1C1C]">{iv.application?.candidate?.fullName || 'Ứng viên'} - {iv.title}</p>
                        <p className="text-[10px] text-[#1C1C1C]/40">{iv.application?.job?.title || 'N/A'}</p>
                      </div>
                      <Badge className={cn("text-[8px] font-bold uppercase py-0 px-1.5 shadow-none rounded-md",
                        iv.status === 'COMPLETED' ? "bg-emerald-50 text-emerald-600" :
                        iv.status === 'CANCELLED' ? "bg-red-50 text-red-600" :
                        "bg-[#F7F9FB] text-[#1C1C1C]/60"
                      )}>
                        {iv.status}
                      </Badge>
                      {iv.meetingLink && (
                        <a href={iv.meetingLink} target="_blank" rel="noopener noreferrer" className="text-blue-600">
                          <Video className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
