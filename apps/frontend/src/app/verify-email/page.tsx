'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { CheckCircle2, XCircle, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PublicHeader } from '@/components/layout/public-header';
import { Footer } from '@/components/layout/footer';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Mã xác thực không hợp lệ hoặc đã hết hạn.');
      return;
    }

    const verify = async () => {
      try {
        const res = await api.get(`/auth/verify-email?token=${token}`);
        setStatus('success');
        setMessage(res.data?.message || 'Xác thực email thành công!');
      } catch (err: any) {
        setStatus('error');
        const data = err.response?.data;
        const raw = data?.error?.message ?? data?.message;
        const msg = typeof raw === 'object' && raw?.message ? raw.message : raw;
        setMessage(typeof msg === 'string' && msg ? msg : 'Có lỗi xảy ra trong quá trình xác thực.');
      }
    };

    verify();
  }, [token]);

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-[#1A1A1A] p-10 rounded-[40px] shadow-2xl border border-[#1C1C1C]/5 text-center animate-in fade-in zoom-in duration-500">
      {status === 'loading' && (
        <div className="flex flex-col items-center gap-6 py-10">
          <Loader2 className="w-16 h-16 text-primary animate-spin" />
          <h2 className="text-2xl font-bold italic tracking-tight">Đang xác thực email...</h2>
          <p className="text-muted-foreground">Vui lòng đợi trong giây lát.</p>
        </div>
      )}

      {status === 'success' && (
        <div className="flex flex-col items-center gap-6 py-10">
          <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center animate-bounce">
            <CheckCircle2 className="w-12 h-12 text-green-500" />
          </div>
          <h2 className="text-3xl font-black italic tracking-tight text-green-600 dark:text-green-400">Thành công!</h2>
          <p className="text-muted-foreground text-lg leading-relaxed">{message}</p>
          <div className="w-full h-px bg-border/50 my-4" />
          <p className="text-sm font-medium mb-6">Bây giờ bạn có thể quay lại trang ứng tuyển để hoàn tất hồ sơ của mình.</p>
          <Button 
            onClick={() => router.push('/jobs')} 
            className="w-full h-14 rounded-2xl bg-primary hover:opacity-90 transition-all font-bold uppercase tracking-widest gap-2"
          >
            Khám phá việc làm khác <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-col items-center gap-6 py-10">
          <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center">
            <XCircle className="w-12 h-12 text-red-500" />
          </div>
          <h2 className="text-3xl font-black italic tracking-tight text-red-600 dark:text-red-400">Thất bại</h2>
          <p className="text-muted-foreground text-lg leading-relaxed">{message}</p>
          <Button 
            variant="outline"
            onClick={() => router.push('/jobs')} 
            className="mt-6 h-12 rounded-xl border-primary/20 text-primary hover:bg-primary/5 font-bold px-8 uppercase tracking-widest text-xs"
          >
            Quay lại trang chủ
          </Button>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FB] dark:bg-black">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <Suspense fallback={
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-sm font-bold uppercase tracking-widest opacity-50 italic">Đang tải...</p>
          </div>
        }>
          <VerifyEmailContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
