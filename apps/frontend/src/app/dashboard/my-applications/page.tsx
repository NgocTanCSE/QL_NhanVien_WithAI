'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useQueries, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Briefcase,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  ChevronRight,
  Loader2,
  Inbox,
  FileText,
  XCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn, formatCurrency } from '@/lib/utils';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';

interface MyApplication {
  id: string;
  appliedAt: string;
  status: string;
  job: {
    id: string;
    title: string;
    department: string;
    status: string;
  };
}

export default function MyApplicationsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: applications, isLoading } = useQuery<MyApplication[]>({
    queryKey: ['my-applications'],
    queryFn: async () => {
      const res = await api.get('/applications/my');
      return res.data;
    } });

  // Offer của từng đơn — useQueries gọi đúng rules-of-hooks (không nằm trong .map)
  const offerResults = useQueries({
    queries: (applications ?? []).map((app) => ({
      queryKey: ['my-offer', app.id],
      queryFn: async () => {
        const res = await api.get(`/offers/${app.id}`);
        return res.data;
      },
      enabled: app.status === 'OFFER' || app.status === 'HIRED' || app.status === 'ACCEPTED',
      retry: false })) });
  const offerById: Record<string, { data?: any; isLoading: boolean }> = {};
  (applications ?? []).forEach((app, i) => {
    offerById[app.id] = { data: offerResults[i]?.data, isLoading: !!offerResults[i]?.isLoading };
  });

  const offerStatusMutation = useMutation({
    mutationFn: ({ applicationId, status }: { applicationId: string; status: 'ACCEPTED' | 'REJECTED' }) =>
      api.put(`/offers/${applicationId}/status`, { status }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['my-applications'] });
      queryClient.invalidateQueries({ queryKey: ['my-offer', vars.applicationId] });
      if (vars.status === 'ACCEPTED') {
        // Backend KHÔNG trả plaintext password cho ứng viên (chỉ HR/ADMIN thấy
        // temporaryPassword). Đường vào tài khoản: đặt lại mật khẩu qua email.
        toast.success('Đã chấp nhận Offer — Chúc mừng bạn!', {
          description: 'Nhà tuyển dụng sẽ liên hệ để hoàn tất thủ tục nhận việc.',
          duration: 8000,
          action: {
            label: 'Đặt lại mật khẩu',
            onClick: async () => {
              try {
                const email = user?.email || JSON.parse(localStorage.getItem('ats_user') || '{}')?.email;
                if (!email) { toast.error('Không tìm thấy email tài khoản'); return; }
                await api.post('/auth/forgot-password', { email });
                toast.info('Đã gửi email đặt lại mật khẩu', {
                  description: 'Kiểm tra hộp thư và nhấn link để đặt mật khẩu đăng nhập.',
                  duration: 8000 });
              } catch {
                toast.error('Không gửi được email đặt lại mật khẩu');
              }
            } } });
      } else {
        toast.success('Đã từ chối Offer');
      }
    },
    onError: (err: any) =>
      toast.error('Không thể cập nhật Offer', {
        description: err?.response?.data?.message || 'Vui lòng thử lại sau.' }) });

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'NEW':
        return { label: 'Đã nộp hồ sơ', color: 'bg-blue-50 text-blue-600 border-blue-100', icon: Clock };
      case 'INTERVIEWING':
      case 'INTERVIEW':
        return { label: 'Đang phỏng vấn', color: 'bg-indigo-50 text-indigo-600 border-indigo-100', icon: Calendar };
      case 'OFFER':
        return { label: 'Đã gửi Offer', color: 'bg-purple-50 text-purple-600 border-purple-100', icon: Inbox };
      case 'HIRED':
      case 'ACCEPTED':
        return { label: 'Được nhận việc', color: 'bg-green-50 text-green-600 border-green-100', icon: CheckCircle2 };
      case 'REJECTED':
        return { label: 'Từ chối', color: 'bg-red-50 text-red-600 border-red-100', icon: Clock };
      default:
        return { label: status, color: 'bg-gray-50 text-gray-600 border-gray-100', icon: Clock };
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#1C1C1C]">Việc làm của tôi</h1>
        <p className="text-sm text-[#949494]">Theo dõi tiến độ các vị trí bạn đã ứng tuyển tại ATS Premium.</p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#1C1C1C]/10" />
          <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Đang tải hồ sơ...</p>
        </div>
      ) : applications && applications.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {applications.map((app) => {
            const config = getStatusConfig(app.status);
            return <ApplicationCard
              key={app.id}
              app={app}
              config={config}
              offerQuery={offerById[app.id]}
              onOfferAction={(status) => offerStatusMutation.mutate({ applicationId: app.id, status })}
              isUpdating={offerStatusMutation.isPending}
            />;
          })}
        </div>
      ) : (
        <div className="py-32 flex flex-col items-center justify-center text-center bg-white rounded-[40px] border border-dashed border-[#1C1C1C]/10 shadow-sm animate-in fade-in duration-1000">
           <div className="w-20 h-20 rounded-full bg-[#F7F9FB] flex items-center justify-center mb-6">
             <Briefcase className="w-10 h-10 text-[#1C1C1C]/10" />
           </div>
           <h3 className="text-xl font-bold text-[#1C1C1C] mb-2">Chưa có hồ sơ ứng tuyển</h3>
           <p className="text-[#949494] max-w-sm mb-8 text-sm">Bắt đầu khám phá hàng chục vị trí hấp dẫn và gửi hồ sơ của bạn ngay hôm nay!</p>
           <Link href="/jobs">
             <button className="bg-[#1C1C1C] text-white px-8 py-3 rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-[#1C1C1C]/20 transition-all active:scale-95">
               Khám phá việc làm
             </button>
           </Link>
        </div>
      )}
    </div>
  );
}

/** Card ứng tuyển — kèm section Offer cho ứng viên (Q-PRF-37) */
function ApplicationCard({
  app,
  config,
  offerQuery,
  onOfferAction,
  isUpdating }: {
  app: MyApplication;
  config: { label: string; color: string; icon: any };
  offerQuery: { data?: any; isLoading: boolean };
  onOfferAction: (status: 'ACCEPTED' | 'REJECTED') => void;
  isUpdating: boolean;
}) {
  const offer = offerQuery.data;
  const showOfferSection = app.status === 'OFFER' || app.status === 'HIRED' || app.status === 'ACCEPTED';

  return (
    <div className="bg-white rounded-[24px] p-6 border border-[#1C1C1C]/5 shadow-sm hover:shadow-xl hover:shadow-[#1C1C1C]/5 transition-all group">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-5">
          <div className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-white/50",
            app.status === 'ACCEPTED' || app.status === 'HIRED' ? "bg-green-100 text-green-600" : "bg-[#E3F5FF] text-[#1C1C1C]"
          )}>
            {app.status === 'ACCEPTED' || app.status === 'HIRED' ? <CheckCircle2 className="w-6 h-6" /> : <Briefcase className="w-6 h-6" />}
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#1C1C1C] group-hover:text-primary transition-colors">{app.job.title}</h3>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" /> TP.Hồ Chí Minh
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5" /> {new Date(app.appliedAt).toLocaleDateString('vi-VN')}
              </div>
              <Badge variant="outline" className="text-[9px] font-black uppercase border-[#1C1C1C]/5 bg-[#1C1C1C]/2">
                {app.job.department}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-4 md:pt-0">
          <div className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-xs",
            config.color
          )}>
            <config.icon className="w-4 h-4" />
            {config.label}
          </div>
          <Link href={`/jobs/${app.job.id}`}>
            <button className="p-2.5 rounded-xl hover:bg-[#1C1C1C]/5 text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-all">
              <ChevronRight className="w-5 h-5" />
            </button>
          </Link>
        </div>
      </div>

      {/* SECTION OFFER — ứng viên xem lương + chấp nhận/từ chối (Q-PRF-37) */}
      {showOfferSection && (
        <div className="mt-5 pt-5 border-t border-[#1C1C1C]/5">
          {offerQuery.isLoading ? (
            <div className="flex items-center gap-2 text-xs text-[#1C1C1C]/40 font-bold">
              <Loader2 className="w-4 h-4 animate-spin" /> Đang tải thư mời...
            </div>
          ) : offer ? (
            <div className="rounded-2xl bg-[#F7F9FB] border border-[#1C1C1C]/5 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#1C1C1C]/40" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Thư mời tuyển dụng</span>
                  </div>
                  <p className="text-2xl font-black text-[#1C1C1C]">{formatCurrency(Number(offer.salaryOffered))}</p>
                  {offer.benefits && (
                    <p className="text-xs text-[#1C1C1C]/60 leading-relaxed">{offer.benefits}</p>
                  )}
                </div>

                {offer.status === 'PENDING' ? (
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => onOfferAction('ACCEPTED')}
                      disabled={isUpdating}
                      className="flex items-center gap-2 bg-[#BAEDBD] text-[#1C1C1C] hover:opacity-90 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Chấp nhận
                    </button>
                    <button
                      onClick={() => onOfferAction('REJECTED')}
                      disabled={isUpdating}
                      className="flex items-center gap-2 bg-white border border-[#1C1C1C]/10 text-red-500 hover:border-red-200 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" /> Từ chối
                    </button>
                  </div>
                ) : (
                  <Badge className={cn(
                    "shrink-0 px-4 py-2 border-none text-xs font-bold",
                    offer.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                  )}>
                    {offer.status === 'ACCEPTED' ? 'Đã chấp nhận Offer' : 'Đã từ chối Offer'}
                  </Badge>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#1C1C1C]/40 italic font-medium">Chưa có thư mời chi tiết cho đơn này.</p>
          )}
        </div>
      )}
    </div>
  );
}
