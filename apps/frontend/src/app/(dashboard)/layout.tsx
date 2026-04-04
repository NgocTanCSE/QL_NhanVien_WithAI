'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  Users, 
  Briefcase, 
  Settings, 
  LogOut, 
  FileText, 
  BarChart3, 
  Bell,
  Search,
  ChevronRight,
  Clock,
  Calendar,
  UserPlus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, role, isAdmin, isHR, isInterviewer, logout, loading } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    // Update clock
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getNavItems = () => {
    const common = [
      { name: 'Tổng Quan', href: '/dashboard', icon: LayoutDashboard },
    ];

    if (isAdmin) {
      return [
        ...common,
        { name: 'Quản Lý Người Dùng', href: '/dashboard/users', icon: Users },
        { name: 'Báo Cáo Hệ Thống', href: '/dashboard/reports', icon: BarChart3 },
      ];
    }

    if (isHR) {
      return [
        ...common,
        { name: 'Tin Tuyển Dụng', href: '/dashboard/jobs', icon: Briefcase },
        { name: 'Kanban Pipeline', href: '/dashboard/pipeline', icon: Users },
        { name: 'Lịch Phỏng Vấn', href: '/dashboard/interviews', icon: Calendar },
      ];
    }

    if (isInterviewer) {
      return [
        ...common,
        { name: 'Lịch Phân Công', href: '/dashboard/interviews', icon: Calendar },
        { name: 'Đánh Giá & Phản Hồi', href: '/dashboard/evaluations', icon: FileText },
      ];
    }

    return common;
  };

  const navItems = getNavItems();

  const handleLogout = () => {
    logout();
    toast.info('Đã đăng xuất');
  };

  if (!user) return (
    <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center">
      <div className="animate-spin w-8 h-8 rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex">
      {/* SnowUI Sidebar */}
      <aside className="w-[212px] bg-white border-r border-[#1C1C1C]/5 flex flex-col fixed inset-y-0 z-50">
        <div className="p-6">
          <Link href="/dashboard" className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-xl">A</div>
            <span className="font-bold text-[#1C1C1C] tracking-tight">ATS Premium</span>
          </Link>

          <div className="space-y-6">
            <div>
              <p className="label-sm mb-4">Dashboards</p>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link 
                      key={item.href}
                      href={item.href} 
                      className={cn(
                        "sidebar-item transition-all",
                        isActive ? "sidebar-item-active" : "sidebar-item-hover text-[#1C1C1C]/60"
                      )}
                    >
                      <item.icon className={cn("w-4 h-4", isActive ? "text-[#1C1C1C]" : "text-[#1C1C1C]/40")} />
                      {item.name}
                    </Link>
                  )
                })}
              </nav>
            </div>

            <div>
              <p className="label-sm mb-4">Hệ thống</p>
              <nav className="space-y-1">
                <Link href="/dashboard/settings" className="sidebar-item sidebar-item-hover text-[#1C1C1C]/60">
                  <Settings className="w-4 h-4 text-[#1C1C1C]/40" />
                  Cài đặt
                </Link>
                <button 
                  onClick={handleLogout}
                  className="w-full sidebar-item sidebar-item-hover text-red-500/80"
                >
                  <LogOut className="w-4 h-4 text-red-500/40" />
                  Đăng xuất
                </button>
              </nav>
            </div>
          </div>
        </div>

        <div className="mt-auto p-6">
           <div className="flex items-center gap-2 text-xs text-[#1C1C1C]/40 font-medium">
             <div className="w-5 h-5 rounded-full bg-[#1C1C1C]/5 flex items-center justify-center">S</div>
             <span>SnowUI Framework</span>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-[212px] flex flex-col min-h-screen">
        {/* SnowUI Topbar */}
        <header className="h-16 px-6 flex items-center justify-between border-b border-[#1C1C1C]/5 bg-[#F7F9FB] sticky top-0 z-40">
           {/* Left: Breadcrumbs */}
           <div className="flex items-center gap-2 text-sm">
             <span className="text-[#1C1C1C]/40">Dashboards</span>
             <ChevronRight className="w-3 h-3 text-[#1C1C1C]/20" />
             <span className="font-medium text-[#1C1C1C]">
               {navItems.find(item => item.href === pathname)?.name || 'Tổng Quan'}
             </span>
           </div>

           {/* Right: Actions */}
           <div className="flex items-center gap-4">
             <div className="relative hidden lg:block">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
               <Input 
                 placeholder="Tìm kiếm..." 
                 className="w-64 h-9 pl-9 bg-[#1C1C1C]/5 border-none rounded-lg text-sm focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
               />
             </div>

             <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#1C1C1C]/5 text-xs font-medium text-[#1C1C1C]/60">
               <div className="flex items-center gap-1">
                 <Clock className="w-3 h-3" />
                 {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
               </div>
               <div className="w-px h-3 bg-[#1C1C1C]/10" />
               <div className="flex items-center gap-1">
                 <Calendar className="w-3 h-3" />
                 {currentTime.toLocaleDateString([], { day: '2-digit', month: 'short' })}
               </div>
             </div>

             <Button variant="ghost" size="icon" className="relative h-9 w-9 text-[#1C1C1C]/40 hover:bg-[#1C1C1C]/5">
               <Bell className="w-4 h-4" />
               <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-red-500 border-2 border-[#F7F9FB]"></span>
             </Button>

             <div className="w-8 h-8 rounded-full bg-[#E5ECF6] flex items-center justify-center overflow-hidden border border-[#1C1C1C]/5 cursor-pointer">
                <span className="text-xs font-bold text-[#1C1C1C]/60 uppercase">{user.email.charAt(0)}</span>
             </div>
           </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-6 lg:p-8">
           {children}
        </div>
      </main>
    </div>
  );
}
