'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] px-4">
        <div className="text-center space-y-4">
          <h2 className="text-xl font-bold text-red-600">Liên kết không hợp lệ</h2>
          <p className="text-sm text-[#1C1C1C]/60">Token đặt lại mật khẩu không tồn tại hoặc đã hết hạn.</p>
          <Link href="/forgot-password">
            <Button variant="outline">Yêu cầu liên kết mới</Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setSuccess(true);
      toast.success('Đặt lại mật khẩu thành công!');
      setTimeout(() => router.push('/login'), 2000);
    } catch {
      toast.error('Token không hợp lệ hoặc đã hết hạn');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] px-4">
        <div className="text-center space-y-6 animate-in fade-in duration-500">
          <div className="w-16 h-16 bg-green-100 rounded-full mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-[#1C1C1C]">Đặt lại mật khẩu thành công!</h2>
          <p className="text-sm text-[#1C1C1C]/60">Đang chuyển hướng đến trang đăng nhập...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] px-4">
      <div className="w-full max-w-[400px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        <div className="text-center">
          <Link href="/login" className="inline-flex items-center gap-2 mb-8 group">
            <div className="w-10 h-10 rounded-xl bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-xl shadow-lg ring-4 ring-white">A</div>
            <span className="font-bold text-2xl tracking-tighter text-[#1C1C1C]">ATS Premium</span>
          </Link>
          <h2 className="text-2xl font-bold text-[#1C1C1C] tracking-tight">Đặt lại mật khẩu</h2>
          <p className="text-xs font-bold text-[#949494] uppercase tracking-widest mt-2">Nhập mật khẩu mới của bạn</p>
        </div>

        <div className="bg-white rounded-[24px] p-8 shadow-xl shadow-[#1C1C1C]/5 border border-[#1C1C1C]/5">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 ml-1">Mật khẩu mới</Label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
                <Input
                  type="password"
                  required
                  placeholder="Tối thiểu 6 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pl-10 bg-[#F7F9FB] border-none rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 ml-1">Xác nhận mật khẩu</Label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
                <Input
                  type="password"
                  required
                  placeholder="Nhập lại mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-12 pl-10 bg-[#F7F9FB] border-none rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
                />
              </div>
            </div>

            <button type="submit" className="w-full h-12 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl shadow-lg shadow-[#1C1C1C]/10 transition-all font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-2" disabled={loading}>
              {loading && <Loader2 className="animate-spin w-4 h-4" />}
              Đặt lại mật khẩu
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link href="/login" className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors group">
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" /> Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
