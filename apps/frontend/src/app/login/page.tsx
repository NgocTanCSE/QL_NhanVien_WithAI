'use client';

export const dynamic = 'force-dynamic';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import api from '@/lib/api';
import { config } from '@/lib/config';
import Link from 'next/link';
import { ChevronLeft, Lock, Mail, Loader2 } from 'lucide-react';
import { Logo } from '@/components/logo';

function LoginForm() {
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

      if (res.data.user) {
        localStorage.setItem('ats_user', JSON.stringify(res.data.user));
        toast.success('Đăng nhập thành công!', {
          description: `Chào mừng trở lại, ${res.data.user.email}` });

        window.location.href = redirectPath || '/dashboard';
      }
    } catch (err: any) {
      toast.error('Đăng nhập thất bại', {
        description: err.response?.data?.message || 'Vui lòng kiểm tra lại email/password.' });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    const baseUrl = config.apiUrl;
    const googleUrl = `${baseUrl.replace(/\/$/, '')}/auth/google`;

    if (redirectPath) {
      sessionStorage.setItem('auth_redirect', redirectPath);
    }
    window.location.href = googleUrl;
  };

  return (
    <div className="w-full max-w-[380px] space-y-8">
      <div className="text-center">
        <Logo className="mx-auto mb-8 h-12 w-12" />
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Chào mừng trở lại</h2>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mt-2">
          Đăng nhập để truy cập hệ thống
        </p>
      </div>

      <div className="snow-card">
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email" className="label-sm">Email</Label>
            <div className="relative group">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30 group-focus-within:text-muted-foreground/60 transition-colors" />
              <Input
                id="email"
                name="email-input"
                type="email"
                required
                autoComplete="username"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 pl-10 bg-secondary/60 border-none rounded-[12px] text-sm focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="label-sm">Mật khẩu</Label>
              <Link href="/forgot-password" className="text-[10px] font-medium text-muted-foreground/60 hover:text-foreground transition-colors">Quên mật khẩu?</Link>
            </div>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/30 group-focus-within:text-muted-foreground/60 transition-colors" />
              <Input
                id="password"
                name="password-input"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 pl-10 bg-secondary/60 border-none rounded-[12px] text-sm focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-12 mt-2 rounded-[12px] bg-foreground hover:bg-foreground/90 text-background font-semibold text-sm transition-all flex items-center justify-center gap-2"
            disabled={loading}
          >
            {loading && <Loader2 className="animate-spin w-4 h-4" />}
            Đăng nhập
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-3 text-muted-foreground/50 text-[10px] font-medium uppercase tracking-widest">
                Hoặc đăng nhập với Google
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-12 rounded-[12px] font-semibold text-sm"
            onClick={handleGoogleLogin}
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Google
          </Button>
        </form>
      </div>

      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[10px] font-medium text-muted-foreground/50 hover:text-foreground transition-colors group"
        >
          <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
          Quay về trang chủ
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 font-sans">
      <Suspense fallback={
        <div className="flex flex-col items-center">
          <Loader2 className="w-10 h-10 animate-spin text-muted-foreground/20" />
          <p className="text-xs font-medium text-muted-foreground/40 uppercase tracking-widest mt-4">
            Đang tải form đăng nhập...
          </p>
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  );
}
