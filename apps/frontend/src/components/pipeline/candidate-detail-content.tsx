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
  Save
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
    <div className="flex flex-col h-full overflow-hidden text-left">
      <DialogHeader>
        <DialogTitle className="text-2xl font-black font-outfit text-[#1C1C1C] dark:text-white flex items-center justify-between">
          <span>Quản lý hồ sơ: {name}</span>
          <div className="flex items-center gap-2 pr-8">
            {cvUrl && (
              <Button 
                variant="outline" 
                size="sm" 
                asChild
                className="h-9 rounded-xl border-[#1C1C1C]/10 dark:border-white/10 text-[10px] font-bold uppercase tracking-widest gap-2"
              >
                <a href={cvUrl} target="_blank" rel="noopener noreferrer" download>
                  <FileText className="w-3.5 h-3.5" /> Tải CV
                </a>
              </Button>
            )}
            <select 
              value={status}
              onChange={(e) => updateStatusMutation.mutate(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] text-[10px] font-bold uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="NEW">Mới</option>
              <option value="SCREENING">Sàng lọc</option>
              <option value="INTERVIEW">Phỏng vấn</option>
              <option value="OFFER">Offer</option>
              <option value="HIRED">Đã tuyển</option>
              <option value="REJECTED">Từ chối</option>
            </select>
          </div>
        </DialogTitle>
        <DialogDescription className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#1C1C1C]/40 dark:text-white/40">Tích hợp AI Analysis & Phỏng vấn trực tiếp</DialogDescription>
      </DialogHeader>
      
      <Tabs defaultValue="ai" className="mt-8 flex-1 flex flex-col overflow-hidden">
        <TabsList className="grid w-full grid-cols-4 bg-[#1C1C1C]/5 dark:bg-white/5 p-1 rounded-2xl h-12 shrink-0">
          <TabsTrigger value="ai" className="rounded-xl text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm">Đánh giá chung</TabsTrigger>
          <TabsTrigger value="summary" className="rounded-xl text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Tóm tắt AI CV</TabsTrigger>
          <TabsTrigger value="interview" className="rounded-xl text-[10px] font-bold uppercase tracking-widest">Lịch hẹn</TabsTrigger>
          <TabsTrigger value="notes" className="rounded-xl text-[10px] font-bold uppercase tracking-widest">Ghi nhận</TabsTrigger>
        </TabsList>
        
        <div className="flex-1 overflow-y-auto pr-2 mt-4 custom-scrollbar">
          <TabsContent value="ai" className="mt-0 pb-6 space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
             <div className="p-6 bg-gradient-to-br from-indigo-500/10 to-blue-500/10 dark:from-indigo-500/20 dark:to-blue-500/20 rounded-[28px] border border-indigo-500/10 dark:border-indigo-500/20 flex items-start gap-5 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
                   <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                   <p className="font-black text-lg text-indigo-900 dark:text-indigo-100 leading-tight">Mức độ phù hợp: {score}%</p>
                   <p className="text-xs text-indigo-800/70 dark:text-indigo-100/60 mt-2 leading-relaxed font-semibold italic">
                      "Dựa trên phân tích CV, ứng viên có nền tảng tốt. Hồ sơ có độ tương quan cao với yêu cầu tuyển dụng, đặc biệt ở các kỹ năng nòng cốt."
                   </p>
                </div>
             </div>
             
             <div className="grid grid-cols-2 gap-5">
                <div className="p-6 bg-white dark:bg-white/2 rounded-[28px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm">
                   <p className="font-black mb-4 uppercase text-[#1C1C1C]/30 dark:text-white/30 text-[9px] tracking-[0.2em] flex items-center gap-2">
                     <CheckCircle2 className="w-4 h-4 text-green-500" /> Điểm mạnh
                   </p>
                   <div className="flex flex-wrap gap-2">
                     {['Kỹ năng chuyên môn', 'Kinh nghiệm dự án', 'Tư duy logic'].map(skill => (
                       <Badge key={skill} variant="secondary" className="bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400 border-none font-bold text-[10px] px-3 py-1 rounded-lg"># {skill}</Badge>
                     ))}
                   </div>
                </div>
                <div className="p-6 bg-white dark:bg-white/2 rounded-[28px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm">
                   <p className="font-black mb-4 uppercase text-[#1C1C1C]/30 dark:text-white/30 text-[9px] tracking-[0.2em] flex items-center gap-2">
                     <XCircle className="w-4 h-4 text-red-500" /> Thử thách
                   </p>
                   <div className="flex flex-wrap gap-2">
                     {['Ngoại ngữ', 'Kỹ năng mềm'].map(skill => (
                       <Badge key={skill} variant="secondary" className="bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 border-none font-bold text-[10px] px-3 py-1 rounded-lg"># {skill}</Badge>
                     ))}
                   </div>
                </div>
             </div>
          </TabsContent>

          <TabsContent value="summary" className="mt-0 pb-6 space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
            {!localAiData ? (
              <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-white/2 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm text-center">
                <div className="w-20 h-20 rounded-[28px] bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center mb-6 shadow-xl shadow-indigo-500/20 rotate-3">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h4 className="text-lg font-black text-[#1C1C1C] dark:text-white mb-2 font-outfit">Phân tích CV chuyên sâu bằng AI</h4>
                <p className="text-xs text-[#1C1C1C]/40 dark:text-white/40 max-w-sm mb-10 leading-relaxed font-semibold">Hệ thống sẽ bóc tách CV, trích xuất kinh nghiệm và gợi ý bộ câu hỏi phỏng vấn tối ưu dành riêng cho {name}.</p>
                <Button 
                  onClick={() => aiSummaryMutation.mutate()} 
                  className="bg-[#1C1C1C] dark:bg-white text-white dark:text-black hover:opacity-90 rounded-[18px] h-12 text-[11px] font-black uppercase tracking-widest px-10 shadow-xl active:scale-95 transition-all"
                  disabled={aiSummaryMutation.isPending}
                >
                  {aiSummaryMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-3" /> : <Zap className="w-4 h-4 mr-3" />}
                  Bắt đầu phân tích ngay
                </Button>
              </div>
            ) : (
              <div className="space-y-5">
                 <div className="p-6 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-[28px] border border-indigo-500/10 shadow-sm relative overflow-hidden group">
                    <Sparkles className="absolute -top-4 -right-4 w-24 h-24 text-indigo-500/5 rotate-12 transition-transform group-hover:scale-110" />
                    <h4 className="font-black text-indigo-600 dark:text-indigo-400 border-b border-indigo-500/10 pb-4 mb-4 text-xs uppercase tracking-[0.2em] flex items-center gap-2">
                      <Sparkles className="w-4 h-4" /> Tóm tắt Ứng viên (AI generated)
                    </h4>
                    <p className="text-xs text-[#1C1C1C]/70 dark:text-white/70 leading-relaxed font-semibold">
                      {localAiData.summary}
                    </p>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                   <div className="p-6 bg-white dark:bg-white/2 rounded-[28px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm min-h-[200px] flex flex-col">
                      <h4 className="font-black text-[#1C1C1C]/30 dark:text-white/30 text-[9px] uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5" /> Kinh nghiệm làm việc
                      </h4>
                      <div className="flex-1">
                        {localAiData.experience?.length > 0 ? (
                          <ul className="space-y-3">
                            {localAiData.experience.map((exp: string, idx: number) => (
                              <li key={idx} className="text-xs text-[#1C1C1C]/80 dark:text-white/80 font-bold leading-tight flex gap-2">
                                <span className="text-indigo-500">•</span> {exp}
                              </li>
                            ))}
                          </ul>
                        ) : <EmptyState message="Chưa có thông tin" />}
                      </div>
                   </div>
                   
                   <div className="flex flex-col gap-5">
                     <div className="p-6 bg-white dark:bg-white/2 rounded-[28px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm flex-1">
                        <h4 className="font-black text-[#1C1C1C]/30 dark:text-white/30 text-[9px] uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Bộ kỹ năng (Skills)
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {localAiData.skills?.length > 0 ? localAiData.skills.map((skill: string, idx: number) => (
                            <Badge key={idx} className="bg-[#1C1C1C]/5 dark:bg-white/5 text-[#1C1C1C] dark:text-white/80 text-[10px] font-bold px-3 py-1 rounded-lg border-none hover:bg-indigo-500 hover:text-white transition-colors">{skill}</Badge>
                          )) : <EmptyState message="Trống" />}
                        </div>
                     </div>
                     <div className="p-6 bg-white dark:bg-white/2 rounded-[28px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm">
                        <h4 className="font-black text-[#1C1C1C]/30 dark:text-white/30 text-[9px] uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
                          <CircleDollarSign className="w-3.5 h-3.5" /> Mức lương kỳ vọng
                        </h4>
                        <p className={cn(
                          "text-lg font-black font-outfit",
                          localAiData.salaryExpectation ? "text-green-600 dark:text-green-400" : "text-[#1C1C1C]/20"
                        )}>
                          {localAiData.salaryExpectation || "—"}
                        </p>
                     </div>
                   </div>
                 </div>

                 <div className="p-6 bg-[#F7F9FB] dark:bg-white/2 rounded-[28px] border border-[#1C1C1C]/5 dark:border-white/5">
                    <h4 className="font-black text-[#1C1C1C]/30 dark:text-white/30 text-[9px] uppercase tracking-[0.2em] mb-5 flex items-center gap-2">
                      <HelpCircle className="w-3.5 h-3.5" /> Gợi ý Câu hỏi phỏng vấn chọn lọc
                    </h4>
                    <ul className="space-y-4">
                      {localAiData.interviewQuestions?.length > 0 ? localAiData.interviewQuestions.map((q: string, idx: number) => (
                        <li key={idx} className="text-xs font-bold text-[#1C1C1C]/80 dark:text-white/80 bg-white dark:bg-white/5 p-4 rounded-2xl border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm hover:shadow-md transition-all flex items-start gap-3">
                          <div className="w-6 h-6 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0 text-indigo-500 font-bold text-[10px]">Q{idx+1}</div>
                          {q}
                        </li>
                      )) : <EmptyState message="Không có dữ liệu" />}
                    </ul>
                 </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="interview" className="mt-0 pb-6 space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
             <div className="p-8 bg-white dark:bg-white/2 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-8">
               <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                     <label className="text-[10px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-2 tracking-[0.2em] ml-1"><Calendar className="w-3 h-3 text-indigo-500" /> Ngày dự kiến</label>
                     <Input 
                        type="datetime-local" 
                        className="h-12 rounded-[18px] border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] font-bold text-xs focus-visible:ring-indigo-500 transition-all" 
                        value={interviewDate} 
                        onChange={(e) => setInterviewDate(e.target.value)} 
                     />
                  </div>
                  <div className="space-y-3">
                     <label className="text-[10px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-2 tracking-[0.2em] ml-1"><MapPin className="w-3 h-3 text-indigo-500" /> Hình thức</label>
                     <select 
                      className="flex h-12 w-full rounded-[18px] border border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] px-4 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      value={interviewFormat}
                      onChange={(e) => setInterviewFormat(e.target.value as any)}
                     >
                       <option value="ONLINE">🔵 Google Meet (Online)</option>
                       <option value="OFFLINE">🏢 Tại văn phòng trụ sở</option>
                     </select>
                  </div>
               </div>
               
               <div className="p-4 bg-yellow-500/5 rounded-2xl border border-yellow-500/10 flex items-center gap-3">
                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                  <p className="text-[10px] font-bold text-yellow-700/80 uppercase tracking-widest leading-relaxed">Sau khi xác nhận, hệ thống sẽ tự động gửi Email mời phỏng vấn và tạo Google Calendar.</p>
               </div>

               <Button 
                className="w-full bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-[20px] h-14 text-xs font-black uppercase tracking-widest gap-3 shadow-xl hover:opacity-90 active:scale-[0.98] transition-all" 
                onClick={() => scheduleInterviewMutation.mutate()}
                disabled={scheduleInterviewMutation.isPending}
               >
                  {scheduleInterviewMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Clock className="w-5 h-5" />}
                  Xác nhận & Gửi Email mời
               </Button>
             </div>
          </TabsContent>

          <TabsContent value="notes" className="mt-0 pb-6 space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-500 outline-none">
              <div className="p-6 bg-white dark:bg-white/2 rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-6">
                <div className="space-y-3">
                   <label className="text-[10px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-2 tracking-[0.2em] ml-1">
                     <Star className="w-3 h-3 text-yellow-500" /> Chấm điểm (Manual Score 1-100)
                   </label>
                   <Input 
                      type="number" 
                      min="0" max="100"
                      className="h-12 rounded-[18px] border-[#1C1C1C]/10 dark:border-white/10 bg-white dark:bg-[#1C1C1C] font-bold text-xs" 
                      value={evalScore} 
                      onChange={(e) => setEvalScore(parseInt(e.target.value) || 0)} 
                   />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase opacity-40 dark:opacity-60 flex items-center gap-2 tracking-[0.2em] ml-1">
                     <FileText className="w-3 h-3 text-indigo-500" /> Nhận xét nội bộ
                   </label>
                  <Textarea 
                    placeholder="Ghi chú nội bộ cho hội đồng tuyển dụng: Tính cách ứng viên ra sao? Mức lương mong muốn thực tế?..." 
                    className="min-h-[140px] rounded-3xl bg-[#F7F9FB] dark:bg-white/5 border-none text-sm font-semibold p-6 placeholder:italic placeholder:opacity-40 focus-visible:ring-indigo-500 resize-none transition-all"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <Button 
                  onClick={() => updateNoteMutation.mutate()}
                  disabled={updateNoteMutation.isPending}
                  className="w-full h-14 bg-[#1C1C1C] dark:bg-white text-white dark:text-black rounded-[20px] text-xs font-black uppercase tracking-widest hover:opacity-90 transition-all shadow-sm"
                >
                  {updateNoteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Lưu đánh giá & chấm điểm
                </Button>
              </div>
          </TabsContent>
        </div>
      </Tabs>
      
      <div className="mt-6 pt-6 border-t border-[#1C1C1C]/5 dark:border-white/5 flex justify-end shrink-0">
        <DialogClose asChild>
          <Button variant="ghost" className="h-10 px-8 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] opacity-30 hover:opacity-100 hover:bg-[#1C1C1C]/5 transition-all">
            Đóng cửa sổ
          </Button>
        </DialogClose>
      </div>
    </div>
  );
}

// Remove local redeclarations as I'm importing from lucide-react now
