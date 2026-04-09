'use client';

import { useAuth } from '@/hooks/use-auth';
import { 
  Briefcase, 
  Users, 
  Settings, 
  Bell, 
  Layers, 
  ArrowRight, 
  Plus,
  Calendar,
  Zap,
  Star
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function DashboardRootPage() {
  const { isAdmin, isHR, user } = useAuth();

  const quickActions = [
    { title: 'Tuyển Dụng', desc: 'Quản lý tin đăng & Ứng viên', icon: Briefcase, href: '/dashboard/jobs', color: 'bg-[#E3F5FF]', show: isHR || isAdmin },
    { title: 'Pipeline', desc: 'Xem quy trình tuyển dụng', icon: Layers, href: '/dashboard/pipeline', color: 'bg-[#E5ECF6]', show: true },
    { title: 'Phỏng Vấn', desc: 'Lịch hẹn sắp tới', icon: Calendar, href: '/dashboard/interviews', color: 'bg-[#FFD384]', show: true },
    { title: 'Hệ Thống', desc: 'Cấu hình & Phân quyền', icon: Settings, href: '/dashboard/admin', color: 'bg-[#1C1C1C]/5', show: isAdmin },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden bg-white rounded-[32px] p-10 border border-[#1C1C1C]/5 shadow-sm">
        <div className="absolute top-0 right-0 p-8 opacity-5">
           <Zap className="w-64 h-64" />
        </div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E3F5FF] text-[#1C1C1C] text-[10px] font-bold uppercase tracking-widest mb-4">
             Chào mừng trở lại!
          </div>
          <h1 className="text-4xl font-black text-[#1C1C1C] mb-2">Xin chào, {user?.email.split('@')[0]}</h1>
          <p className="text-[#1C1C1C]/40 text-sm font-medium">Hôm nay bạn có 5 cuộc phỏng vấn và 12 hồ sơ mới đang chờ duyệt.</p>
          
          <div className="flex gap-4 mt-8">
            <Link href="/dashboard/jobs">
              <button className="px-6 py-3 bg-[#1C1C1C] text-white text-xs font-bold rounded-xl hover:bg-[#1C1C1C]/90 transition-all flex items-center gap-2">
                 <Plus className="w-4 h-4" /> Đăng tin mới
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Actions Grid */}
      <section>
        <div className="flex items-center justify-between mb-6">
           <h2 className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#1C1C1C]/40">Trung tâm Điều hành</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {quickActions.filter(a => a.show).map((action, i) => (
            <Link href={action.href} key={i}>
              <div className="group bg-white rounded-3xl p-6 border border-[#1C1C1C]/5 shadow-sm hover:shadow-xl hover:shadow-[#1C1C1C]/5 transition-all cursor-pointer h-full">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110", action.color)}>
                  <action.icon className="w-6 h-6 text-[#1C1C1C]" />
                </div>
                <h3 className="font-bold text-lg text-[#1C1C1C] mb-1">{action.title}</h3>
                <p className="text-[#1C1C1C]/40 text-xs leading-relaxed mb-6">{action.desc}</p>
                <div className="flex items-center text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C] group-hover:gap-2 transition-all">
                   Truy cập <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer Utilities */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-[#1C1C1C]/5">
         <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-[#1C1C1C] flex items-center justify-center text-white font-black text-sm">?</div>
            <div>
               <div className="text-sm font-bold">Cần hỗ trợ?</div>
               <div className="text-xs text-[#1C1C1C]/40 font-medium">Xem tài liệu hướng dẫn hoặc liên hệ Admin.</div>
            </div>
         </div>
         <div className="flex justify-end items-center gap-2">
             <button className="w-10 h-10 rounded-xl bg-white border border-[#1C1C1C]/5 flex items-center justify-center hover:bg-[#F7F9FB] transition-all">
                <Bell className="w-4 h-4 text-[#1C1C1C]/40" />
             </button>
             <button className="w-10 h-10 rounded-xl bg-white border border-[#1C1C1C]/5 flex items-center justify-center hover:bg-[#F7F9FB] transition-all">
                <Settings className="w-4 h-4 text-[#1C1C1C]/40" />
             </button>
         </div>
      </section>
    </div>
  );
}

