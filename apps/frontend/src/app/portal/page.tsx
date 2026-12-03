'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import Link from 'next/link'
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Search, ArrowRight, Mail, Phone, Loader2, ClipboardList } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import api from '@/lib/api';

export default function CandidatePortalPage() {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await api.get('/candidates/check-status', { params: { email } });
      if (res.data.isVerified) {
        sessionStorage.setItem('portal_email', email);
        router.push('/portal/status');
      } else {
        toast.error('Không tìm thấy hồ sơ', {
          description: 'Email chưa được xác thực hoặc chưa có đơn ứng tuyển nào.'
        });
      }
    } catch {
      toast.error('Không tìm thấy hồ sơ', {
        description: 'Vui lòng kiểm tra lại Email và Số điện thoại của bạn.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-10">
           <div className="w-16 h-16 bg-[#1C1C1C] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-[#1C1C1C]/10">
              <Search className="w-8 h-8 text-white" />
           </div>
           <h1 className="text-3xl font-bold text-[#1C1C1C] tracking-tight">Cổng Thông Tin Ứng Viên</h1>
           <p className="text-[#1C1C1C]/40 mt-2 font-medium uppercase tracking-widest text-[10px]">Tra cứu trạng thái hồ sơ của bạn</p>
        </div>

        <Card className="border-none shadow-2xl shadow-[#1C1C1C]/5 rounded-[32px] overflow-hidden bg-white">
          <CardHeader className="pb-2 pt-8 px-8">
            <CardTitle className="text-lg font-bold text-[#1C1C1C]">Tra cứu nhanh</CardTitle>
            <CardDescription className="text-xs">Nhập thông tin bạn đã dùng khi ứng tuyển.</CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            <form onSubmit={handleLookup} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="lookup-email" className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 ml-1">Email ứng tuyển</label>
                <div className="relative">
                   <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
                   <Input id="lookup-email"
                    type="email"
                    required
                    placeholder="example@gmail.com"
                    className="h-12 pl-12 bg-[#F7F9FB] border-none rounded-2xl focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                   />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="lookup-phone" className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 ml-1">Số điện thoại</label>
                <div className="relative">
                   <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
                   <Input id="lookup-phone"
                    type="tel"
                    required
                    placeholder="0901234567"
                    className="h-12 pl-12 bg-[#F7F9FB] border-none rounded-2xl focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                   />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-2xl font-bold text-sm shadow-lg shadow-[#1C1C1C]/10 gap-2 mt-4"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Tra cứu hồ sơ'}
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center mt-8 text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">
          Bạn chưa ứng tuyển? <Link href="/jobs" className="text-[#1C1C1C]/60 hover:text-[#1C1C1C] underline underline-offset-4">Xem các vị trí đang tuyển</Link>
        </p>

        <a
          href="/portal/test"
          className="mt-4 flex items-center justify-between gap-3 bg-white border border-[#1C1C1C]/5 rounded-3xl p-5 shadow-sm hover:shadow-md hover:border-[#1C1C1C]/15 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#1C1C1C] rounded-xl flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1C1C1C]">Làm bài test năng lực</p>
              <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Quiz thử nghiệm kỹ năng trước khi ứng tuyển</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#1C1C1C]/40" />
        </a>
      </div>
    </div>
  );
}
