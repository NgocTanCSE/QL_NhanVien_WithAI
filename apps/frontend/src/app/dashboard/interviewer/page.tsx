'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Calendar, Clock, Video, UserCheck, Star, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export default function InterviewerDashboardPage() {
  const { data: interviews, isLoading } = useQuery<any[]>({
    queryKey: ['interviewer-schedule'],
    queryFn: async () => {
      const res = await api.get('/interviews');
      return res.data;
    },
  });

  const scheduledInterviews = interviews?.filter((iv: any) => iv.status === 'SCHEDULED') || [];
  const completedInterviews = interviews?.filter((iv: any) => iv.status === 'COMPLETED') || [];

  const upcomingCount = scheduledInterviews.length;
  const completedCount = completedInterviews.length;

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
             <Calendar className="w-4 h-4" /> Lịch Trình Của Bạn
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">Dashboard Người Phỏng Vấn</h1>
          <p className="text-gray-500 mt-1">Quản lý lịch phỏng vấn và thực hiện đánh giá ứng viên</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
           <h2 className="text-xl font-bold flex items-center gap-2">
              Lịch phỏng vấn sắp tới
           </h2>

           <div className="space-y-4">
             {isLoading ? (
               <div className="py-12 flex items-center justify-center gap-3">
                 <Loader2 className="w-5 h-5 animate-spin text-[#1C1C1C]/20" />
                 <span className="text-[#1C1C1C]/20 font-bold text-xs">Đang tải...</span>
               </div>
             ) : scheduledInterviews.length === 0 ? (
               <div className="py-12 text-center">
                 <Calendar className="w-10 h-10 text-[#1C1C1C]/10 mx-auto mb-3" />
                 <p className="text-xs font-bold text-[#1C1C1C]/40">Không có lịch phỏng vấn sắp tới</p>
               </div>
             ) : (
               scheduledInterviews.map((interview: any) => {
                 const scheduledDate = new Date(interview.scheduledAt);
                 const isToday = scheduledDate.toDateString() === new Date().toDateString();

                 return (
                   <div key={interview.id} className="group relative bg-white border border-gray-200 hover:border-blue-300 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
                     {isToday && (
                       <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-blue-400 to-indigo-500" />
                     )}

                     <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                       <div className="flex items-center gap-5">
                          <div className="w-16 h-16 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col items-center justify-center">
                             <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                               {scheduledDate.toLocaleDateString('vi-VN', { weekday: 'short' })}
                             </span>
                             <span className="text-xl font-black text-gray-800 leading-tight">
                               {scheduledDate.getHours()}:{String(scheduledDate.getMinutes()).padStart(2, '0')}
                             </span>
                          </div>

                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              {isToday ? (
                                <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                                  <AlertCircle className="w-3 h-3" /> Hôm nay
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                                  <CheckCircle2 className="w-3 h-3" /> Đã xác nhận
                                </span>
                              )}
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                              {interview.application?.candidate?.fullName || 'Ứng viên'}
                            </h3>
                            <p className="text-sm text-gray-500 font-medium">
                              {interview.application?.job?.title || 'N/A'} • {interview.title}
                            </p>
                          </div>
                       </div>

                       <div className="flex items-center gap-3 w-full md:w-auto">
                          {interview.application?.candidate?.cvUrl && (
                            <a href={interview.application.candidate.cvUrl} target="_blank" rel="noopener noreferrer">
                              <Button variant="outline" className="border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl">
                                <FileText className="w-4 h-4 mr-2" /> Xem CV
                              </Button>
                            </a>
                          )}
                          {interview.meetingLink && (
                            <a href={interview.meetingLink} target="_blank" rel="noopener noreferrer">
                              <Button className={cn("rounded-xl text-white font-bold shadow-lg transition-all", isToday ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30' : 'bg-gray-900 hover:bg-gray-800 shadow-gray-900/20')}>
                                <Video className="w-4 h-4 mr-2" /> Vào Họp
                              </Button>
                            </a>
                          )}
                       </div>
                     </div>
                   </div>
                 );
               })
             )}
           </div>
        </div>

        <div className="space-y-8">
           <div className="bg-gradient-to-br from-slate-900 to-indigo-900 rounded-3xl p-8 text-white relative shadow-xl overflow-hidden">
             <div className="absolute top-0 right-0 p-8 opacity-10">
               <Star className="w-32 h-32" />
             </div>

             <div className="relative z-10">
               <h4 className="text-sm font-bold uppercase tracking-widest text-indigo-200 mb-6">Thống kê Của Bạn</h4>

               <div className="flex items-end gap-3 mb-2">
                 <span className="text-5xl font-black tracking-tighter text-white">{completedCount}</span>
                 <span className="text-indigo-200 mb-1">phiên</span>
               </div>
               <p className="text-sm text-indigo-300 font-medium">Tổng phỏng vấn đã hoàn thành</p>

               <div className="mt-8 space-y-4">
                 <div className="flex items-center justify-between text-sm">
                   <span className="text-indigo-200">Sắp tới</span>
                   <span className="font-bold text-white">{upcomingCount} buổi</span>
                 </div>
               </div>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}
