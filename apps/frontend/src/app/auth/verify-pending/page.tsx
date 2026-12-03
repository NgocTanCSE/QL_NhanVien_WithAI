'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Suspense, useState } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { Logo } from '@/components/logo';

function VerifyPendingContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const isResend = searchParams.get('resend') === 'true';
  const [isResending, setIsResending] = useState(false);

  const handleResend = async () => {
    if (!email) {
      toast.error('Không có email để gửi lại');
      return;
    }
    setIsResending(true);
    try {
      await api.post('/candidates/send-verification', { email });
      toast.success('Đã gửi lại email xác thực');
    } catch {
      toast.error('Lỗi khi gửi lại email');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="flex justify-center mb-8">
        <Logo iconOnly />
      </div>

      <div className="snow-card text-center">
        <div className="w-20 h-20 rounded-full bg-secondary/60 flex items-center justify-center mx-auto mb-6">
          <Mail className="w-10 h-10 text-muted-foreground/60" />
        </div>

        <h1 className="text-2xl font-bold text-foreground mb-2">Xác thực tài khoản</h1>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          {isResend
            ? 'Tài khoản của bạn vẫn đang chờ xác thực. Vui lòng hoàn tất bước cuối.'
            : 'Bạn đã đăng ký thành công bằng Google. Hãy kiểm tra email để kích hoạt tài khoản.'}{' '}
          {email && <span className="block font-semibold text-foreground break-all mt-2">{email}</span>}
        </p>

        <div className="space-y-4 text-left mb-8">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">Kiểm tra hộp thư đến (Inbox) và Thư rác (Spam).</p>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">Nhấn vào nút &quot;Xác thực Email&quot; trong thư để kích hoạt.</p>
          </div>
        </div>

        <div className="pt-2 space-y-3">
          <Link
            href="/login"
            className="w-full bg-foreground hover:bg-foreground/90 text-background font-semibold py-3 px-6 rounded-[12px] transition-colors flex items-center justify-center gap-2 group"
          >
            Quay lại đăng nhập
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>

          <p className="text-xs text-muted-foreground">
            Không nhận được email sau 5 phút?{' '}
            <button
              onClick={handleResend}
              disabled={isResending}
              className="text-foreground underline transition-colors"
            >
              {isResending ? 'Đang gửi...' : 'Gửi lại'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyPendingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 font-sans">
      <Suspense fallback={<div className="text-foreground">Đang tải...</div>}>
        <VerifyPendingContent />
      </Suspense>

      <p className="mt-10 text-xs text-muted-foreground/40">
        &copy; {new Date().getFullYear()} ATS Premium. All rights reserved.
      </p>
    </div>
  );
}
