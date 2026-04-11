'use client';

import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api, { getBaseURL } from '@/lib/api';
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
  ArrowRight,
  Video
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';

interface CandidateDetailContentProps {
  id: string; // Application ID
  candidateId: string; // Candidate ID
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
  candidateId,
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

  const SkeletonLoader = () => (
    <div className="space-y-6 animate-pulse">
      <div className="h-40 bg-indigo-500/5 rounded-[32px] border border-indigo-500/10" />
      <div className="grid grid-cols-1 gap-4">
        <div className="h-32 bg-[#F2FBF6] dark:bg-[#062413]/40 rounded-[24px]" />
        <div className="h-32 bg-[#FEF2F2] dark:bg-[#2D0F10]/40 rounded-[24px]" />
      </div>
    </div>
  );

  const EmptyState = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center p-6 text-center opacity-20 py-10">
      <Inbox className="w-8 h-8 mb-2" />
      <p className="text-[10px] font-bold uppercase tracking-widest">{message}</p>
    </div>
  );

  return (
    <div className="flex flex-col h-full w-full overflow-hidden text-left bg-white dark:bg-[#121212]">
      {/* Header section - Compact for Popup */}
      <div className="p-6 border-b border-[#1C1C1C]/5 dark:border-white/5 shrink-0 bg-white dark:bg-[#121212] z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[18px] bg-[#E5ECF6] dark:bg-white/5 flex items-center justify-center font-black text-xl text-[#1C1C1C]/40 dark:text-white/20 italic font-outfit shadow-inner">
              {name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-black font-outfit text-[#1C1C1C] dark:text-white leading-tight tracking-tight">{name}</h2>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-[9px] font-black text-[#1C1C1C]/40 dark:text-white/40 uppercase tracking-[0.2em] italic">{email}</p>
                <Badge className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-none rounded-lg text-[8px] font-black uppercase px-2 py-0.5 tracking-widest leading-none">Match: {score}%</Badge>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {cvUrl && (
              <Button
                asChild
                variant="outline"
                className="h-10 px-6 rounded-xl border-[#1C1C1C]/10 bg-white text-[9px] font-black uppercase tracking-widest gap-2 hover:bg-gray-50 transition-all"
              >
                <a href={`${getBaseURL()}/candidates/${candidateId}/download-cv`} target="_blank" rel="noreferrer">
                  <FileText className="w-3.5 h-3.5" /> Tải CV
                </a>
              </Button>
            )}
            <select 
              value={status}
              onChange={(e) => updateStatusMutation.mutate(e.target.value)}
              className="h-10 px-4 rounded-xl border border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#121212] text-[9px] font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer"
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
        <div className="px-6 py-4 bg-white dark:bg-[#121212] border-b border-[#1C1C1C]/5 dark:border-white/5 sticky top-0 z-20">
          <TabsList className="flex w-full h-11 bg-[#F7F9FB] dark:bg-white/5 p-1 rounded-xl gap-1">
            <TabsTrigger value="ai" className="flex-1 h-full rounded-lg text-[9px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate">AI Insight</TabsTrigger>
            <TabsTrigger value="summary" className="flex-1 h-full rounded-lg text-[9px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate">Tóm tắt</TabsTrigger>
            <TabsTrigger value="interview" className="flex-1 h-full rounded-lg text-[9px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate">Sắp lịch</TabsTrigger>
            <TabsTrigger value="notes" className="flex-1 h-full rounded-lg text-[9px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all truncate">Ghi chú</TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
          {/* AI Assessment Tab */}
          <TabsContent value="ai" className="space-y-8 m-0 outline-none animate-in fade-in duration-500">
            {aiSummaryMutation.isPending ? (
              <SkeletonLoader />
            ) : !localAiData ? (
              <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-[#1C1C1C]/5 rounded-[32px]">
                <HelpCircle className="w-12 h-12 mb-4 opacity-10" />
                <p className="text-[10px] font-black uppercase tracking-widest opacity-30 mb-6">Chưa có kết quả phân tích AI</p>
                <Button 
                  onClick={() => aiSummaryMutation.mutate()}
                  className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-6 h-10 text-[9px] font-black uppercase tracking-widest gap-2"
                >
                  <Zap className="w-3 h-3 fill-current" /> Phân tích ngay
                </Button>
              </div>
            ) : (
              <>
                {/* AI Highlight Banner */}
                <div className="p-8 bg-gradient-to-br from-indigo-500/10 to-blue-500/10 dark:from-indigo-500/20 dark:to-blue-500/20 rounded-[32px] border border-indigo-500/10 relative overflow-hidden group">
                  <div className="flex flex-col gap-6 relative z-10">
                    <div className="flex items-center justify-between">
                      <div className="w-14 h-14 rounded-[20px] bg-indigo-500 flex items-center justify-center shrink-0 shadow-xl shadow-indigo-500/30">
                        <Sparkles className="w-7 h-7 text-white" />
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => aiSummaryMutation.mutate()}
                        disabled={aiSummaryMutation.isPending}
                        className="w-10 h-10 rounded-xl bg-white/20 hover:bg-white/40 text-indigo-900 dark:text-white transition-all overflow-hidden"
                        title="Phân tích lại bằng AI"
                      >
                        {aiSummaryMutation.isPending ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Activity className="w-5 h-5" />
                        )}
                      </Button>
                    </div>
                    <div>
                      <h3 className="font-black text-2xl text-indigo-900 dark:text-indigo-100 leading-tight font-outfit tracking-tight">Match: {score}%</h3>
                      <p className="text-sm text-indigo-800/70 dark:text-indigo-100/60 mt-3 leading-relaxed font-bold italic">
                        {localAiData.summary || "Ứng viên có năng lực tương thích cao với yêu cầu kỹ thuật của vị trí."}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="bg-[#F2FBF6] dark:bg-[#062413] p-6 rounded-[24px] border border-[#10B981]/10 flex flex-col gap-6">
                    <div className="flex items-center gap-4">
                      <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
                      <h3 className="text-[10px] font-black text-[#065F46] dark:text-[#10B981] uppercase tracking-[0.2em]">Điểm mạnh</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {localAiData.strengths && localAiData.strengths.length > 0 ? (
                        localAiData.strengths.map((skill: string) => (
                          <span key={skill} className="px-3 py-1.5 bg-white dark:bg-white/10 rounded-lg text-[9px] font-black text-[#10B981] uppercase tracking-widest border border-[#10B981]/10"># {skill}</span>
                        ))
                      ) : (
                        <span className="text-[9px] font-bold opacity-40 italic">Không tìm thấy điểm mạnh nổi bật</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#FEF2F2] dark:bg-[#2D0F10] p-6 rounded-[24px] border border-[#EF4444]/10 flex flex-col gap-6">
                    <div className="flex items-center gap-4">
                      <XCircle className="w-5 h-5 text-[#EF4444]" />
                      <h3 className="text-[10px] font-black text-[#991B1B] dark:text-[#F87171] uppercase tracking-[0.2em]">Cần lưu ý</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {localAiData.weaknesses && localAiData.weaknesses.length > 0 ? (
                        localAiData.weaknesses.map((skill: string) => (
                          <span key={skill} className="px-3 py-1.5 bg-white dark:bg-white/10 rounded-lg text-[9px] font-black text-[#EF4444] uppercase tracking-widest border border-[#EF4444]/10"># {skill}</span>
                        ))
                      ) : (
                        <span className="text-[9px] font-bold opacity-40 italic">Chưa phát hiện điểm yếu rõ rệt</span>
                      )}
                    </div>
                  </div>

                  {/* AI Interview Questions Suggestion */}
                  {localAiData.interviewQuestions && (
                    <div className="bg-[#F7F9FB] dark:bg-white/5 p-6 rounded-[24px] border border-[#1C1C1C]/5 flex flex-col gap-4">
                      <div className="flex items-center gap-4 text-indigo-500">
                        <Zap className="w-4 h-4 fill-current" />
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Gợi ý câu hỏi phỏng vấn</h3>
                      </div>
                      <div className="space-y-2">
                        {localAiData.interviewQuestions.map((q: string, idx: number) => (
                          <div key={idx} className="p-3 bg-white dark:bg-black/20 rounded-xl text-xs font-bold border border-[#1C1C1C]/5">
                            {q}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {localAiData.salaryExpectation && (
                    <div className="p-6 rounded-[24px] border border-amber-500/10 bg-amber-500/5 flex items-center justify-between">
                       <div className="flex items-center gap-3">
                        <CircleDollarSign className="w-5 h-5 text-amber-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-600/70">Mức lương kỳ vọng:</span>
                       </div>
                       <span className="text-xs font-black text-amber-600">{localAiData.salaryExpectation}</span>
                    </div>
                  )}
                </div>
              </>
            )}
          </TabsContent>

          {/* AI Summary Tab */}
          <TabsContent value="summary" className="space-y-6 m-0 outline-none animate-in fade-in duration-500">
            {!localAiData ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-[28px] bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center mb-8 animate-pulse">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <Button 
                  onClick={() => aiSummaryMutation.mutate()} 
                  disabled={aiSummaryMutation.isPending}
                  className="h-12 px-10 bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-xl text-[10px] font-black uppercase tracking-[0.3em]"
                >
                  {aiSummaryMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-3" /> : <Zap className="w-4 h-4 mr-3 fill-current" />}
                  Phân tích ngay
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                 <div className="p-8 bg-indigo-500/5 rounded-[32px] border border-indigo-500/10 relative">
                   <div className="flex items-center justify-between mb-4">
                     <h4 className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.4em]">AI Vision Summary</h4>
                     <Button
                       variant="outline"
                       size="sm"
                       onClick={() => aiSummaryMutation.mutate()}
                       disabled={aiSummaryMutation.isPending}
                       className="h-8 px-4 rounded-lg border-indigo-500/20 bg-indigo-500/5 text-[8px] font-black uppercase tracking-widest gap-2 hover:bg-indigo-500/10 transition-all"
                     >
                       {aiSummaryMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3 fill-current" />}
                       Cập nhật bằng AI
                     </Button>
                   </div>
                  <p className="text-base text-[#1C1C1C]/80 dark:text-white leading-relaxed font-bold italic font-outfit">
                    {localAiData.summary}
                  </p>
                </div>
                
                <div className="space-y-4">
                  <h4 className="text-[9px] font-black opacity-30 uppercase tracking-[0.4em] ml-2">Kinh nghiệm thực chiến</h4>
                  {localAiData.experience?.map((exp: string, idx: number) => (
                    <div key={idx} className="p-4 bg-[#F7F9FB] dark:bg-white/5 rounded-xl border border-[#1C1C1C]/5 text-xs font-bold leading-relaxed">
                      {exp}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Interview Tab */}
          <TabsContent value="interview" className="m-0 outline-none animate-in fade-in duration-500">
            <div className="bg-white dark:bg-white/5 rounded-[40px] border border-[#1C1C1C]/5 p-8 flex flex-col gap-8 shadow-sm">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                  <Calendar className="w-7 h-7 text-indigo-500" />
                </div>
                <div>
                  <h3 className="text-xl font-black font-outfit text-[#1C1C1C] dark:text-white">Đặt lịch phỏng vấn</h3>
                  <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Hệ thống sẽ tự động tạo link Meet & gửi Mail</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 ml-4 font-outfit">1. Chọn thời gian</label>
                  <Input 
                    type="datetime-local" 
                    className="h-14 rounded-2xl border-[#1C1C1C]/10 dark:border-white/10 bg-[#F7F9FB] dark:bg-black/20 font-black text-center focus:ring-2 focus:ring-indigo-500"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 ml-4 font-outfit">2. Hình thức</label>
                  <div className="flex gap-4">
                    <Button 
                      onClick={() => setInterviewFormat('ONLINE')}
                      variant={interviewFormat === 'ONLINE' ? 'default' : 'outline'}
                      className={cn(
                        "flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all",
                        interviewFormat === 'ONLINE' ? "bg-indigo-500 shadow-lg shadow-indigo-500/30" : "border-[#1C1C1C]/10"
                      )}
                    >
                      <Video className="w-4 h-4 mr-3" /> Online (Meet)
                    </Button>
                    <Button 
                      onClick={() => setInterviewFormat('OFFLINE')}
                      variant={interviewFormat === 'OFFLINE' ? 'default' : 'outline'}
                      className={cn(
                        "flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all",
                        interviewFormat === 'OFFLINE' ? "bg-indigo-500 shadow-lg shadow-indigo-500/30" : "border-[#1C1C1C]/10"
                      )}
                    >
                      <MapPin className="w-4 h-4 mr-3" /> Offline (VP)
                    </Button>
                  </div>
                </div>

                <Button 
                  onClick={() => scheduleInterviewMutation.mutate()}
                  disabled={scheduleInterviewMutation.isPending || !interviewDate}
                  className="h-16 bg-[#1C1C1C] dark:bg-white text-white dark:text-black hover:opacity-90 rounded-[32px] text-[12px] font-black uppercase tracking-[0.4em] gap-4 shadow-2xl transition-all mt-4"
                >
                  {scheduleInterviewMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <Mail className="w-6 h-6" />}
                  Xác nhận & Gửi Mail Mời
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="m-0 outline-none animate-in fade-in duration-500">
            <div className="p-8 bg-white dark:bg-white/5 rounded-[32px] border border-[#1C1C1C]/5 space-y-6">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-[0.3em] opacity-40 ml-2">Điểm đánh giá thủ công</label>
                <Input 
                  type="number" 
                  className="h-12 rounded-xl border-[#1C1C1C]/10 dark:border-white/10 bg-[#F7F9FB] dark:bg-black/20 font-black text-center"
                  value={evalScore}
                  onChange={(e) => setEvalScore(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-[0.3em] opacity-40 ml-2">Nhận xét nội bộ</label>
                <Textarea 
                  placeholder="Ghi lại những điểm quan trọng về ứng viên..."
                  className="min-h-[150px] rounded-2xl p-6 border-[#1C1C1C]/5 bg-[#F7F9FB] dark:bg-black/20 text-sm font-bold leading-relaxed resize-none"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Button 
                onClick={() => updateNoteMutation.mutate()}
                disabled={updateNoteMutation.isPending}
                className="w-full h-14 bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-2xl text-[10px] font-black uppercase tracking-[0.4em] gap-3"
              >
                {updateNoteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Lưu đánh giá
              </Button>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
