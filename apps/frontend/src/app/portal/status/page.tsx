'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  ArrowLeft,
  ExternalLink,
  MapPin,
  ClipboardList,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import api from '@/lib/api';

const STATUS_MAP: Record<string, { title: string; description: string }> = {
  NEW: { title: 'Hồ sơ mới', description: 'Hệ thống đã nhận được hồ sơ của bạn và đang chờ HR xem xét.' },
  SCREENING: { title: 'Sàng lọc CV', description: 'HR đã xem xét CV và đánh giá mức độ phù hợp với vị trí.' },
  REVIEWING: { title: 'Đang xem xét', description: 'Hồ sơ của bạn đang được đánh giá chi tiết bởi đội tuyển dụng.' },
  INTERVIEW: { title: 'Phỏng vấn', description: 'Chúc mừng! Bạn đã được mời phỏng vấn. Vui lòng kiểm tra email.' },
  OFFER: { title: 'Mời nhận việc', description: 'Bạn đã nhận được thư mời làm việc. Hãy kiểm tra chi tiết.' },
  HIRED: { title: 'Đã tuyển dụng', description: 'Chúc mừng! Bạn đã chính thức gia nhập công ty.' },
  REJECTED: { title: 'Không đạt', description: 'Rất tiếc hồ sơ của bạn chưa phù hợp cho vị trí này. Cảm ơn bạn đã ứng tuyển.' },
};

const PIPELINE_STEPS = ['NEW', 'SCREENING', 'REVIEWING', 'INTERVIEW', 'OFFER', 'HIRED'];

export default function CandidateStatusPage() {
  const email = typeof window !== 'undefined' ? sessionStorage.getItem('portal_email') : null;

  const { data: applications, isLoading } = useQuery<any[]>({
    queryKey: ['portal-applications', email],
    queryFn: async () => {
      const res = await api.get('/candidates/applications-by-email', { params: { email } });
      return res.data;
    },
    enabled: !!email,
  });

  const app = applications?.[0];
  const currentStatus = app?.status || 'NEW';
  const currentStepIndex = PIPELINE_STEPS.indexOf(currentStatus);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]/20" />
      </div>
    );
  }

  if (!app) {
    return (
      <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#1C1C1C] mb-4">Không tìm thấy hồ sơ</h1>
          <p className="text-[#1C1C1C]/40 mb-6">Vui lòng quay lại tra cứu.</p>
          <Link href="/portal">
            <Button className="bg-[#1C1C1C] text-white rounded-xl">Tra cứu lại</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FB] pb-20">
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-[#1C1C1C]/5 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/portal" className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors">
            <ArrowLeft className="w-4 h-4" /> Trở lại tra cứu
          </Link>
          <span className="text-sm font-bold text-[#1C1C1C]">ATS Portal</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-700">
            <div className="flex flex-col gap-4">
              <div>
                <h1 className="text-3xl font-bold text-[#1C1C1C] tracking-tight">{app.job?.title || 'Vị trí tuyển dụng'}</h1>
                <div className="flex items-center gap-4 mt-2 text-xs text-[#1C1C1C]/40 font-medium">
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {app.job?.department || 'N/A'}</span>
                  <span className="flex items-center gap-1.5 font-bold text-[#1C1C1C]/60">• {STATUS_MAP[currentStatus]?.title || currentStatus}</span>
                </div>
              </div>

              <div className="bg-white rounded-[32px] border border-[#1C1C1C]/5 p-8 shadow-sm">
                <h2 className="text-sm font-bold text-[#1C1C1C] mb-8 uppercase tracking-widest text-center">Tiến độ ứng tuyển</h2>

                <div className="relative space-y-8">
                  <div className="absolute left-[15px] top-2 bottom-2 w-0.5 bg-[#F7F9FB]" />

                  {PIPELINE_STEPS.map((step, index) => {
                    const isCompleted = index < currentStepIndex;
                    const isCurrent = index === currentStepIndex;
                    const isPending = index > currentStepIndex;
                    const stepInfo = STATUS_MAP[step];

                    return (
                      <div key={step} className="relative flex gap-6 group">
                        <div className={cn(
                          "w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 transition-all",
                          isCompleted ? "bg-[#1C1C1C] border-[#1C1C1C]" :
                            isCurrent ? "bg-white border-[#1C1C1C] animate-pulse" : "bg-white border-[#F7F9FB]"
                        )}>
                          {isCompleted ? <CheckCircle2 className="w-4 h-4 text-white" /> : <Circle className={cn("w-2 h-2", isCurrent ? "bg-[#1C1C1C] rounded-full" : "text-[#F7F9FB]")} />}
                        </div>

                        <div className="flex-1 pb-8 group-last:pb-0">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className={cn("text-sm font-bold", isPending ? "text-[#1C1C1C]/20" : "text-[#1C1C1C]")}>{stepInfo.title}</h3>
                            {isCompleted && <span className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Hoàn thành</span>}
                            {isCurrent && <span className="text-[10px] font-bold text-[#1C1C1C]/60 uppercase tracking-widest">Hiện tại</span>}
                          </div>
                          <p className={cn("text-xs leading-relaxed", isPending ? "text-[#1C1C1C]/10" : "text-[#1C1C1C]/40")}>
                            {stepInfo.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 animate-in fade-in slide-in-from-right-10 duration-700 delay-100">
            <Card className="rounded-[32px] border-none shadow-xl shadow-[#1C1C1C]/5 bg-white overflow-hidden">
              <div className="p-8 pb-4">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-[#F7F9FB] flex items-center justify-center font-bold text-lg text-[#1C1C1C]/60 italic">
                    {app.candidate?.fullName?.charAt(0) || 'U'}
                  </div>
                  <Badge className={cn(
                    "border-none text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest",
                    currentStatus === 'HIRED' ? "bg-[#BAEDBD] text-[#1C1C1C]" :
                    currentStatus === 'REJECTED' ? "bg-red-100 text-red-700" :
                    "bg-[#E3F5FF] text-[#1C1C1C]"
                  )}>
                    {STATUS_MAP[currentStatus]?.title || currentStatus}
                  </Badge>
                </div>
                <h3 className="text-lg font-bold text-[#1C1C1C]">{app.candidate?.fullName || 'Ứng viên'}</h3>
                <p className="text-xs text-[#1C1C1C]/40 font-medium">{app.candidate?.email || ''}</p>
              </div>

              <div className="p-8 pt-0 space-y-6">
                <div className="h-px bg-[#F7F9FB] w-full" />

                {app.candidate?.cvUrl && (
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Hồ sơ của bạn</h4>
                    <a href={app.candidate.cvUrl} target="_blank" rel="noopener noreferrer"
                      className="p-4 rounded-2xl bg-[#F7F9FB] border border-[#1C1C1C]/5 flex items-center justify-between group hover:bg-[#E3F5FF] transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-[#1C1C1C]/40" />
                        <span className="text-xs font-bold text-[#1C1C1C]">Xem CV</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#1C1C1C]/20" />
                    </a>
                  </div>
                )}

                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Cần hỗ trợ?</h4>
                  <div className="p-4 rounded-2xl bg-[#1C1C1C] text-white flex items-center gap-4 shadow-lg shadow-[#1C1C1C]/10">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">Phản hồi trung bình</p>
                      <p className="text-xs font-bold">Dưới 48 giờ làm việc</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
