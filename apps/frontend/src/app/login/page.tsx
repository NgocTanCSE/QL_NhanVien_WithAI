'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import api from '@/lib/api';
import Link from 'next/link';
import { ChevronLeft, Lock, Mail } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      
      // Store token in BOTH cookie and localStorage for maximum reliability
      if (res.data.accessToken) {
        document.cookie = `ats_access_token=${res.data.accessToken}; path=/; max-age=86400; SameSite=Lax; Secure`;
        localStorage.setItem('ats_access_token', res.data.accessToken);
      }

      // Store user info
      if (res.data.user) {
        localStorage.setItem('ats_user', JSON.stringify(res.data.user));
        toast.success('Đăng nhập thành công!', { 
          description: `Chào mừng trở lại, ${res.data.user.email}` 
        });
        
        // Use window.location for a hard redirect to ensure cookies are fresh
        window.location.href = '/dashboard';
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
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9FB] px-4 relative overflow-hidden font-sans">
      {/* Subtle background blob */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#E3F5FF]/40 rounded-full blur-[100px] -z-10" />

      <div className="w-full max-w-[400px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        <div className="text-center">
           <Link href="/" className="inline-flex items-center gap-2 mb-8 group">
             <div className="w-10 h-10 rounded-xl bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-xl shadow-lg ring-4 ring-white">A</div>
             <span className="font-bold text-2xl tracking-tighter text-[#1C1C1C]">ATS Premium</span>
           </Link>
           <h2 className="text-2xl font-bold text-[#1C1C1C] tracking-tight">Chào mừng trở lại</h2>
           <p className="text-xs font-bold text-[#949494] uppercase tracking-widest mt-2">Dành cho Quản trị viên & Phỏng vấn viên</p>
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

            <Button type="submit" className="w-full h-12 mt-4 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl shadow-lg shadow-[#1C1C1C]/10 transition-all font-bold text-sm uppercase tracking-widest" disabled={loading}>
              {loading && <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"/>}
              Đăng Nhập Hệ Thống
            </Button>
          </form>
        </div>

        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors group">
             <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" /> Quay về trang chủ Career Site
          </Link>
        </div>
      </div>
    </div>
  );
}
