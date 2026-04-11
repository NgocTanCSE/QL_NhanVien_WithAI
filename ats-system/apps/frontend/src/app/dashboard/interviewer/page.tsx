'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Calendar, Clock, Video, UserCheck, Star, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export default function InterviewerDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['interviewer-stats'],
    queryFn: async () => {
      const res = await api.get('/interviews/my-schedule');
      return res.data;
    },
  });

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
             <Calendar className="w-4 h-4" /> Lịch Trình Của Bạn
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 border-none">Dashboard Người Phỏng Vấn</h1>
          <p className="text-gray-500 mt-1">Quản lý lịch phỏng vấn và thực hiện đánh giá ứng viên</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Lịch Phỏng Vấn - Cột Trái (Rộng) */}
        <div className="lg:col-span-2 space-y-6">
           <h2 className="text-xl font-bold flex items-center gap-2">
              Lịch phỏng vấn sắp tới
           </h2>
           
           <div className="space-y-4">
              {[
                { name: 'Nguyễn Đình Văn', role: 'Frontend Engineer', time: '09:00 AM', date: 'Hôm nay', platform: 'Google Meet', isSoon: true },
                { name: 'Trần Thị Thu Trang', role: 'Backend Dev', time: '02:30 PM', date: 'Hôm nay', platform: 'Zoom', isSoon: false },
                { name: 'Lê Hoàng Anh', role: 'UI/UX Designer', time: '10:00 AM', date: 'Ngày mai', platform: 'Google Meet', isSoon: false },
              ].map((interview, i) => (
                <div key={i} className="group relative bg-white border border-gray-200 hover:border-blue-300 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
                  {interview.isSoon && (
                    <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-blue-400 to-indigo-500" />
                  )}
                  
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                       <div className="w-16 h-16 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col items-center justify-center">
                          <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">{interview.date.split(' ')[0]}</span>
                          <span className="text-xl font-black text-gray-800 leading-tight">
                            {interview.time.split(':')[0]}
                          </span>
                       </div>
                       
                       <div>
                         <div className="flex items-center gap-2 mb-1">
                           {interview.isSoon ? (
                             <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                               <AlertCircle className="w-3 h-3" /> Sắp diễn ra
                             </span>
                           ) : (
                             <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                               <CheckCircle2 className="w-3 h-3" /> Đã xác nhận
                             </span>
                           )}
                         </div>
                         <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{interview.name}</h3>
                         <p className="text-sm text-gray-500 font-medium">Ứng tuyển định hướng: {interview.role}</p>
                       </div>
                    </div>
                    
                    <div className="flex items-center gap-3 w-full md:w-auto">
                       <Button variant="outline" className="flex-1 md:flex-none border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl">
                         <FileText className="w-4 h-4 mr-2" /> Xem CV
                       </Button>
                       <Button className={cn("flex-1 md:flex-none rounded-xl text-white font-bold shadow-lg transition-all", interview.isSoon ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30 line-pulse' : 'bg-gray-900 hover:bg-gray-800 shadow-gray-900/20')}>
                         <Video className="w-4 h-4 mr-2" /> Vào Họp
                       </Button>
                    </div>
                  </div>
                </div>
              ))}
           </div>
        </div>
        
        {/* Side Panel - Cột Phải */}
        <div className="space-y-8">
           
           {/* Thống kê cá nhân Slider */}
           <div className="bg-gradient-to-br from-slate-900 to-indigo-900 rounded-3xl p-8 text-white relative shadow-xl overflow-hidden">
             <div className="absolute top-0 right-0 p-8 opacity-10">
               <Star className="w-32 h-32" />
             </div>
             
             <div className="relative z-10">
               <h4 className="text-sm font-bold uppercase tracking-widest text-indigo-200 mb-6">Thống kê Của Bạn</h4>
               
               <div className="flex items-end gap-3 mb-2">
                 <span className="text-5xl font-black tracking-tighter text-white">42</span>
                 <span className="text-indigo-200 mb-1">phiên</span>
               </div>
               <p className="text-sm text-indigo-300 font-medium">Tổng phỏng vấn đã hoàn thành</p>
               
               <div className="mt-8 space-y-4">
                 <div className="flex items-center justify-between text-sm">
                   <span className="text-indigo-200">Tuần này</span>
                   <span className="font-bold text-white">+5 buổi</span>
                 </div>
                 <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                   <div className="h-full bg-gradient-to-r from-blue-400 to-emerald-400 w-[65%] rounded-full shadow-[0_0_10px_rgba(52,211,153,0.5)]"></div>
                 </div>
               </div>
             </div>
           </div>
           
           {/* Nhiệm Vụ Cần Làm Gấp */}
           <div className="bg-white border border-rose-100 rounded-3xl p-6 shadow-sm shadow-rose-100/50">
             <h3 className="font-bold text-rose-900 flex items-center gap-2 mb-4">
               <AlertCircle className="w-5 h-5 text-rose-500" /> Cần Đánh Giá (2)
             </h3>
             <p className="text-sm text-gray-600 mb-6">Bạn có 2 ứng viên chưa nộp phiếu đánh giá kết quả (Scorecard).</p>
             
             <div className="space-y-3">
                {[1, 2].map(i => (
                  <div key={i} className="flex flex-col gap-2 p-3 bg-rose-50/50 rounded-2xl border border-rose-100">
                     <p className="text-sm font-bold text-rose-900">Ứng viên Bùi Văn {i}</p>
                     <Button size="sm" variant="link" className="text-rose-600 p-0 h-auto justify-start font-bold underline">
                        Điền Scorecard ngay &rarr;
                     </Button>
                  </div>
                ))}
             </div>
           </div>
           
        </div>
      </div>
    </div>
  );
}
