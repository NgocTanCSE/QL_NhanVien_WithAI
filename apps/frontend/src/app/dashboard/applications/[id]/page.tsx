'use client';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Mail,
  Phone,
  Calendar,
  FileText,
  Send,
  User,
  Star,
  Zap,
  ShieldCheck,
  MessageSquare,
  Clock,
  ExternalLink,
  ChevronRight,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';

interface CommentItem {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; fullName: string; email: string; role: string };
}

export default function ApplicationDetailPage() {
  const { id } = useParams() as { id: string };
  const { user } = useAuth();
  const [comment, setComment] = useState('');
  const queryClient = useQueryClient();

  const { data: comments = [], refetch: refetchComments } = useQuery<CommentItem[]>({
    queryKey: ['comments', id],
    queryFn: async () => {
      const res = await api.get(`/comments/application/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  const { data: application, isLoading } = useQuery<any>({
    queryKey: ['application', id],
    queryFn: async () => {
      const res = await api.get(`/applications/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await api.post('/comments', { applicationId: id, content: comment });
      setComment('');
      refetchComments();
      toast.success('Đã gửi bình luận');
    } catch {
      toast.error('Lỗi khi gửi bình luận');
    }
  };

  const analyzeMutation = useMutation({
    mutationFn: () => api.post(`/applications/${id}/analyze`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', id] });
      toast.success('Đã hoàn thành phân tích nội dung bằng AI');
    },
    onError: () => {
      toast.error('Lỗi khi phân tích bằng AI');
    }
  });

  const offerStatusMutation = useMutation({
    mutationFn: (status: string) => api.put(`/applications/${id}/offer-status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['application', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-jobs'] });
      toast.success('Đã cập nhật trạng thái Offer');
    },
    onError: () => toast.error('Lỗi khi cập nhật Offer')
  });

  if (isLoading) return <div className="h-[60vh] flex items-center justify-center opacity-40 animate-pulse font-bold uppercase tracking-widest text-xs">Đang tải hồ sơ...</div>;
  if (!application) return <div className="p-20 text-center opacity-40 font-bold uppercase tracking-widest text-xs">Hồ sơ không tồn tại</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/pipeline" className="w-10 h-10 rounded-xl bg-white border border-[#1C1C1C]/5 flex items-center justify-center text-[#1C1C1C]/40 hover:text-[#1C1C1C] hover:border-[#1C1C1C]/10 transition-all shadow-sm">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="text-xl font-bold text-[#1C1C1C] tracking-tight">{application.candidate.fullName}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge className="bg-[#E3F5FF] text-[#1C1C1C] border-none text-[8px] font-bold uppercase px-2 py-0.5 rounded-md">{application.status}</Badge>
              <span className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">• {application.job.title}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-10 rounded-xl border-[#1C1C1C]/5 text-[10px] font-bold uppercase tracking-widest gap-2">
            <ShieldCheck className="w-3.5 h-3.5" /> Chuyển trạng thái
          </Button>
          {application.offer && application.offer.status === 'PENDING' && (
             <Button 
                onClick={() => offerStatusMutation.mutate('ACCEPTED')}
                disabled={offerStatusMutation.isPending}
                className="bg-[#BAEDBD] text-[#1C1C1C] hover:bg-[#BAEDBD]/90 h-10 rounded-xl text-[10px] font-bold uppercase tracking-widest gap-2 shadow-lg shadow-[#BAEDBD]/10"
             >
               <CheckCircle2 className="w-3.5 h-3.5" /> Chấp nhận Offer
             </Button>
          )}
          {!application.offer && (
             <Button className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 h-10 rounded-xl text-[10px] font-bold uppercase tracking-widest gap-2 shadow-lg shadow-[#1C1C1C]/10">
               Gửi Offer <ChevronRight className="w-3.5 h-3.5" />
             </Button>
          )}
          {application.offer && application.offer.status === 'ACCEPTED' && (
             <Badge className="bg-[#BAEDBD] text-[#1C1C1C] h-10 px-4 rounded-xl text-[10px] font-bold uppercase tracking-widest gap-2">
               <CheckCircle2 className="w-3.5 h-3.5" /> Đã nhận việc (Hired)
             </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column (Candidate Info & AI Analysis) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Candidate Overview */}
          <Card className="rounded-[32px] border-none shadow-xl shadow-[#1C1C1C]/5 bg-white overflow-hidden">
            <CardContent className="p-8">
              <div className="flex flex-wrap items-center gap-10">
                <div className="w-24 h-24 rounded-[32px] bg-[#E3F5FF] flex items-center justify-center font-bold text-4xl text-[#1C1C1C]/60 italic shadow-inner">
                  {application.candidate.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-[200px] space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#F7F9FB] flex items-center justify-center"><Mail className="w-4 h-4 text-[#1C1C1C]/40" /></div>
                      <span className="text-sm font-bold text-[#1C1C1C]">{application.candidate.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#F7F9FB] flex items-center justify-center"><Phone className="w-4 h-4 text-[#1C1C1C]/40" /></div>
                      <span className="text-sm font-bold text-[#1C1C1C]">{application.candidate.phone}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#F7F9FB] flex items-center justify-center"><Star className="w-4 h-4 text-[#1C1C1C]/40" /></div>
                      <span className="text-sm font-bold text-[#1C1C1C]">Kỹ năng: {Array.isArray(application.candidate.skills) ? application.candidate.skills.join(', ') : 'Chưa cập nhật'}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#F7F9FB] flex items-center justify-center"><FileText className="w-4 h-4 text-[#1C1C1C]/40" /></div>
                      {application.candidate.cvUrl ? (
                        <a href={`/candidates/${application.candidate.id}/view-cv`} target="_blank" className="text-sm font-bold text-[#1C1C1C] underline underline-offset-4 hover:text-blue-600 transition-colors">Xem CV</a>
                      ) : (
                        <span className="text-sm font-bold text-[#1C1C1C]/40">Chưa có CV</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Matching Insight */}
          <Card className="rounded-[32px] border-none shadow-xl shadow-[#1C1C1C]/5 bg-[#1C1C1C] text-white overflow-hidden relative">
            <Zap className="absolute right-[-20px] top-[-20px] w-48 h-48 opacity-[0.03] rotate-12" />
            <CardHeader className="p-8 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                    <Zap className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-bold">AI Matching Analysis</CardTitle>
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 mt-1">Phân tích bởi Gemini AI</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  {(!application.aiAnalysis || !application.aiMatchingScore) && (
                    <Button 
                      onClick={() => analyzeMutation.mutate()}
                      disabled={analyzeMutation.isPending}
                      className="bg-yellow-400 text-black hover:bg-yellow-500 h-9 rounded-xl text-[9px] font-bold uppercase tracking-widest gap-2"
                    >
                      {analyzeMutation.isPending ? <Zap className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                      Chạy phân tích AI
                    </Button>
                  )}
                  <div className="text-4xl font-bold">{application.aiMatchingScore || '??'}%</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              {!application.aiAnalysis ? (
                <div className="py-12 text-center text-white/20 font-bold uppercase tracking-[0.2em] text-[10px]">
                  Chưa có kết quả phân tích. Hãy nhấn nút để bắt đầu.
                </div>
              ) : (
                <>
                  <p className="text-xs font-medium leading-relaxed opacity-80 mb-6 italic">
                    "{application.aiAnalysis.summary}"
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-40">Ưu điểm nổi bật</h4>
                      <ul className="space-y-2">
                        {application.aiAnalysis.strengths?.slice(0, 4).map((item: string, i: number) => (
                          <li key={i} className="flex items-center gap-3 text-xs font-medium">
                            <CheckCircle2 className="w-4 h-4 text-[#BAEDBD]" /> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-40">Điểm cần cải thiện</h4>
                      <ul className="space-y-2">
                        {application.aiAnalysis.weaknesses?.slice(0, 2).map((item: string, i: number) => (
                          <li key={i} className="flex items-center gap-3 text-xs font-medium opacity-80">
                            <div className="w-4 h-4 rounded-full border border-white/20 flex items-center justify-center text-[8px]">!</div> {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="mt-8 pt-6 border-t border-white/5 space-y-4">
                     <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-40">Câu hỏi gợi ý phỏng vấn</h4>
                     <div className="flex flex-wrap gap-2">
                        {application.aiAnalysis.interviewQuestions?.slice(0, 3).map((q: string, i: number) => (
                          <Badge key={i} className="bg-white/5 text-white/60 border-none font-medium text-[10px] py-1 px-3">
                            "{q}"
                          </Badge>
                        ))}
                     </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (Collaboration & Discussions) */}
        <div className="space-y-8">
          <Card className="rounded-[32px] border-none shadow-xl shadow-[#1C1C1C]/5 bg-white overflow-hidden flex flex-col h-full max-h-[800px]">
            <CardHeader className="p-8 pb-4 flex flex-row items-center justify-between border-b border-[#1C1C1C]/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#F7F9FB] rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-[#1C1C1C]/40" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold text-[#1C1C1C]">Thảo luận Nội bộ</CardTitle>
                  <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mt-0.5">HR & Phòng ban chuyên môn</p>
                </div>
              </div>
              <Badge className="bg-[#1C1C1C]/5 text-[#1C1C1C]/40 border-none font-bold text-[10px] px-2.5 py-1">{comments.length}</Badge>
            </CardHeader>

            <CardContent className="p-0 flex-1 flex flex-col overflow-hidden">
              {/* Comments List */}
              <div className="flex-1 p-8 overflow-y-auto space-y-6 custom-scrollbar">
                {comments.map((msg) => (
                  <div key={msg.id} className="space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#1C1C1C] uppercase tracking-widest">{msg.user.fullName || msg.user.email}</span>
                      <span className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">{new Date(msg.createdAt).toLocaleString('vi-VN')}</span>
                    </div>
                    <div className={cn(
                      "p-4 rounded-2xl text-xs font-medium leading-relaxed",
                      msg.user.id === user?.id ? "bg-[#E3F5FF] text-[#1C1C1C]" : "bg-[#F7F9FB] text-[#1C1C1C]/60"
                    )}>
                      {msg.content}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Comment Input */}
              <div className="p-6 border-t border-[#1C1C1C]/5 bg-[#F7F9FB]/50">
                <form onSubmit={handleAddComment} className="relative">
                  <Textarea
                    placeholder="Viết phản hồi hoặc ghi chú..."
                    className="min-h-[100px] w-full rounded-2xl bg-white border-[#1C1C1C]/5 p-4 text-xs font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10 shadow-sm resize-none pr-12"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="absolute bottom-3 right-3 w-8 h-8 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-lg shadow-lg shadow-[#1C1C1C]/10"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>
                <p className="text-[8px] font-bold text-[#1C1C1C]/20 uppercase tracking-[0.2em] mt-3 text-center">
                  Thông tin thảo luận được bảo mật nội bộ
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
