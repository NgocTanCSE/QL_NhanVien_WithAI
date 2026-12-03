'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Logo } from '@/components/logo';

function AuthCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    const isCandidate = searchParams.get('isCandidate') === 'true';

    if (token) {
      // 1. Save Token
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `ats_access_token=${token}; path=/; max-age=86400; SameSite=Lax${isSecure ? '; Secure' : ''}`;
      localStorage.setItem('ats_access_token', token);

      // 2. Decode JWT payload locally to get User/Candidate info instead of immediate API hit
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        localStorage.setItem('ats_user', JSON.stringify({
          id: payload.sub,
          email: payload.email,
          role: payload.role
        }));

        toast.success(`Đăng nhập thành công với Google!`);
        
        // Check for stored redirect path
        const storedRedirect = sessionStorage.getItem('auth_redirect');
        if (storedRedirect) {
          sessionStorage.removeItem('auth_redirect');
          router.push(storedRedirect);
          return;
        }

        // Default redirects
        if (isCandidate) {
          router.push('/'); // Candidates go to Home page (Job Board) instead of Portal
        } else {
          router.push('/dashboard'); // ATS Backend Dashboard
        }
      } catch {
        toast.error('Token không hợp lệ, vui lòng đăng nhập lại.');
        router.push('/login');
      }
    } else {
      toast.error('Không tìm thấy thông tin đăng nhập từ Google');
      router.push('/login');
    }
  }, [searchParams, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Logo iconOnly />
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Đang xác thực thông tin…</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AuthCallbackHandler />
    </Suspense>
  );
}
