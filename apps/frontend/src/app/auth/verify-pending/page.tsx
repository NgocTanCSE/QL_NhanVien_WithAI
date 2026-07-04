'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Suspense, useState } from 'react';
import api from '@/lib/api';
import { toast } from 'sonner';

function VerifyPendingContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || 'email của bạn';
  const isResend = searchParams.get('resend') === 'true';
  const [isResending, setIsResending] = useState(false);

  const handleResend = async () => {
    if (!email || email === 'email của bạn') {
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
    <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-2xl z-10 text-center">
      <div className="w-20 h-20 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-500/30 shadow-[0_0_20px_rgba(37,99,235,0.2)]">
        <Mail className="w-10 h-10 text-blue-400" />
      </div>

      <h1 className="text-3xl font-bold text-white mb-2">Xác thực tài khoản</h1>
      <p className="text-slate-400 mb-8">
        {isResend 
          ? 'Chào bạn trở lại! Tài khoản của bạn vẫn đang chờ xác thực.' 
          : 'Tuyệt vời! Bạn đã đăng ký thành công bằng Google.'}
      </p>

      <div className="bg-slate-800/50 rounded-2xl p-6 mb-8 border border-slate-700/50">
        <p className="text-sm text-slate-400 mb-2">Chúng tôi đã gửi link kích hoạt đến:</p>
        <p className="text-lg font-medium text-blue-300 break-all">{email}</p>
      </div>

      <div className="space-y-4 text-left mb-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
          <p className="text-sm text-slate-300">Vui lòng kiểm tra hộp thư đến (Inbox) hoặc Thư rác (Spam).</p>
        </div>
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
          <p className="text-sm text-slate-300">Nhấn vào nút "Xác thực Email ngay" trong thư để tiếp tục.</p>
        </div>
      </div>

      <div className="pt-4 space-y-3">
        <Link 
          href="/auth/login"
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 group"
        >
          Quay lại đăng nhập
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </Link>
        
        <p className="text-xs text-slate-500 mt-4">
          Nếu bạn không nhận được email sau 5 phút? 
          <button 
            onClick={handleResend}
            disabled={isResending}
            className="text-blue-400 hover:text-blue-300 ml-1 underline transition-colors"
          >
            {isResending ? 'Đang gửi...' : 'Gửi lại'}
          </button>
        </p>
      </div>
    </div>
  );
}

export default function VerifyPendingPage() {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 blur-[120px] rounded-full" />
      </div>

      <Suspense fallback={<div className="text-white">Đang tải...</div>}>
        <VerifyPendingContent />
      </Suspense>

      <p className="mt-8 text-slate-500 text-sm">
        &copy; 2026 Visionary ATS. Đội ngũ tinh hoa.
      </p>
    </div>
  );
}
