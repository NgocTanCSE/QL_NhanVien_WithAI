'use client';

export const dynamic = 'force-dynamic';

import { useAuth } from '@/hooks/use-auth';
import { 
  Briefcase, 
  Settings, 
  Layers, 
  ArrowRight, 
  Plus,
  Calendar,
  Zap,
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useLanguage } from '@/providers/language-provider';

export default function DashboardRootPage() {
  const { isAdmin, isHR, user } = useAuth();
  const { t } = useLanguage();

  const quickActions = [
    { title: t('sidebar.jobs'), desc: 'Quản lý tin đăng & Ứng viên', icon: Briefcase, href: '/dashboard/jobs', color: 'bg-[#E3F5FF] dark:bg-indigo-900/40 dark:text-indigo-400', show: isHR || isAdmin },
    { title: t('sidebar.pipeline'), desc: 'Xem quy trình tuyển dụng', icon: Layers, href: '/dashboard/pipeline', iconColor: 'text-blue-500', color: 'bg-[#E5ECF6] dark:bg-blue-900/40', show: isHR || isAdmin },
    { title: t('sidebar.onboarding_hr'), desc: 'Theo dõi tiến trình', icon: Calendar, iconColor: 'text-amber-500', href: '/dashboard/hr/onboarding', color: 'bg-[#FFD384] dark:bg-amber-900/40', show: isHR || isAdmin },
    { title: t('navbar.settings'), desc: 'Cấu hình & Phân quyền', icon: Settings, iconColor: 'text-gray-500', href: '/dashboard/settings', color: 'bg-[#1C1C1C]/5 dark:bg-white/5', show: true },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden bg-white dark:bg-[#282828] rounded-[32px] p-10 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm">
        <div className="absolute top-0 right-0 p-8 opacity-5 dark:opacity-10 dark:text-white">
           <Zap className="w-64 h-64" />
        </div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E3F5FF] dark:bg-indigo-950 text-[#1C1C1C] dark:text-indigo-300 text-[10px] font-bold uppercase tracking-widest mb-4">
             {t('dashboard.welcome')}
          </div>
          <h1 className="text-4xl font-black text-[#1C1C1C] dark:text-white mb-2">{t('dashboard.hello')}, {(user?.email || '').split('@')[0] || 'User'}</h1>
          <p className="text-[#1C1C1C]/40 dark:text-white/40 text-sm font-medium">{t('dashboard.summary')}</p>
          
          <div className="flex gap-4 mt-8">
            <Link href="/dashboard/jobs">
              <button className="px-6 py-3 bg-[#1C1C1C] dark:bg-white text-white dark:text-black text-xs font-bold rounded-xl hover:bg-[#1C1C1C]/90 dark:hover:bg-white/90 transition-all flex items-center gap-2 shadow-lg shadow-[#1C1C1C]/10 transition-transform active:scale-95">
                 <Plus className="w-4 h-4" /> {isAdmin || isHR ? 'Đăng tin mới' : 'Xem việc làm'}
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Actions Grid */}
      <section>
        <div className="flex items-center justify-between mb-6">
           <h2 className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#1C1C1C]/40 dark:text-white/40">Trung tâm Điều hành</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {quickActions.filter(a => a.show).map((action, i) => (
            <Link href={action.href} key={i}>
              <div className="group bg-white dark:bg-[#282828] rounded-3xl p-6 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm hover:shadow-xl hover:shadow-[#1C1C1C]/5 transition-all cursor-pointer h-full">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110", action.color)}>
                  <action.icon className={cn("w-6 h-6 text-[#1C1C1C] dark:text-white", (action as any).iconColor)} />
                </div>
                <h3 className="font-bold text-lg text-[#1C1C1C] dark:text-white mb-1">{action.title}</h3>
                <p className="text-[#1C1C1C]/40 dark:text-white/40 text-xs leading-relaxed mb-6">{action.desc}</p>
                <div className="flex items-center text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C] dark:text-white/60 group-hover:gap-2 transition-all">
                   Truy cập <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer Utilities */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-[#1C1C1C]/5 dark:border-white/5">
         <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-[#1C1C1C] dark:bg-white flex items-center justify-center text-white dark:text-black font-black text-sm">?</div>
            <div>
               <div className="text-sm font-bold dark:text-white">Cần hỗ trợ?</div>
               <div className="text-xs text-[#1C1C1C]/40 dark:text-white/40 font-medium">Xem tài liệu hướng dẫn hoặc liên hệ Admin.</div>
            </div>
         </div>
      </section>
    </div>
  );
}
