'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useLanguage } from '@/providers/language-provider';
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
import { NotificationPopover } from '@/components/dashboard/notification-popover';
import { ThemeToggle } from '@/components/dashboard/theme-toggle';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { t, language } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setSidebarOpen] = useState(true);

  // --- Route Guard Logic ---
  React.useEffect(() => {
    if (!user) return;

    const isCandidate = user.role === 'CANDIDATE';
    const isEmployee = user.role === 'EMPLOYEE';
    const isAdmin = user.role === 'ADMIN';
    const isHR = user.role === 'HR';

    // Restricted paths for Candidates & Employees
    const hrAdminPaths = [
      '/dashboard/pipeline',
      '/dashboard/users',
      '/dashboard/admin',
      '/dashboard/jobs',
      '/dashboard/payslips/admin',
      '/dashboard/hr',
      '/dashboard/reports'
    ];

    if (isCandidate || isEmployee) {
      if (hrAdminPaths.some(path => pathname?.startsWith(path))) {
        toast.error('Giao diện quản trị chỉ dành cho HR/Admin. Đang chuyển hướng...');
        router.push(isCandidate ? '/dashboard/my-applications' : '/dashboard/employee/profile');
      }
      
      // Also prevent landing on the generic /dashboard overview meant for admins
      if (pathname === '/dashboard') {
        router.push(isCandidate ? '/dashboard/my-applications' : '/dashboard/employee/profile');
      }
    }
  }, [user, pathname, router]);

  const { data: recentApps } = useQuery({
    queryKey: ['recent-activities'],
    queryFn: async () => {
      const res = await api.get('/applications');
      return res.data.slice(0, 10);
    },
    enabled: typeof window !== 'undefined' && user?.role !== 'CANDIDATE',
    refetchInterval: typeof window !== 'undefined' && user?.role !== 'CANDIDATE' ? 30000 : false,
  });

  const navGroups = [
    {
      title: t('sidebar.system'),
      role: 'ADMIN',
      items: [
        { name: t('sidebar.overview'), href: '/dashboard', icon: LayoutDashboard },
        { name: t('sidebar.posts'), href: '/dashboard/admin/posts', icon: ShieldCheck },
        { name: t('sidebar.users'), href: '/dashboard/users', icon: Users },
        { name: t('sidebar.logs'), href: '/dashboard/admin/logs', icon: History },
      ]
    },
    {
      title: t('sidebar.recruitment'),
      role: 'HR',
      items: [
        { name: t('sidebar.pipeline'), href: '/dashboard/pipeline', icon: Layers },
        { name: t('sidebar.jobs'), href: '/dashboard/jobs', icon: Briefcase },
        { name: t('sidebar.onboarding_hr'), href: '/dashboard/hr/onboarding', icon: CheckSquare },
        { name: t('sidebar.payslips_hr'), href: '/dashboard/payslips/admin', icon: Wallet },
      ]
    },
    {
      title: t('sidebar.personal'),
      items: [
        { name: t('sidebar.profile'), href: '/dashboard/employee/profile', icon: User },
        { name: t('sidebar.leaves'), href: '/dashboard/employee/leaves', icon: Calendar },
        { name: t('sidebar.payslips'), href: '/dashboard/employee/payslips', icon: Wallet },
        { name: t('sidebar.onboarding'), href: '/dashboard/employee/onboarding', icon: CheckSquare },
        { name: t('sidebar.my_apps'), href: '/dashboard/my-applications', icon: Briefcase },
      ]
    }
  ];

  const filteredNavGroups = navGroups.filter(group => {
    const userRole = user?.role || '';
    
    // Nếu là Admin hoặc HR, ẩn phần Cá nhân (theo yêu cầu hiện tại của bạn)
    if (['ADMIN', 'HR'].includes(userRole) && group.title === t('sidebar.personal')) {
      return false;
    }
    
    // Nếu là EMPLOYEE, CHỈ hiện phần Cá nhân
    if (userRole === 'EMPLOYEE') {
      return group.title === t('sidebar.personal');
    }

    // Nếu là CANDIDATE, chỉ hiện My Apps (đã lọc trong group.items ở bước sau nếu cần)
    if (userRole === 'CANDIDATE') {
      return group.title === t('sidebar.personal');
    }

    if (!group.role) return true;
    return group.role === userRole || (group.role === 'HR' && userRole === 'ADMIN');
  }).map(group => {
    // Lọc nhỏ hơn trong từng group dựa trên role cụ thể nếu cần
    if (user?.role === 'CANDIDATE') {
      return {
        ...group,
        items: group.items.filter(item => item.href === '/dashboard/my-applications')
      };
    }
    if (user?.role === 'EMPLOYEE') {
      return {
        ...group,
        items: group.items.filter(item => item.href !== '/dashboard/my-applications')
      };
    }
    return group;
  });

  return (
    <div className="flex h-screen bg-[#F7F9FB] dark:bg-[#1C1C1C] font-sans text-[#1C1C1C] dark:text-white transition-colors duration-300">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-[#1C1C1C]/20 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "bg-white dark:bg-[#282828] border-r border-[#1C1C1C]/5 dark:border-white/5 transition-all duration-300 flex flex-col z-50",
        "fixed md:relative h-full", // Mobile: fixed, Desktop: relative
        isSidebarOpen ? "w-[240px] translate-x-0" : "w-[64px] md:translate-x-0 -translate-x-full"
      )}>
        {/* Header */}
        <Link href="/" className="h-16 flex items-center px-4 border-b border-[#1C1C1C]/5 dark:border-white/5 overflow-hidden hover:bg-[#1C1C1C]/2 dark:hover:bg-white/2 transition-colors">
          <div className="w-8 h-8 rounded-lg bg-[#1C1C1C] dark:bg-white flex items-center justify-center text-white dark:text-black font-bold text-lg shrink-0 shadow-sm">
            A
          </div>
          {isSidebarOpen && <span className="ml-3 font-bold text-lg tracking-tight truncate">ATS Premium</span>}
        </Link>

        {/* Navigation */}
        <nav className="flex-1 py-6 px-3 space-y-6 overflow-y-auto custom-scrollbar">
          {filteredNavGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {isSidebarOpen && (
                <h4 className="px-3 text-[10px] font-bold text-[#1C1C1C]/30 dark:text-white/30 uppercase tracking-[0.2em] mb-3">
                  {group.title}
                </h4>
              )}
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link key={item.name} href={item.href}>
                    <div className={cn(
                      "group flex items-center h-10 px-3 rounded-xl transition-all relative",
                      isActive ? "bg-[#1C1C1C]/10 dark:bg-white/10 text-[#1C1C1C] dark:text-white" : "text-[#1C1C1C]/50 dark:text-white/50 hover:text-[#1C1C1C] dark:hover:text-white hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5"
                    )}>
                      <item.icon className={cn("w-5 h-5 shrink-0 transition-transform group-hover:scale-110", isActive ? "text-[#1C1C1C] dark:text-white" : "text-[#1C1C1C]/40 dark:text-white/40 group-hover:text-[#1C1C1C] dark:group-hover:text-white")} />
                      {isSidebarOpen && <span className="ml-3 text-sm font-bold truncate">{item.name}</span>}
                      {isActive && <div className="absolute left-[-12px] w-1 h-5 bg-[#1C1C1C] dark:bg-white rounded-r-full" />}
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
        <header className="h-16 bg-white/80 dark:bg-black/60 backdrop-blur-md border-b border-[#1C1C1C]/5 dark:border-white/5 px-8 flex items-center justify-between z-40 sticky top-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5 rounded-xl transition-all">
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center text-xs font-bold tracking-widest uppercase text-[#1C1C1C]/40 dark:text-white/40 ml-4 hidden md:flex">
                {pathname?.includes('admin') ? t('sidebar.system') : 'DASHBOARD'} <ChevronRight className="w-3 h-3 mx-2" /> 
              {pathname?.split('/').pop()?.replace(/-/g, ' ')}
            </div>
          </div>

          <div className="flex items-center gap-6">
             <div className="relative group hidden lg:block">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 dark:text-white/20 group-focus-within:text-[#1C1C1C]/60 dark:group-focus-within:text-white/60 transition-colors" />
               <Input 
                 placeholder={t('navbar.search')} 
                 className="h-10 w-64 bg-[#1C1C1C]/5 dark:bg-white/5 border-none rounded-xl pl-9 text-xs font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10 dark:focus-visible:ring-white/10" 
                 onKeyDown={(e) => {
                   if (e.key === 'Enter') {
                     toast.success(t('navbar.search') + ': ' + (e.target as HTMLInputElement).value);
                   }
                 }}
               />
             </div>
             
             <NotificationPopover />
             
             <ThemeToggle />
             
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

      {/* Persistent Activity Right Sidebar (Admin/HR Only) */}
      {(user?.role === 'ADMIN' || user?.role === 'HR') && (
        <aside className="hidden 2xl:flex w-[320px] bg-white dark:bg-[#1C1C1C] border-l border-[#1C1C1C]/5 dark:border-white/5 flex flex-col">
         <div className="h-16 flex items-center px-6 border-b border-[#1C1C1C]/5 dark:border-white/5">
           <h3 className="font-bold flex items-center gap-2 dark:text-white">
             <Activity className="w-4 h-4 text-indigo-500" /> {language === 'vi' ? 'Hoạt động mới nhất' : 'Latest Activity'}
           </h3>
         </div>
         <div className="flex-1 p-6 space-y-6 overflow-y-auto custom-scrollbar">
            {recentApps?.map((app: any, i: number) => (
              <div key={i} className="flex gap-4 group cursor-pointer animate-in fade-in slide-in-from-right-4 duration-500" style={{ animationDelay: `${i * 100}ms` }}>
                 <div className="w-8 h-8 rounded-full bg-[#E5ECF6] dark:bg-white/5 flex items-center justify-center text-[10px] font-bold text-[#1C1C1C]/40 dark:text-white/40 shrink-0 italic shadow-sm">
                   {app.candidate.fullName.charAt(0).toUpperCase()}
                 </div>
                 <div className="flex-1">
                    <p className="text-[11px] font-bold text-[#1C1C1C] dark:text-white leading-tight">
                      <span className="text-[#1C1C1C] dark:text-white opacity-40 font-medium">{language === 'vi' ? 'Hồ sơ mới:' : 'New Candidate:'}</span> {app.candidate.fullName} 
                      <span className="text-[#1C1C1C] dark:text-white opacity-40 font-medium ml-1">{language === 'vi' ? 'vừa ứng tuyển vị trí' : 'just applied for'}</span> {app.job.title}
                    </p>
                    <p className="text-[9px] text-[#1C1C1C]/30 dark:text-white/30 mt-1 font-bold uppercase tracking-widest">{language === 'vi' ? 'Vừa xong' : 'Just now'}</p>
                 </div>
              </div>
            ))}
            {(!recentApps || recentApps.length === 0) && (
              <div className="text-center py-12">
                 <p className="text-[10px] font-bold text-[#1C1C1C]/20 dark:text-white/20 uppercase tracking-widest">
                   {language === 'vi' ? 'Chưa có hoạt động mới' : 'No recent activity'}
                 </p>
              </div>
            )}
         </div>
       </aside>
      )}
    </div>
  );
}
