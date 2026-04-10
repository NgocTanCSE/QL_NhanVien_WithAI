'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { CandidateDetailContent } from '@/components/pipeline/candidate-detail-content';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

export default function CandidateDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const { data: application, isLoading, error } = useQuery<any>({
    queryKey: ['application', id],
    queryFn: async () => {
      const res = await api.get(`/applications/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
        <p className="text-xs font-black uppercase tracking-widest opacity-40">Đang tải hồ sơ ứng viên...</p>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 text-center">
        <div className="w-20 h-20 rounded-3xl bg-red-50 flex items-center justify-center text-red-500">
          <AlertCircle className="w-10 h-10" />
        </div>
        <div>
          <h2 className="text-xl font-black font-outfit">Lỗi tải dữ liệu</h2>
          <p className="text-sm opacity-50 font-bold mt-2">Không tìm thấy ứng viên hoặc có lỗi xảy ra.</p>
        </div>
        <Button 
          onClick={() => router.push('/dashboard/pipeline')}
          className="rounded-xl h-12 px-8 font-black uppercase tracking-widest text-xs"
        >
          Quay lại Pipeline
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-[1800px] py-6 px-4 md:px-6 space-y-6 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <Button 
          variant="ghost" 
          onClick={() => router.back()}
          className="group hover:bg-indigo-50 dark:hover:bg-white/5 rounded-2xl h-12 px-6 gap-3"
        >
          <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
          <span className="text-xs font-black uppercase tracking-widest">Quay lại danh sách</span>
        </Button>
        <div className="flex items-center gap-6">
           <div className="text-[10px] font-black uppercase tracking-widest opacity-20 italic">
            Application ID: {id}
           </div>
           <Button
             onClick={() => window.open(application.candidate?.cvUrl, '_blank')}
             className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl h-10 px-6 text-[10px] font-black uppercase tracking-widest gap-2 shadow-lg shadow-indigo-500/20"
           >
             <ExternalLink className="w-4 h-4" /> Mở CV Tab mới
           </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-180px)] min-h-[700px]">
        {/* CỘT TRÁI: THÔNG TIN CHI TIẾT */}
        <div className="lg:col-span-6 xl:col-span-5 bg-white dark:bg-[#1C1C1C] rounded-[48px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-2xl overflow-hidden flex flex-col">
          <CandidateDetailContent 
            id={application.id}
            name={application.candidate?.fullName || 'Không rõ tên'}
            email={application.candidate?.email || 'N/A'}
            score={application.aiMatchingScore || 0}
            cvUrl={application.candidate?.cvUrl}
            initialNotes={application.notes}
            initialStatus={application.status}
            initialEvaluationScore={application.evaluationScore}
            aiAnalysis={application.aiAnalysis}
          />
        </div>

        {/* CỘT PHẢI: XEM CV TRỰC TIẾP */}
        <div className="lg:col-span-6 xl:col-span-7 bg-white dark:bg-[#1C1C1C] rounded-[48px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-2xl overflow-hidden flex flex-col relative group">
           <div className="absolute top-6 left-6 z-20 px-4 py-2 bg-white/80 dark:bg-[#1C1C1C]/80 backdrop-blur-md rounded-xl border border-[#1C1C1C]/5 font-black text-[10px] uppercase tracking-widest shadow-sm">
              Xem thử hồ sơ (CV Preview)
           </div>
           <div className="flex-1 bg-[#F7F9FB] dark:bg-black/20 p-4 pt-16">
              {application.candidate?.cvUrl ? (
                <iframe
                  src={`https://docs.google.com/viewer?url=${encodeURIComponent(application.candidate.cvUrl)}&embedded=true`}
                  className="w-full h-full rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-2xl bg-white dark:bg-[#282828]"
                  title="CV Preview"
                />
              ) : (
                <div className="w-full h-full rounded-[32px] border-2 border-dashed border-[#1C1C1C]/10 dark:border-white/10 flex flex-col items-center justify-center text-center p-10">
                   <AlertCircle className="w-12 h-12 text-[#1C1C1C]/10 mb-4" />
                   <p className="text-xs font-black uppercase tracking-widest opacity-30">Ứng viên này không đính kèm CV</p>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
}
