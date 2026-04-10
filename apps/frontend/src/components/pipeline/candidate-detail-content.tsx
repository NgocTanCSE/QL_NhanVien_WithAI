'use client';

import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Mail, 
  Calendar, 
  Star, 
  FileText, 
  Sparkles, 
  Clock, 
  MapPin, 
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Inbox,
  Activity,
  CircleDollarSign,
  HelpCircle,
  Zap,
  Save,
  ExternalLink,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';

interface CandidateDetailContentProps {
  id: string;
  name: string;
  email: string;
  score: number;
  cvUrl?: string;
  initialNotes?: string;
  initialStatus?: string;
  initialEvaluationScore?: number;
  aiAnalysis?: any;
}

export function CandidateDetailContent({ 
  id, 
  name, 
  email, 
  score, 
  cvUrl, 
  initialNotes = '', 
  initialStatus = 'NEW',
  initialEvaluationScore = 0,
  aiAnalysis
}: CandidateDetailContentProps) {
  const queryClient = useQueryClient();
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewFormat, setInterviewFormat] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [notes, setNotes] = useState(initialNotes);
  const [status, setStatus] = useState(initialStatus);
  const [evalScore, setEvalScore] = useState(initialEvaluationScore);
  const [localAiData, setLocalAiData] = useState<any>(aiAnalysis);

  useEffect(() => {
    if (aiAnalysis) setLocalAiData(aiAnalysis);
  }, [aiAnalysis]);

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      return api.put(`/applications/${id}`, { status: newStatus });
    },
    onSuccess: (res) => {
      setStatus(res.data.status);
      toast.success(`Đã chuyển trạng thái sang: ${res.data.status}`);
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    }
  });

  const scheduleInterviewMutation = useMutation({
    mutationFn: async () => {
      if (!interviewDate) throw new Error('Vui lòng chọn ngày phỏng vấn');
      return api.post('/interviews', {
        applicationId: id,
        title: `Phỏng vấn chuyên sâu - ${name}`,
        scheduledAt: interviewDate,
        format: interviewFormat,
        meetingLink: interviewFormat === 'ONLINE' ? 'https://meet.google.com/abc-xyz-123' : undefined
      });
    },
    onSuccess: () => {
      toast.success('Đã gửi email mời phỏng vấn thành công!');
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (error: any) => {
      toast.error(error.message || 'Lỗi khi đặt lịch phỏng vấn');
    }
  });

  const aiSummaryMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/applications/${id}/analyze`);
      return res.data;
    },
    onSuccess: (data) => {
      setLocalAiData(data.aiAnalysis);
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Phân tích AI hoàn tất');
    },
    onError: () => toast.error('Có lỗi khi phân tích bằng AI')
  });

  const updateNoteMutation = useMutation({
    mutationFn: async () => {
      return api.put(`/applications/${id}`, { notes, evaluationScore: evalScore });
    },
    onSuccess: () => {
      toast.success('Đã cập nhật đánh giá hồ sơ');
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    }
  });

  const EmptyState = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center p-6 text-center opacity-20 py-10">
      <Inbox className="w-8 h-8 mb-2" />
      <p className="text-[10px] font-bold uppercase tracking-widest">{message}</p>
    </div>
  );

  return (
    <div className="flex flex-col h-full w-full overflow-hidden text-left bg-white dark:bg-[#121212]">
      {/* Header section */}
      <div className="p-8 md:p-10 border-b border-[#1C1C1C]/5 dark:border-white/5 shrink-0 bg-white dark:bg-[#121212] z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-[24px] bg-[#E5ECF6] dark:bg-white/5 flex items-center justify-center font-black text-2xl text-[#1C1C1C]/40 dark:text-white/20 italic font-outfit shadow-inner">
              {name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-2xl font-black font-outfit text-[#1C1C1C] dark:text-white leading-tight tracking-tight">Hồ sơ: {name}</h2>
              <div className="flex items-center gap-4 mt-1.5">
                <p className="text-[10px] font-black text-[#1C1C1C]/40 dark:text-white/40 uppercase tracking-[0.2em] italic">{email}</p>
                <Badge className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-none rounded-lg text-[9px] font-black uppercase px-2 py-0.5 tracking-widest leading-none">AI Score: {score}%</Badge>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {cvUrl && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => window.open(cvUrl, '_blank')}
                className="h-11 rounded-2xl border-[#1C1C1C]/10 dark:border-white/10 text-[10px] font-black uppercase tracking-widest gap-2 px-6 hover:bg-[#F7F9FB] dark:hover:bg-white/5 transition-all"
              >
                <FileText className="w-4 h-4" /> Xem CV
              </Button>
            )}
            <select 
              value={status}
              onChange={(e) => updateStatusMutation.mutate(e.target.value)}
              className="h-11 px-5 rounded-2xl border border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#121212] text-[10px] font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer"
            >
              <option value="NEW">Mới</option>
              <option value="SCREENING">Sàng lọc</option>
              <option value="INTERVIEW">Phỏng vấn</option>
              <option value="OFFER">Offer</option>
              <option value="HIRED">Đã tuyển</option>
              <option value="REJECTED">Từ chối</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content with Tabs */}
      <Tabs defaultValue="ai" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-8 md:px-10 py-5 bg-white dark:bg-[#121212] border-b border-[#1C1C1C]/5 dark:border-white/5 sticky top-0 z-20">
          <TabsList className="flex w-full h-12 bg-[#F7F9FB] dark:bg-white/5 p-1 rounded-2xl gap-1">
            <TabsTrigger value="ai" className="flex-1 h-full rounded-xl text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate px-2">Đánh giá chung</TabsTrigger>
            <TabsTrigger value="summary" className="flex-1 h-full rounded-xl text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate px-2">Tóm tắt AI</TabsTrigger>
            <TabsTrigger value="interview" className="flex-1 h-full rounded-xl text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate px-2">Lịch hẹn PW</TabsTrigger>
            <TabsTrigger value="notes" className="flex-1 h-full rounded-xl text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate px-2">Ghi nhận nội bộ</TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* AI Assessment Tab */}
          <TabsContent value="ai" className="p-8 md:p-10 space-y-12 m-0 outline-none animate-in fade-in duration-500">
            {/* AI Highlight Banner */}
            <div className="p-10 bg-gradient-to-br from-indigo-500/10 to-blue-500/10 dark:from-indigo-500/20 dark:to-blue-500/20 rounded-[40px] border border-indigo-500/10 relative overflow-hidden group">
              <div className="flex items-start gap-8 relative z-10">
                <div className="w-20 h-20 rounded-[28px] bg-indigo-500 flex items-center justify-center shrink-0 shadow-2xl shadow-indigo-500/30 rotate-3 transition-transform group-hover:rotate-6">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-3xl text-indigo-900 dark:text-indigo-100 leading-tight font-outfit tracking-tight">AI Matching: {score}%</h3>
                  <p className="text-base text-indigo-800/70 dark:text-indigo-100/60 mt-4 leading-relaxed font-bold italic max-w-2xl">
                    "Dựa trên phân tích chuyên sâu, ứng viên thể hiện năng lực vượt trội trong các dự án thực tế. Hồ sơ có độ tương thích cao với yêu cầu kỹ thuật của vị trí hiện tại."
                  </p>
                </div>
              </div>
              <Activity className="absolute -bottom-10 -right-10 w-48 h-48 text-indigo-500/5 rotate-12 transition-transform group-hover:scale-110" />
            </div>

            {/* Strengths & Weaknesses Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-[#F2FBF6] dark:bg-[#062413] p-8 rounded-[32px] border border-[#10B981]/10 flex flex-col gap-8 relative overflow-hidden group text-left">
                <div className="flex items-center gap-5 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center shadow-sm">
                    <CheckCircle2 className="w-7 h-7 text-[#10B981]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-[#065F46] dark:text-[#10B981] uppercase tracking-[0.2em]">Điểm mạnh vượt trội</h3>
                    <p className="text-[10px] font-bold text-[#065F46]/40 dark:text-[#10B981]/40 uppercase tracking-widest mt-1 italic font-outfit">Top Capabilities</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 relative z-10">
                  {['Kỹ năng chuyên sâu', 'Kinh nghiệm dự án', 'Tư duy logic tốt', 'Ngoại ngữ ổn định'].map(skill => (
                    <span key={skill} className="px-5 py-2.5 bg-white dark:bg-white/10 rounded-xl text-[10px] font-black text-[#10B981] uppercase tracking-widest border border-[#10B981]/10 shadow-sm transition-transform hover:scale-105 select-none"># {skill}</span>
                  ))}
                </div>
                <CheckCircle2 className="absolute -bottom-10 -right-10 w-48 h-48 text-[#10B981]/5 rotate-12 transition-transform group-hover:scale-125" />
              </div>

              <div className="bg-[#FEF2F2] dark:bg-[#2D0F10] p-8 rounded-[32px] border border-[#EF4444]/10 flex flex-col gap-8 relative overflow-hidden group text-left">
                <div className="flex items-center gap-5 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center shadow-sm">
                    <XCircle className="w-7 h-7 text-[#EF4444]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-[#991B1B] dark:text-[#F87171] uppercase tracking-[0.2em]">Điểm cần lưu ý</h3>
                    <p className="text-[10px] font-bold text-[#991B1B]/40 dark:text-[#F87171]/40 uppercase tracking-widest mt-1 italic font-outfit">Potential Gaps</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 relative z-10">
                  {['Kiến thức hạ tầng', 'Quản lý dự án', 'Giao tiếp nhóm'].map(skill => (
                    <span key={skill} className="px-5 py-2.5 bg-white dark:bg-white/10 rounded-xl text-[10px] font-black text-[#EF4444] uppercase tracking-widest border border-[#EF4444]/10 shadow-sm transition-transform hover:scale-105 select-none"># {skill}</span>
                  ))}
                </div>
                <XCircle className="absolute -bottom-10 -right-10 w-48 h-48 text-[#EF4444]/5 rotate-12 transition-transform group-hover:scale-125" />
              </div>
            </div>

            {/* AI Metric Grid */}
            <div className="p-10 bg-[#F7F9FB] dark:bg-white/2 rounded-[48px] border border-[#1C1C1C]/5 dark:border-white/5 space-y-10 text-left">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center shadow-sm">
                  <Activity className="w-6 h-6 text-[#1C1C1C] dark:text-white/60" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#1C1C1C] dark:text-white uppercase tracking-[0.2em]">Chỉ số phân tích tiềm năng</h3>
                  <p className="text-[10px] font-bold text-[#1C1C1C]/30 dark:text-white/30 uppercase tracking-widest mt-1 italic font-outfit">AI Talent Insight Matrix</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { label: "Technical", score: (localAiData?.overallRating || 4) * 20 + 5, sub: "Deep Expertise" },
                  { label: "Soft Skills", score: 75, sub: "Communication" },
                  { label: "Growth", score: 85, sub: "Adaptability" },
                  { label: "Stability", score: 92, sub: "Retention" }
                ].map((m, i) => (
                  <div key={i} className="bg-white dark:bg-[#1A1A1A] p-8 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 flex flex-col items-center justify-center text-center gap-4 hover:shadow-2xl transition-all group cursor-default">
                    <span className="text-[10px] font-black text-[#1C1C1C]/40 dark:text-white/40 uppercase tracking-[0.3em] font-outfit">{m.label}</span>
                    <div className="flex flex-col items-center">
                      <span className="text-4xl font-black text-[#1C1C1C] dark:text-white font-outfit leading-none mb-3">{m.score}%</span>
                      <div className="w-16 h-1.5 bg-[#1C1C1C]/5 dark:bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 transition-all duration-1000 ease-out" style={{ width: `${m.score}%` }} />
                      </div>
                    </div>
                    <span className="text-[8px] font-bold text-[#1C1C1C]/20 dark:text-white/20 uppercase tracking-widest italic">{m.sub}</span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* AI Summary Tab */}
          <TabsContent value="summary" className="p-8 md:p-10 space-y-10 m-0 outline-none animate-in fade-in duration-500">
            {!localAiData ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-24 h-24 rounded-[36px] bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center mb-10 shadow-2xl shadow-indigo-500/40 rotate-6 animate-pulse">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h4 className="text-2xl font-black text-[#1C1C1C] dark:text-white mb-4 font-outfit tracking-tight">Kích hoạt AI Analysis</h4>
                <p className="text-sm text-[#1C1C1C]/40 dark:text-white/40 max-w-sm mx-auto leading-relaxed mb-10 font-bold uppercase tracking-wider">Hệ thống sẽ bóc tách nội dung CV để đưa ra tóm tắt chuyên sâu.</p>
                <Button 
                  onClick={() => aiSummaryMutation.mutate()} 
                  disabled={aiSummaryMutation.isPending}
                  className="h-14 px-12 bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-2xl text-[11px] font-black uppercase tracking-[0.3em] shadow-2xl hover:scale-105 active:scale-95 transition-all"
                >
                  {aiSummaryMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : <Zap className="w-5 h-5 mr-3 fill-current" />}
                  Phân tích ngay
                </Button>
              </div>
            ) : (
              <div className="space-y-8 animate-in slide-in-from-bottom-5 duration-700 text-left">
                <div className="p-10 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-[40px] border border-indigo-500/10 flex items-start gap-8 relative overflow-hidden group">
                  <div className="w-16 h-16 rounded-[24px] bg-indigo-500 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                    <Sparkles className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em] mb-3">Tóm tắt chuyên sâu (AI Vision)</h4>
                    <p className="text-lg text-[#1C1C1C]/80 dark:text-white leading-relaxed font-bold italic font-outfit">
                      {localAiData.summary}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="p-8 bg-white dark:bg-white/5 rounded-[40px] border border-[#1C1C1C]/5 space-y-8">
                    <h4 className="text-[10px] font-black text-[#1C1C1C]/30 dark:text-white/30 uppercase tracking-[0.4em] flex items-center gap-3">
                      <div className="w-1.5 h-6 bg-indigo-500 rounded-full" /> Kinh nghiệm thực chiến
                    </h4>
                    <div className="space-y-4">
                      {localAiData.experience?.map((exp: string, idx: number) => (
                        <div key={idx} className="flex gap-4 p-5 bg-[#F7F9FB] dark:bg-white/5 rounded-2xl border border-[#1C1C1C]/5 group hover:bg-white transition-all shadow-sm">
                          <div className="w-7 h-7 rounded-full bg-indigo-500/10 text-indigo-500 flex items-center justify-center text-[10px] font-black shrink-0">{idx + 1}</div>
                          <p className="text-xs font-bold text-[#1C1C1C]/80 dark:text-white/80 leading-relaxed font-outfit mt-0.5">{exp}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-8 bg-white dark:bg-white/5 rounded-[40px] border border-[#1C1C1C]/5 space-y-8">
                    <h4 className="text-[10px] font-black text-[#1C1C1C]/30 dark:text-white/30 uppercase tracking-[0.4em] flex items-center gap-3">
                      <div className="w-1.5 h-6 bg-indigo-500 rounded-full" /> Câu hỏi phỏng vấn gợi ý
                    </h4>
                    <div className="space-y-4">
                      {localAiData.interviewQuestions?.slice(0, 3).map((q: string, idx: number) => (
                        <div key={idx} className="p-6 bg-indigo-50/50 dark:bg-indigo-500/5 rounded-2xl italic text-[11px] font-bold text-indigo-700/80 dark:text-indigo-400 leading-relaxed border border-indigo-500/10 hover:bg-indigo-500 hover:text-white transition-all duration-300">
                          "{q}"
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Interview Tab */}
          <TabsContent value="interview" className="p-8 md:p-10 m-0 outline-none animate-in fade-in zoom-in-95 duration-500">
            <div className="bg-white dark:bg-white/5 rounded-[56px] border border-[#1C1C1C]/5 dark:border-white/5 p-16 flex flex-col items-center justify-center text-center gap-10">
              <div className="w-28 h-28 rounded-[48px] bg-indigo-50/50 dark:bg-indigo-500/10 flex items-center justify-center relative shadow-inner">
                <Calendar className="w-12 h-12 text-indigo-500" />
                <div className="absolute -top-2 -right-2 w-9 h-9 rounded-2xl bg-indigo-500 flex items-center justify-center text-[11px] font-black text-white shadow-lg animate-bounce">+1</div>
              </div>
              <div className="max-w-md">
                <h3 className="text-3xl font-black text-[#1C1C1C] dark:text-white font-outfit mb-4">Lên lịch hẹn phỏng vấn</h3>
                <p className="text-base font-medium text-[#1C1C1C]/60 dark:text-white/60 leading-relaxed">Hệ thống sẽ tự động gửi Email mời phỏng vấn và tạo cuộc họp Google Meet cho ứng viên.</p>
              </div>
              <Button className="h-16 px-16 bg-indigo-500 hover:bg-indigo-600 text-white rounded-[32px] text-[12px] font-black uppercase tracking-[0.3em] gap-5 shadow-xl shadow-indigo-500/30 transition-all hover:scale-105">
                Thiết lập ngay <ArrowRight className="w-5 h-5" />
              </Button>
            </div>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="p-8 md:p-10 m-0 outline-none animate-in slide-in-from-bottom-5 duration-500 text-left">
            <div className="p-10 bg-white dark:bg-white/5 rounded-[48px] border border-[#1C1C1C]/5 dark:border-white/5 space-y-12">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-white dark:bg-white/10 flex items-center justify-center shadow-sm">
                  <Star className="w-7 h-7 text-yellow-500" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#1C1C1C] dark:text-white uppercase tracking-[0.2em]">Đánh giá & Ghi chú nội bộ</h3>
                  <p className="text-[10px] font-bold text-[#1C1C1C]/30 dark:text-white/30 uppercase tracking-widest mt-1 italic font-outfit">Internal Evaluation Panel</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 ml-4 flex items-center gap-2">
                    <Activity className="w-4 h-4" /> Chỉ số đánh giá thủ công (0-100)
                  </label>
                  <Input 
                    type="number" 
                    min="0" max="100"
                    className="h-14 rounded-2xl border-[#1C1C1C]/10 dark:border-white/10 bg-[#F7F9FB] dark:bg-black/20 font-black text-center focus-visible:ring-2 focus-visible:ring-indigo-500"
                    value={evalScore}
                    onChange={(e) => setEvalScore(parseInt(e.target.value) || 0)}
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 ml-4 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Nhận xét chi tiết của hội đồng
                  </label>
                  <Textarea 
                    placeholder="Nhập ghi chú quan trọng từ buổi phỏng vấn hoặc đánh giá hồ sơ..."
                    className="min-h-[200px] rounded-[40px] p-8 border-[#1C1C1C]/5 bg-[#F7F9FB] dark:bg-black/20 text-base font-bold leading-relaxed resize-none focus:ring-2 focus:ring-indigo-500"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <Button 
                  onClick={() => updateNoteMutation.mutate()}
                  disabled={updateNoteMutation.isPending}
                  className="w-full h-16 bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-[32px] text-[12px] font-black uppercase tracking-[0.4em] gap-5 shadow-2xl hover:opacity-90 transition-all"
                >
                  {updateNoteMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                  Lưu thông tin đánh giá
                </Button>
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>

      {/* Conditional Close Button (Only if not in full page) */}
      {!id && (
        <div className="p-8 border-t border-[#1C1C1C]/5 dark:border-white/5 flex justify-end shrink-0 bg-[#F7F9FB]/50 dark:bg-white/2">
          <DialogClose asChild>
            <Button variant="ghost" className="h-12 px-10 rounded-2xl text-[11px] font-black uppercase tracking-[0.3em] opacity-30 hover:opacity-100 transition-all">
              Đóng cửa sổ quản lý
            </Button>
          </DialogClose>
        </div>
      )}
    </div>
  );
}
