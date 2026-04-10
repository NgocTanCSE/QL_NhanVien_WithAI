'use client';

export const dynamic = 'force-dynamic';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import api from '@/lib/api';
import Link from 'next/link';
import { ChevronLeft, Lock, Mail, Loader2 } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      
      if (res.data.accessToken) {
        document.cookie = `ats_access_token=${res.data.accessToken}; path=/; max-age=86400; SameSite=Lax; Secure`;
        localStorage.setItem('ats_access_token', res.data.accessToken);
      }

      if (res.data.user) {
        localStorage.setItem('ats_user', JSON.stringify(res.data.user));
        toast.success('Đăng nhập thành công!', { 
          description: `Chào mừng trở lại, ${res.data.user.email}` 
        });
        
        window.location.href = redirectPath || '/dashboard';
      }
    } catch (err: any) {
      toast.error('Đăng nhập thất bại', { 
        description: err.response?.data?.message || 'Vui lòng kiểm tra lại email/password.' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[400px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div className="text-center">
         <Link href="/" className="inline-flex items-center gap-2 mb-8 group">
           <div className="w-10 h-10 rounded-xl bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-xl shadow-lg ring-4 ring-white">A</div>
           <span className="font-bold text-2xl tracking-tighter text-[#1C1C1C]">ATS Premium</span>
         </Link>
         <h2 className="text-2xl font-bold text-[#1C1C1C] tracking-tight">Chào mừng trở lại</h2>
         <p className="text-xs font-bold text-[#949494] uppercase tracking-widest mt-2">Dành cho thành viên hệ thống</p>
      </div>

      <div className="bg-white rounded-[24px] p-8 shadow-xl shadow-[#1C1C1C]/5 border border-[#1C1C1C]/5">
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 ml-1">Email Address</Label>
            <div className="relative group">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
              <Input 
                id="email" 
                name="email-input"
                type="email" 
                required 
                autoComplete="off"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 pl-10 bg-[#F7F9FB] border-none rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between ml-1">
              <Label htmlFor="password" className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Password</Label>
              <Link href="#" className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/20 hover:text-[#1C1C1C] transition-colors">Quên mật khẩu?</Link>
            </div>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
              <Input 
                id="password" 
                name="password-input"
                type="password" 
                required 
                autoComplete="new-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 pl-10 bg-[#F7F9FB] border-none rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
              />
            </div>
          </div>

          <button type="submit" className="w-full h-12 mt-4 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl shadow-lg shadow-[#1C1C1C]/10 transition-all font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-2" disabled={loading}>
            {loading && <Loader2 className="animate-spin w-4 h-4" />}
            Đăng Nhập Hệ Thống
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[#1C1C1C]/10" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 font-bold uppercase tracking-widest text-[#1C1C1C]/40">Hoặc tiếp tục với</span>
            </div>
          </div>

          <Button 
            type="button" 
            variant="outline" 
            className="w-full h-12 bg-white hover:bg-gray-50 text-[#1C1C1C] border border-[#1C1C1C]/10 rounded-xl shadow-sm transition-all font-bold text-sm"
            onClick={() => {
              const googleUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/auth/google`;
              
              // Save redirect path if it exists
              if (redirectPath) {
                sessionStorage.setItem('auth_redirect', redirectPath);
              }
              
              window.location.href = googleUrl;
            }}
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Đăng nhập bằng Google
          </Button>
        </form>
      </div>

      <div className="text-center">
        <Link href="/" className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors group">
           <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" /> Quay về trang chủ Career Site
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] px-4 relative overflow-hidden font-sans">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#E3F5FF]/40 rounded-full blur-[100px] -z-10" />
      <Suspense fallback={
        <div className="flex flex-col items-center">
          <Loader2 className="w-10 h-10 animate-spin text-[#1C1C1C]/20" />
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/20 mt-4">Đang tải form đăng nhập...</p>
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  );
}
