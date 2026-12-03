'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Briefcase, LogOut, LayoutDashboard} from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/logo';

export function PublicHeader() {
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem('ats_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        console.error('Failed to parse user from localStorage');
      }
    }
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('ats_user');
    localStorage.removeItem('ats_access_token');
    document.cookie = "ats_access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
    setUser(null);
    toast.success('Đã đăng xuất');
    router.push('/');
    router.refresh();
  };

  return (
    <nav className="h-16 px-6 md:px-12 flex justify-between items-center bg-white/80 backdrop-blur-sm sticky top-0 z-50 border-b border-border">
      <Link href="/" className="flex items-center gap-2">
        <Logo className="h-9 w-auto" />
      </Link>
      
      <div className="flex items-center gap-4 md:gap-8">
        <Link href="/jobs" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors hidden sm:block">
          Tuyển Dụng
        </Link>
        
        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0 overflow-hidden ring-2 ring-border hover:ring-muted transition-all">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user.avatarUrl || ''} alt={user.email} />
                  <AvatarFallback className="bg-secondary text-foreground font-bold">
                    {user.email?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-bold leading-none">{user.fullName || 'Người dùng'}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link href="/dashboard" className="flex items-center">
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  <span>Bảng điều khiển</span>
                </Link>
              </DropdownMenuItem>
              {user.role === 'CANDIDATE' && (
                <DropdownMenuItem asChild className="cursor-pointer">
                  <Link href="/dashboard/my-applications" className="flex items-center">
                    <Briefcase className="mr-2 h-4 w-4" />
                    <span>Hồ sơ ứng tuyển</span>
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Đăng xuất</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link href="/login">
            <Button variant="outline" className="rounded-lg border-border text-foreground hover:bg-secondary transition-all px-6">
              Đăng nhập
            </Button>
          </Link>
        )}
      </div>
    </nav>
  );
}
