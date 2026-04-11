'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Video, MapPin, MoreVertical, Search, Plus, Filter, ChevronLeft, ChevronRight, Briefcase } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function InterviewsPage() {
  const [view, setView] = useState<'list' | 'calendar'>('list');

  const { data: interviews, isLoading } = useQuery<any[]>({
    queryKey: ['dashboard-interviews'],
    queryFn: async () => {
      // Mock data for UI demo
      return [
        { id: '1', candidate: 'Nguyễn Văn A', job: 'Senior React Dev', type: 'Technical', time: '10:00 AM', date: 'Thứ 2, 01/04', status: 'SCHEDULED', interviewer: 'Hiring Manager' },
        { id: '2', candidate: 'Trần Thị B', job: 'Backend Engineer', jobType: 'Intern', type: 'Culture Fit', time: '02:30 PM', date: 'Thứ 2, 01/04', status: 'COMPLETED', interviewer: 'HR Team' },
        { id: '3', candidate: 'Lê Văn C', job: 'UI/UX Designer', type: 'Final Interview', time: '09:00 AM', date: 'Thứ 3, 02/04', status: 'SCHEDULED', interviewer: 'CTO' },
      ];
    },
  });

  return (
    <div className="h-full flex flex-col space-y-6 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Lịch Phỏng Vấn</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Sắp xếp & Quản lý các buổi phỏng vấn</p>
        </div>
        <div className="flex items-center gap-2">
           <Button className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-4 h-9 font-bold text-[10px] uppercase tracking-widest">
             <Plus className="w-3.5 h-3.5 mr-1.5" /> Lên lịch mới
           </Button>
        </div>
      </div>

      {/* Calendar Navigation (Mini) */}
      <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <h3 className="text-sm font-bold text-[#1C1C1C]">Tháng 4, 2026</h3>
          <div className="flex items-center gap-1">
             <Button variant="ghost" size="icon" className="h-7 w-7 text-[#1C1C1C]/40"><ChevronLeft className="w-4 h-4" /></Button>
             <Button variant="ghost" size="icon" className="h-7 w-7 text-[#1C1C1C]/40"><ChevronRight className="w-4 h-4" /></Button>
          </div>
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

      {/* Interviews List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="py-20 text-center text-[#1C1C1C]/20 font-bold uppercase tracking-widest animate-pulse text-xs">Đang tải...</div>
        ) : (
          interviews?.map((iv, i) => (
            <div key={iv.id} className="bg-white rounded-[16px] border border-[#1C1C1C]/5 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:shadow-md transition-shadow group">
               <div className="flex items-center gap-6">
                 <div className="w-14 h-14 rounded-[12px] bg-[#E3F5FF] flex flex-col items-center justify-center text-[#1C1C1C]">
                    <span className="text-[10px] font-bold uppercase opacity-60 leading-none mb-1">T4</span>
                    <span className="text-xl font-bold leading-none">{iv.date.split('/')[0].split(' ')[1]}</span>
                 </div>
                 
                 <div>
                   <div className="flex items-center gap-2 mb-1">
                     <h4 className="font-bold text-[#1C1C1C] text-sm">{iv.candidate}</h4>
                     <Badge className={cn("text-[8px] font-bold uppercase py-0 px-1.5 shadow-none rounded-md", iv.status === 'COMPLETED' ? "bg-emerald-50 text-emerald-600" : "bg-[#F7F9FB] text-[#1C1C1C]/60")}>
                        {iv.status}
                     </Badge>
                   </div>
                   <div className="flex items-center gap-3 text-xs text-[#1C1C1C]/40 font-medium">
                     <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" /> {iv.job}</span>
                     <span className="flex items-center gap-1 font-bold text-[#1C1C1C]/60">• {iv.type}</span>
                   </div>
                 </div>
               </div>

               <div className="flex flex-col md:items-end gap-3 w-full md:w-auto border-t md:border-t-0 pt-4 md:pt-0 border-[#1C1C1C]/5">
                 <div className="flex items-center gap-4 text-xs font-bold text-[#1C1C1C]">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#1C1C1C]/20" /> {iv.time}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-[#1C1C1C]/20" /> Google Meet
                    </div>
                 </div>
                 <div className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">
                    P.Vấn bởi: <span className="text-[#1C1C1C]/60">{iv.interviewer}</span>
                 </div>
               </div>

               <div className="flex items-center gap-2 ml-4 self-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" className="h-10 rounded-xl bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 px-6 font-bold text-[10px] uppercase tracking-widest shadow-lg shadow-[#1C1C1C]/10">
                    Bắt đầu hội thoại
                  </Button>
               </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
