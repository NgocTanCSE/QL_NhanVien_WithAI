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
  ExternalLink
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
    <div className="flex flex-col h-full !w-full overflow-hidden text-left bg-white dark:bg-[#1C1C1C]">
      <div className="p-8 md:p-10 border-b border-[#1C1C1C]/5 dark:border-white/5 shrink-0 bg-white dark:bg-[#1C1C1C] z-10">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
             <div className="w-14 h-14 rounded-2xl bg-[#E5ECF6] dark:bg-white/5 flex items-center justify-center font-black text-xl text-[#1C1C1C]/40 dark:text-white/20 italic font-outfit">
               {name.charAt(0).toUpperCase()}
             </div>
             <div>
               <h2 className="text-2xl font-black font-outfit text-[#1C1C1C] dark:text-white leading-tight">Hồ sơ: {name}</h2>
               <div className="flex items-center gap-4 mt-1">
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
                  className="h-10 rounded-xl border-[#1C1C1C]/10 dark:border-white/10 text-[10px] font-black uppercase tracking-widest gap-2"
                >
                  <FileText className="w-4 h-4" /> Xem CV
                </Button>
             )}
             <select 
                value={status}
                onChange={(e) => updateStatusMutation.mutate(e.target.value)}
                className="h-10 px-4 rounded-xl border border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] text-[10px] font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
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
      
      <Tabs defaultValue="ai" className="flex-1 flex flex-col overflow-hidden px-8 md:px-10 py-6">
        <TabsList className="grid w-full grid-cols-4 bg-[#1C1C1C]/5 dark:bg-white/5 p-1.5 rounded-2xl h-[52px] shrink-0 mb-6">
          <TabsTrigger value="ai" className="rounded-xl text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-md transition-all">Đánh giá chung</TabsTrigger>
          <TabsTrigger value="summary" className="rounded-xl text-[10px] font-black uppercase tracking-widest data-[state=active]:text-indigo-600 dark:data-[state=active]:text-indigo-400">Tóm tắt AI CV</TabsTrigger>
          <TabsTrigger value="interview" className="rounded-xl text-[10px] font-black uppercase tracking-widest">Lịch hẹn PW</TabsTrigger>
          <TabsTrigger value="notes" className="rounded-xl text-[10px] font-black uppercase tracking-widest">Ghi nhận NB</TabsTrigger>
        </TabsList>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          <TabsContent value="ai" className="mt-0 pb-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
             <div className="p-8 bg-gradient-to-br from-indigo-500/10 to-blue-500/10 dark:from-indigo-500/20 dark:to-blue-500/20 rounded-[32px] border border-indigo-500/10 dark:border-indigo-500/20 flex items-start gap-8 shadow-sm relative overflow-hidden">
                <div className="w-20 h-20 rounded-[28px] bg-indigo-500 flex items-center justify-center shrink-0 shadow-2xl shadow-indigo-500/30 rotate-3">
                   <Sparkles className="w-10 h-10 text-white" />
                </div>
                <div className="relative z-10">
                   <p className="font-black text-3xl text-indigo-900 dark:text-indigo-100 leading-tight font-outfit tracking-tight">Mức độ phù hợp: {score}%</p>
                   <p className="text-sm text-indigo-800/70 dark:text-indigo-100/60 mt-4 leading-relaxed font-bold italic max-w-full">
                      "Dựa trên phân tích CV, ứng viên có nền tảng tốt. Hồ sơ có độ tương quan cao với yêu cầu tuyển dụng, đặc biệt ở các kỹ năng nòng cốt và kinh nghiệm dự án thực tế."
                   </p>
                </div>
                <Activity className="absolute -bottom-6 -right-6 w-32 h-32 text-indigo-500/5 rotate-12" />
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="p-8 bg-white dark:bg-white/5 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm">
                   <p className="font-black mb-6 uppercase text-[#1C1C1C]/30 dark:text-white/30 text-[10px] tracking-[0.3em] flex items-center gap-2">
                     <div className="w-7 h-7 rounded-lg bg-green-500/10 flex items-center justify-center"><CheckCircle2 className="w-4 h-4 text-green-500" /></div> Điểm mạnh vượt trội
                   </p>
                   <div className="flex flex-wrap gap-2.5">
                     {['Kỹ năng chuyên sâu', 'Kinh nghiệm dự án', 'Tư duy logic tốt', 'Ngoại ngữ ổn định'].map(skill => (
                       <Badge key={skill} variant="secondary" className="bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 border-none font-black text-[10px] px-4 py-2 rounded-xl uppercase tracking-widest"># {skill}</Badge>
                     ))}
                   </div>
                </div>
                <div className="p-8 bg-white dark:bg-white/5 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm">
                   <p className="font-black mb-6 uppercase text-[#1C1C1C]/30 dark:text-white/30 text-[10px] tracking-[0.3em] flex items-center gap-2">
                     <div className="w-7 h-7 rounded-lg bg-red-500/10 flex items-center justify-center"><XCircle className="w-4 h-4 text-red-500" /></div> Điểm cần lưu ý
                   </p>
                   <div className="flex flex-wrap gap-2.5">
                     {['Kiến thức hạ tầng', 'Quản lý dự án', 'Giao tiếp nhóm'].map(skill => (
                       <Badge key={skill} variant="secondary" className="bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border-none font-black text-[10px] px-4 py-2 rounded-xl uppercase tracking-widest"># {skill}</Badge>
                     ))}
                   </div>
                </div>
             </div>

             <div className="p-8 bg-[#1C1C1C]/5 dark:bg-white/2 rounded-[32px] border border-dashed border-[#1C1C1C]/10 dark:border-white/10">
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1C1C1C]/40 mb-6 flex items-center gap-2">
                  <Activity className="w-4 h-4" /> Chỉ số phân tích tiềm năng
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                   {[
                     { label: 'Technical', val: score },
                     { label: 'Soft Skills', val: 75 },
                     { label: 'Growth', val: 85 },
                     { label: 'Stability', val: 92 }
                   ].map(stat => (
                     <div key={stat.label} className="bg-white dark:bg-[#222222] p-6 rounded-2xl border border-[#1C1C1C]/5 shadow-sm text-center">
                        <p className="text-[9px] font-black uppercase text-[#1C1C1C]/40 mb-2 tracking-widest">{stat.label}</p>
                        <p className="text-2xl font-black font-outfit text-[#1C1C1C] dark:text-white">{stat.val}%</p>
                     </div>
                   ))}
                </div>
             </div>
          </TabsContent>

          <TabsContent value="summary" className="mt-0 pb-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
            {!localAiData ? (
              <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-white/2 rounded-[48px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm text-center">
                <div className="w-28 h-28 rounded-[36px] bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center mb-8 shadow-2xl shadow-indigo-500/40 rotate-6 transition-transform hover:rotate-3">
                  <Sparkles className="w-12 h-12 text-white" />
                </div>
                <h4 className="text-3xl font-black text-[#1C1C1C] dark:text-white mb-4 font-outfit tracking-tight">AI CV Deep Analysis</h4>
                <p className="text-xs text-[#1C1C1C]/40 dark:text-white/40 mb-12 leading-relaxed font-black uppercase tracking-[0.2em] w-full mt-4">Hệ thống sẽ bóc tách CV, trích xuất kinh nghiệm cốt lõi và gợi ý bộ câu hỏi phỏng vấn tối ưu.</p>
                <Button 
                  onClick={() => aiSummaryMutation.mutate()} 
                  className="bg-[#1C1C1C] dark:bg-white text-white dark:text-black hover:scale-105 rounded-2xl h-16 text-xs font-black uppercase tracking-widest px-14 shadow-2xl active:scale-95 transition-all"
                  disabled={aiSummaryMutation.isPending}
                >
                  {aiSummaryMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : <Zap className="w-5 h-5 mr-3 fill-current" />}
                  Kích hoạt AI Analysis
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                 <div className="lg:col-span-12 p-8 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-[32px] border border-indigo-500/10 shadow-sm relative overflow-hidden group">
                    <Sparkles className="absolute -top-10 -right-10 w-40 h-40 text-indigo-500/5 rotate-12 transition-transform group-hover:scale-110" />
                    <h4 className="font-black text-indigo-600 dark:text-indigo-400 border-b border-indigo-500/10 pb-6 mb-6 text-[10px] uppercase tracking-[0.4em] flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center"><Sparkles className="w-4 h-4" /></div> Tóm tắt Ứng viên (AI Vision)
                    </h4>
                    <p className="text-base text-[#1C1C1C]/80 dark:text-white/90 leading-relaxed font-bold italic">
                      {localAiData.summary}
                    </p>
                 </div>

                 <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="p-8 bg-white dark:bg-white/5 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm flex flex-col min-h-[400px]">
                      <h4 className="font-black text-[#1C1C1C]/30 dark:text-white/30 text-[10px] uppercase tracking-[0.3em] mb-8 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-[#1C1C1C]/5 flex items-center justify-center"><Activity className="w-4 h-4" /></div> Kinh nghiệm thực chiến
                      </h4>
                      <div className="space-y-4">
                        {localAiData.experience?.length > 0 ? localAiData.experience.map((exp: string, idx: number) => (
                          <div key={idx} className="p-5 rounded-2xl bg-[#F7F9FB] dark:bg-white/2 border border-[#1C1C1C]/5 text-[11px] text-[#1C1C1C]/80 dark:text-white/80 font-black leading-relaxed flex gap-4 transition-all hover:translate-x-1">
                            <div className="w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[10px] shrink-0 shadow-md shadow-indigo-500/20">{idx+1}</div> 
                            {exp}
                          </div>
                        )) : <EmptyState message="Chưa có thông tin" />}
                      </div>
                    </div>

                    <div className="flex flex-col gap-8">
                       <div className="p-8 bg-white dark:bg-white/5 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm">
                          <h4 className="font-black text-[#1C1C1C]/30 dark:text-white/30 text-[10px] uppercase tracking-[0.3em] mb-8 flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-[#1C1C1C]/5 flex items-center justify-center"><CheckCircle2 className="w-4 h-4" /></div> Toàn bộ kỹ năng
                          </h4>
                          <div className="flex flex-wrap gap-3">
                            {localAiData.skills?.length > 0 ? localAiData.skills.map((skill: string, idx: number) => (
                              <Badge key={idx} className="bg-[#1C1C1C]/5 dark:bg-white/5 text-[#1C1C1C] dark:text-white/80 text-[10px] font-black px-4 py-2 rounded-xl border-none hover:bg-indigo-500 hover:text-white transition-all uppercase tracking-widest">{skill}</Badge>
                            )) : <EmptyState message="Trống" />}
                          </div>
                       </div>
                       
                       <div className="p-8 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 rounded-[32px] border border-emerald-500/20 shadow-sm relative overflow-hidden group">
                          <CircleDollarSign className="absolute -bottom-6 -right-6 w-32 h-32 text-emerald-500/10 rotate-12" />
                          <h4 className="font-black text-emerald-600 dark:text-emerald-400 text-[10px] uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                            <CircleDollarSign className="w-4 h-4" /> Ngân sách kỳ vọng
                          </h4>
                          <p className={cn(
                            "text-3xl font-black font-outfit",
                            localAiData.salaryExpectation ? "text-emerald-600 dark:text-emerald-400" : "text-[#1C1C1C]/20"
                          )}>
                            {localAiData.salaryExpectation || "Đang thỏa thuận"}
                          </p>
                       </div>

                       <div className="p-8 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-[32px] border border-indigo-500/10">
                          <h4 className="font-black text-indigo-600 dark:text-indigo-400 text-[10px] uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                            <HelpCircle className="w-4 h-4" /> Gợi ý Câu hỏi phỏng vấn lọc
                          </h4>
                          <div className="space-y-4">
                            {localAiData.interviewQuestions?.slice(0, 3).map((q: string, idx: number) => (
                              <div key={idx} className="text-[10px] font-black text-[#1C1C1C]/60 dark:text-white/60 bg-white/50 dark:bg-white/5 p-4 rounded-xl border border-[#1C1C1C]/5 flex gap-3">
                                 <div className="w-4 h-4 rounded-md bg-indigo-500/20 text-indigo-500 flex items-center justify-center shrink-0">?</div>
                                 {q}
                              </div>
                            ))}
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="interview" className="mt-0 pb-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
             <div className="p-10 bg-white dark:bg-white/5 rounded-[40px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-10">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                     <label className="text-[11px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-3 tracking-[0.3em] ml-2"><Calendar className="w-4 h-4 text-indigo-500" /> Ngày & Giờ phỏng vấn</label>
                     <Input 
                        type="datetime-local" 
                        className="h-14 rounded-2xl border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] font-black text-xs focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-center" 
                        value={interviewDate} 
                        onChange={(e) => setInterviewDate(e.target.value)} 
                     />
                  </div>
                  <div className="space-y-4">
                     <label className="text-[11px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-3 tracking-[0.3em] ml-2"><MapPin className="w-4 h-4 text-indigo-500" /> Hình thức làm việc</label>
                     <select 
                      className="flex h-14 w-full rounded-2xl border border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] px-6 py-2 text-xs font-black focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-center uppercase tracking-widest cursor-pointer"
                      value={interviewFormat}
                      onChange={(e) => setInterviewFormat(e.target.value as any)}
                     >
                       <option value="ONLINE">🔵 Google Meet (Phỏng vấn Online)</option>
                       <option value="OFFLINE">🏢 Tại trụ sở công ty (Offline)</option>
                     </select>
                  </div>
               </div>
               
               <div className="p-5 bg-yellow-500/5 rounded-2xl border border-yellow-500/10 flex items-center gap-4">
                  <AlertCircle className="w-5 h-5 text-yellow-500 shrink-0" />
                  <p className="text-[10px] font-black text-yellow-700/80 uppercase tracking-widest leading-relaxed">Lưu ý: Sau khi xác nhận, hệ thống sẽ tự động tạo lịch Google Calendar và gửi Email mời chính thức tới cả ứng viên và hội đồng.</p>
               </div>

               <Button 
                className="w-full bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-[24px] h-16 text-xs font-black uppercase tracking-[0.3em] gap-4 shadow-2xl hover:opacity-90 active:scale-[0.98] transition-all" 
                onClick={() => scheduleInterviewMutation.mutate()}
                disabled={scheduleInterviewMutation.isPending}
               >
                  {scheduleInterviewMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <Clock className="w-6 h-6" />}
                  Xác nhận lịch & Gửi lời mời
               </Button>
             </div>
          </TabsContent>

          <TabsContent value="notes" className="mt-0 pb-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
              <div className="p-10 bg-white dark:bg-white/5 rounded-[40px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-10">
                <div className="space-y-4">
                   <label className="text-[11px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-3 tracking-[0.3em] ml-2">
                     <Star className="w-4 h-4 text-yellow-500" /> Chấm điểm hồ sơ (Manual Index 1-100)
                   </label>
                   <Input 
                      type="number" 
                      min="0" max="100"
                      className="h-14 rounded-2xl border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] font-black text-sm text-center focus-visible:ring-2 focus-visible:ring-indigo-500" 
                      value={evalScore} 
                      onChange={(e) => setEvalScore(parseInt(e.target.value) || 0)} 
                   />
                </div>
                <div className="space-y-4">
                  <label className="text-[11px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-3 tracking-[0.3em] ml-2">
                     <FileText className="w-4 h-4 text-indigo-500" /> Ghi nhận nhận xét nội bộ
                   </label>
                  <Textarea 
                    placeholder="Viết nhận xét chi tiết cho hội đồng: Kỹ năng mềm ứng viên ra sao? Thái độ có phù hợp văn hóa công ty không?..." 
                    className="min-h-[220px] rounded-[32px] bg-[#F7F9FB] dark:bg-white/2 border border-[#1C1C1C]/5 text-sm font-bold p-8 placeholder:italic placeholder:opacity-30 focus-visible:ring-2 focus-visible:ring-indigo-500 resize-none transition-all leading-relaxed"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <Button 
                  onClick={() => updateNoteMutation.mutate()}
                  disabled={updateNoteMutation.isPending}
                  className="w-full h-16 bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-[24px] text-xs font-black uppercase tracking-[0.3em] hover:opacity-90 transition-all shadow-xl gap-3"
                >
                  {updateNoteMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  Lưu & Cập nhật đánh giá
                </Button>
              </div>
          </TabsContent>
        </div>
      </Tabs>
      
      {!id && (
        <div className="p-8 md:p-10 border-t border-[#1C1C1C]/5 dark:border-white/5 flex justify-end shrink-0 bg-[#F7F9FB]/50 dark:bg-white/2">
          <DialogClose asChild>
            <Button variant="ghost" className="h-12 px-10 rounded-2xl text-[11px] font-black uppercase tracking-[0.3em] opacity-30 hover:opacity-100 hover:bg-[#1C1C1C]/5 transition-all">
              Đóng cửa sổ quản lý
            </Button>
          </DialogClose>
        </div>
      )}
    </div>
  );
}
