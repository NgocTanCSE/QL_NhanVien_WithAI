'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  Briefcase, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  ChevronRight,
  Loader2,
  Inbox
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface MyApplication {
  id: string;
  appliedAt: string;
  status: string;
  job: {
    id: string;
    title: string;
    department: string;
    status: string;
  };
}

export default function MyApplicationsPage() {
  const { data: applications, isLoading } = useQuery<MyApplication[]>({
    queryKey: ['my-applications'],
    queryFn: async () => {
      const res = await api.get('/applications/my');
      return res.data;
    },
  });

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'NEW':
        return { label: 'Đã nộp hồ sơ', color: 'bg-blue-50 text-blue-600 border-blue-100', icon: Clock };
      case 'INTERVIEWING':
        return { label: 'Đang phỏng vấn', color: 'bg-indigo-50 text-indigo-600 border-indigo-100', icon: Calendar };
      case 'OFFER':
        return { label: 'Đã gửi Offer', color: 'bg-purple-50 text-purple-600 border-purple-100', icon: Inbox };
      case 'ACCEPTED':
        return { label: 'Được nhận việc', color: 'bg-green-50 text-green-600 border-green-100', icon: CheckCircle2 };
      case 'REJECTED':
        return { label: 'Từ chối', color: 'bg-red-50 text-red-600 border-red-100', icon: Clock };
      default:
        return { label: status, color: 'bg-gray-50 text-gray-600 border-gray-100', icon: Clock };
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#1C1C1C]">Việc làm của tôi</h1>
        <p className="text-sm text-[#949494]">Theo dõi tiến độ các vị trí bạn đã ứng tuyển tại Visionary.</p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#1C1C1C]/10" />
          <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Đang tải hồ sơ...</p>
        </div>
      ) : applications && applications.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {applications.map((app) => {
            const config = getStatusConfig(app.status);
            return (
              <div key={app.id} className="bg-white rounded-[24px] p-6 border border-[#1C1C1C]/5 shadow-sm hover:shadow-xl hover:shadow-[#1C1C1C]/5 transition-all group">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-start gap-5">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-white/50",
                      app.status === 'ACCEPTED' ? "bg-green-100 text-green-600" : "bg-[#E3F5FF] text-[#1C1C1C]"
                    )}>
                      {app.status === 'ACCEPTED' ? <CheckCircle2 className="w-6 h-6" /> : <Briefcase className="w-6 h-6" />}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-[#1C1C1C] group-hover:text-primary transition-colors">{app.job.title}</h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-wider">
                          <MapPin className="w-3.5 h-3.5" /> TP.Hồ Chí Minh
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-wider">
                          <Clock className="w-3.5 h-3.5" /> {new Date(app.appliedAt).toLocaleDateString('vi-VN')}
                        </div>
                        <Badge variant="outline" className="text-[9px] font-black uppercase border-[#1C1C1C]/5 bg-[#1C1C1C]/2">
                          {app.job.department}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-4 md:pt-0">
                    <div className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-xs",
                      config.color
                    )}>
                      <config.icon className="w-4 h-4" />
                      {config.label}
                    </div>
                    <Link href={`/jobs/${app.job.id}`}>
                      <button className="p-2.5 rounded-xl hover:bg-[#1C1C1C]/5 text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-all">
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-32 flex flex-col items-center justify-center text-center bg-white rounded-[40px] border border-dashed border-[#1C1C1C]/10 animate-in fade-in duration-1000">
           <div className="w-20 h-20 rounded-full bg-[#F7F9FB] flex items-center justify-center mb-6">
              <Briefcase className="w-10 h-10 text-[#1C1C1C]/10" />
           </div>
           <h3 className="text-xl font-bold text-[#1C1C1C] mb-2">Chưa có hồ sơ ứng tuyển</h3>
           <p className="text-[#949494] max-w-sm mb-8 text-sm">Bắt đầu khám phá hàng chục vị trí hấp dẫn và gửi hồ sơ của bạn ngay hôm nay!</p>
           <Link href="/jobs">
             <button className="bg-[#1C1C1C] text-white px-8 py-3 rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-[#1C1C1C]/20 transition-all active:scale-95">
               Khám phá việc làm
             </button>
           </Link>
        </div>
      )}
    </div>
  );
}
