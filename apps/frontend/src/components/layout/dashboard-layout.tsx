'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { 
  Users, 
  Briefcase, 
  Calendar, 
  LayoutDashboard, 
  Search, 
  Bell, 
  Settings, 
  LogOut,
  ChevronRight,
  PieChart,
  UserCheck,
  TrendingUp,
  X,
  Menu,
  Activity,
  User,
  Wallet,
  CheckSquare,
  ScrollText,
  ShieldCheck,
  CircleDollarSign,
  History,
  Layers
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from 'sonner';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [isSidebarOpen, setSidebarOpen] = useState(true);

  const { data: recentApps } = useQuery({
    queryKey: ['recent-activities'],
    queryFn: async () => {
      const res = await api.get('/applications');
      return res.data.slice(0, 10);
    },
    refetchInterval: 30000, // Làm mới mỗi 30s
  });

  const navGroups = [
    {
      title: 'Hệ thống',
      role: 'ADMIN',
      items: [
        { name: 'Tổng quan', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Bảng tin & Thông báo', href: '/dashboard/admin/posts', icon: ShieldCheck },
        { name: 'Quản lý Nhân viên', href: '/dashboard/users', icon: Users },
        { name: 'Lịch sử hoạt động', href: '/dashboard/admin/logs', icon: History },
      ]
    },
    {
      title: 'Tuyển dụng',
      role: 'HR',
      items: [
        { name: 'Dòng thời gian', href: '/dashboard/pipeline', icon: Layers },
        { name: 'Tin tuyển dụng', href: '/dashboard/jobs', icon: Briefcase },
        { name: 'Theo dõi Onboarding', href: '/dashboard/hr/onboarding', icon: CheckSquare },
        { name: 'Quản lý Lương', href: '/dashboard/payslips/admin', icon: Wallet },
      ]
    },
    {
      title: 'Cá nhân',
      items: [
        { name: 'Hồ sơ của tôi', href: '/dashboard/employee/profile', icon: User },
        { name: 'Xin nghỉ phép', href: '/dashboard/employee/leaves', icon: Calendar },
        { name: 'Phiếu lương', href: '/dashboard/employee/payslips', icon: Wallet },
        { name: 'Onboarding', href: '/dashboard/employee/onboarding', icon: CheckSquare },
        { name: 'Việc làm của tôi', href: '/dashboard/my-applications', icon: Briefcase },
      ]
    }
  ];

  const filteredNavGroups = navGroups.filter(group => {
    // Nếu là Admin hoặc HR, ẩn phần Cá nhân (theo yêu cầu)
    if ((['ADMIN', 'HR'].includes(user?.role || '')) && group.title === 'Cá nhân') return false;
    
    // Nếu là người dùng mới (chưa phải EMPLOYEE/HR/ADMIN), ẩn phần Cá nhân
    const isInternal = ['EMPLOYEE', 'HR', 'ADMIN'].includes(user?.role || '');
    if (!isInternal && group.title === 'Cá nhân') return false;

    if (!group.role) return true;
    return group.role === user?.role;
  });

  return (
    <div className="flex h-screen bg-[#F7F9FB] font-sans text-[#1C1C1C]">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-[#1C1C1C]/20 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "bg-white border-r border-[#1C1C1C]/5 transition-all duration-300 flex flex-col z-50",
        "fixed md:relative h-full", // Mobile: fixed, Desktop: relative
        isSidebarOpen ? "w-[240px] translate-x-0" : "w-[64px] md:translate-x-0 -translate-x-full"
      )}>
        {/* Header */}
        <Link href="/" className="h-16 flex items-center px-4 border-b border-[#1C1C1C]/5 overflow-hidden hover:bg-[#1C1C1C]/2 transition-colors">
          <div className="w-8 h-8 rounded-lg bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-sm">
            A
          </div>
          {isSidebarOpen && <span className="ml-3 font-bold text-lg tracking-tight truncate">ATS Premium</span>}
        </Link>

        {/* Navigation */}
        <nav className="flex-1 py-6 px-3 space-y-6 overflow-y-auto custom-scrollbar">
          {filteredNavGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {isSidebarOpen && (
                <h4 className="px-3 text-[10px] font-bold text-[#1C1C1C]/30 uppercase tracking-[0.2em] mb-3">
                  {group.title}
                </h4>
              )}
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link key={item.name} href={item.href}>
                    <div className={cn(
                      "group flex items-center h-10 px-3 rounded-xl transition-all relative",
                      isActive ? "bg-[#1C1C1C]/10 text-[#1C1C1C]" : "text-[#1C1C1C]/50 hover:text-[#1C1C1C] hover:bg-[#1C1C1C]/5"
                    )}>
                      <item.icon className={cn("w-5 h-5 shrink-0 transition-transform group-hover:scale-110", isActive ? "text-[#1C1C1C]" : "text-[#1C1C1C]/40 group-hover:text-[#1C1C1C]")} />
                      {isSidebarOpen && <span className="ml-3 text-sm font-bold truncate">{item.name}</span>}
                      {isActive && <div className="absolute left-[-12px] w-1 h-5 bg-[#1C1C1C] rounded-r-full" />}
                    </div>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer / User Profile */}
        <div className="p-4 border-t border-[#1C1C1C]/5">
           <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#E5ECF6] flex items-center justify-center font-bold text-xs text-[#1C1C1C]/60 uppercase shadow-sm">
                {user?.email?.charAt(0) || 'U'}
              </div>
              {isSidebarOpen && (
                <div className="flex-1 overflow-hidden">
                   <p className="text-xs font-bold truncate">{user?.email}</p>
                   <p className="text-[10px] text-[#1C1C1C]/40 font-bold uppercase tracking-widest">{user?.role}</p>
                </div>
              )}
           </div>
           {isSidebarOpen ? (
             <button onClick={logout} className="flex items-center justify-center gap-2 w-full mt-4 py-2 rounded-xl text-red-600 bg-red-50 border border-red-100 hover:bg-red-100 hover:border-red-200 transition-colors font-bold text-[10px] uppercase tracking-widest">
               <LogOut className="w-3.5 h-3.5" /> Đăng xuất
             </button>
           ) : (
             <button onClick={logout} className="flex items-center justify-center w-full mt-4 py-2 rounded-xl text-red-600 bg-red-50 hover:bg-red-100 transition-colors">
               <LogOut className="w-4 h-4" />
             </button>
           )}
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Topbar */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-[#1C1C1C]/5 px-8 flex items-center justify-between z-40 sticky top-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-[#1C1C1C]/5 rounded-xl transition-all">
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center text-xs font-bold tracking-widest uppercase text-[#1C1C1C]/40 ml-4 hidden md:flex">
              Dashboard <ChevronRight className="w-3 h-3 mx-2" /> 
              {pathname?.split('/').pop()?.replace(/-/g, ' ')}
            </div>
          </div>

          <div className="flex items-center gap-6">
             <div className="relative group hidden lg:block">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
               <Input 
                 placeholder="Tìm nhanh..." 
                 className="h-10 w-64 bg-[#1C1C1C]/5 border-none rounded-xl pl-9 text-xs font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10" 
               />
             </div>
             
             <button onClick={() => toast.info('Bạn không có thông báo mới nào')} className="p-2.5 rounded-xl hover:bg-[#1C1C1C]/5 text-[#1C1C1C]/60 transition-all relative">
               <Bell className="w-5 h-5" />
               <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
             </button>
             
             <Link href="/dashboard/settings">
               <button className="p-2.5 rounded-xl hover:bg-[#1C1C1C]/5 text-[#1C1C1C]/60 transition-all">
                 <Settings className="w-5 h-5" />
               </button>
             </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-8 custom-scrollbar">
           {children}
        </main>
      </div>

      {/* Persistent Activity Right Sidebar (Optional/Collapsible) */}
      <aside className="hidden 2xl:flex w-[320px] bg-white border-l border-[#1C1C1C]/5 flex-col">
         <div className="h-16 flex items-center px-6 border-b border-[#1C1C1C]/5">
           <h3 className="font-bold flex items-center gap-2">
             <Activity className="w-4 h-4 text-indigo-500" /> Hoạt động mới nhất
           </h3>
         </div>
         <div className="flex-1 p-6 space-y-6 overflow-y-auto custom-scrollbar">
            {recentApps?.map((app: any, i: number) => (
              <div key={i} className="flex gap-4 group cursor-pointer animate-in fade-in slide-in-from-right-4 duration-500" style={{ animationDelay: `${i * 100}ms` }}>
                 <div className="w-8 h-8 rounded-full bg-[#E5ECF6] flex items-center justify-center text-[10px] font-bold text-[#1C1C1C]/40 shrink-0 italic shadow-sm">
                   {app.candidate.fullName.charAt(0).toUpperCase()}
                 </div>
                 <div className="flex-1">
                    <p className="text-[11px] font-bold text-[#1C1C1C] leading-tight">
                      <span className="text-[#1C1C1C] opacity-40 font-medium">Hồ sơ mới:</span> {app.candidate.fullName} 
                      <span className="text-[#1C1C1C] opacity-40 font-medium ml-1">vừa ứng tuyển vị trí</span> {app.job.title}
                    </p>
                    <p className="text-[9px] text-[#1C1C1C]/30 mt-1 font-bold uppercase tracking-widest">Vừa xong</p>
                 </div>
              </div>
            ))}
            {(!recentApps || recentApps.length === 0) && (
              <div className="text-center py-12">
                 <p className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">Chưa có hoạt động mới</p>
              </div>
            )}
         </div>
      </aside>
    </div>
  );
}
