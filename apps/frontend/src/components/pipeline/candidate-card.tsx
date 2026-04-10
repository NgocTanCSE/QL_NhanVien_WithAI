'use client';

import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Mail, 
  Calendar, 
  Star, 
  ExternalLink, 
  FileText, 
  Sparkles, 
  Clock, 
  MapPin, 
  Trash2, 
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogClose
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface CandidateCardProps {
  id: string;
  name: string;
  email: string;
  score: number;
  date: string;
  isDragging?: boolean;
  cvUrl?: string;
}

export function CandidateCard({ id, name, email, score, date, isDragging, cvUrl: propCvUrl }: CandidateCardProps) {
  const queryClient = useQueryClient();
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewFormat, setInterviewFormat] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [notes, setNotes] = useState('');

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
      const res = await api.post('/ai/summarize-cv', {
        cvUrl: propCvUrl,
        candidateName: name,
        jobTitle: 'Ứng viên', // Needs job object from parent ideally
      });
      return res.data;
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async () => {
      return api.put(`/applications/${id}`, { notes });
    },
    onSuccess: () => {
      toast.success('Đã cập nhật ghi chú hồ sơ');
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    }
  });

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://ats-backend-i65j.onrender.com';
  const cvUrl = propCvUrl 
    ? (propCvUrl.startsWith('http') ? propCvUrl : `${API_URL}/uploads/${propCvUrl}`)
    : 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className={cn(
        "bg-white border-[#1C1C1C]/5 shadow-sm hover:border-[#1C1C1C]/10 transition-all cursor-grab active:cursor-grabbing group mb-3 rounded-2xl overflow-hidden text-left",
        isDragging && "ring-2 ring-[#1C1C1C]/10"
      )}>
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-3">
            <div className="w-8 h-8 rounded-full bg-[#E5ECF6] flex items-center justify-center font-bold text-xs text-[#1C1C1C]/60 italic font-outfit">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className={cn(
              "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider",
              score >= 80 ? "bg-green-50 text-green-600" : score >= 50 ? "bg-blue-50 text-blue-600" : "bg-gray-50 text-gray-500"
            )}>
              {score >= 80 && <Sparkles className="w-2.5 h-2.5 inline mr-1" />}
              AI Match: {score}%
            </div>
          </div>

          <h4 className="text-sm font-bold text-[#1C1C1C] truncate group-hover:text-primary transition-colors">{name}</h4>
          <p className="text-[10px] text-[#1C1C1C]/40 mt-0.5 flex items-center gap-1">
            <Mail className="w-3 h-3" /> {email}
          </p>

          <div className="mt-4 pt-3 border-t border-[#1C1C1C]/5 flex items-center justify-between">
            <div className="flex items-center gap-1 text-[10px] text-[#1C1C1C]/40 font-bold uppercase tracking-widest">
              <Calendar className="w-3 h-3 opacity-40" />
              <span>{date ? new Date(date).toLocaleDateString('vi-VN', { day: '2-digit', month: 'short' }) : 'N/A'}</span>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3].map(i => (
                <Star key={i} className={cn("w-3 h-3", i <= (score / 20) ? "text-yellow-400 fill-yellow-400" : "text-[#1C1C1C]/10")} />
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-[10px] font-bold rounded-lg border-[#1C1C1C]/5 hover:bg-[#1C1C1C]/5 uppercase tracking-widest"
                  onClick={(e) => e.stopPropagation()}
                >
                  Xem CV
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0 overflow-hidden border-none bg-white rounded-3xl">
                <DialogHeader className="p-4 border-b border-[#1C1C1C]/5 flex-row items-center justify-between bg-white sticky top-0 z-10">
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 rounded-xl bg-[#E3F5FF] flex items-center justify-center">
                      <FileText className="w-5 h-5 text-[#1C1C1C]" />
                    </div>
                    <div>
                      <DialogTitle className="text-sm font-bold text-[#1C1C1C]">{name} - CV</DialogTitle>
                      <p className="text-[10px] font-medium text-[#1C1C1C]/40 uppercase tracking-widest">{email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pr-8">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-[10px] font-bold rounded-lg gap-2 border-[#1C1C1C]/5"
                      onClick={() => window.open(cvUrl, '_blank')}
                    >
                      <ExternalLink className="w-3 h-3" /> Mở tab mới
                    </Button>
                  </div>
                </DialogHeader>
                <div className="flex-1 bg-[#F7F9FB] p-4 flex items-center justify-center">
                  <iframe
                    src={`${cvUrl}#toolbar=0`}
                    className="w-full h-full rounded-2xl border border-[#1C1C1C]/5 shadow-2xl bg-white"
                    title={`CV Preview - ${name}`}
                  />
                </div>
              </DialogContent>
            </Dialog>

            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  className="h-8 w-full text-[10px] font-bold rounded-lg bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 shadow-sm uppercase tracking-widest"
                  onClick={(e) => e.stopPropagation()}
                >
                  Chi tiết
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl rounded-[32px] p-6 border-[#1C1C1C]/5 text-left">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold font-outfit">Quản lý hồ sơ: {name}</DialogTitle>
                  <DialogDescription className="text-[10px] uppercase font-bold tracking-widest opacity-40">Tích hợp AI Analysis & Phỏng vấn</DialogDescription>
                </DialogHeader>
                
                <Tabs defaultValue="ai" className="mt-4">
                  <TabsList className="grid w-full grid-cols-4 bg-[#1C1C1C]/5 p-1 rounded-xl">
                    <TabsTrigger value="ai" className="rounded-lg text-[10px] font-bold uppercase tracking-widest">Đánh giá chung</TabsTrigger>
                    <TabsTrigger value="summary" className="rounded-lg text-[10px] font-bold uppercase tracking-widest text-indigo-600">Tóm tắt AI CV</TabsTrigger>
                    <TabsTrigger value="interview" className="rounded-lg text-[10px] font-bold uppercase tracking-widest">Lịch hẹn</TabsTrigger>
                    <TabsTrigger value="notes" className="rounded-lg text-[10px] font-bold uppercase tracking-widest">Ghi nhận</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="ai" className="py-6 space-y-4">
                     <div className="p-4 bg-[#E3F5FF]/50 rounded-2xl border border-blue-100 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center shrink-0">
                           <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                           <p className="font-bold text-sm text-blue-900 leading-none">Mức độ phù hợp: {score}%</p>
                           <p className="text-[11px] text-blue-800/80 mt-2 leading-relaxed italic">
                              "Dựa trên phân tích CV, ứng viên có nền tảng tốt về React. Tuy nhiên cần kiểm tra thêm về khả năng tối ưu hóa performance và xử lý dữ liệu lớn."
                           </p>
                        </div>
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-[#F7F9FB] rounded-2xl border border-[#1C1C1C]/5">
                           <p className="font-bold mb-2 uppercase opacity-30 text-[9px] tracking-widest flex items-center gap-2">
                             <CheckCircle2 className="w-3 h-3 text-green-500" /> Điểm mạnh
                           </p>
                           <ul className="space-y-2">
                             {['React Native', 'TypeScript', 'Clean Code'].map(skill => (
                               <li key={skill} className="text-[11px] font-bold text-[#1C1C1C]/70"># {skill}</li>
                             ))}
                           </ul>
                        </div>
                        <div className="p-4 bg-[#F7F9FB] rounded-2xl border border-[#1C1C1C]/5">
                           <p className="font-bold mb-2 uppercase opacity-30 text-[9px] tracking-widest flex items-center gap-2">
                             <XCircle className="w-3 h-3 text-red-500" /> Thử thách
                           </p>
                           <ul className="space-y-2">
                             {['Unit Testing', 'English Fluency'].map(skill => (
                               <li key={skill} className="text-[11px] font-bold text-[#1C1C1C]/70"># {skill}</li>
                             ))}
                           </ul>
                        </div>
                     </div>
                  </TabsContent>

                  <TabsContent value="summary" className="py-6 space-y-4">
                    {!aiSummaryMutation.data ? (
                      <div className="flex flex-col items-center justify-center p-8 bg-[#F7F9FB] rounded-2xl border border-[#1C1C1C]/5">
                        <Sparkles className="w-8 h-8 text-indigo-400 mb-4" />
                        <h4 className="text-sm font-bold text-[#1C1C1C] mb-2">Phân tích CV chuyên sâu bằng AI</h4>
                        <p className="text-xs text-[#1C1C1C]/60 text-center max-w-sm mb-6">Hệ thống sẽ đọc CV và trích xuất điểm mạnh, điểm yếu, chuyên môn kỹ năng, và gợi ý các câu hỏi phỏng vấn phù hợp.</p>
                        <Button 
                          onClick={() => aiSummaryMutation.mutate()} 
                          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-widest px-6"
                          disabled={aiSummaryMutation.isPending}
                        >
                          {aiSummaryMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                          Bắt đầu phân tích ({name})
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[350px] overflow-y-auto px-2 custom-scrollbar">
                         <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                            <h4 className="font-bold text-indigo-900 border-b border-indigo-100 pb-2 mb-3 text-sm flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-indigo-600" /> Tóm tắt Ứng viên
                            </h4>
                            <p className="text-xs text-indigo-800 leading-relaxed font-medium">
                              {aiSummaryMutation.data.summary}
                            </p>
                         </div>

                         <div className="grid grid-cols-2 gap-4">
                           <div className="p-4 bg-white rounded-2xl border border-[#1C1C1C]/5 shadow-sm">
                              <h4 className="font-bold text-[#1C1C1C] text-xs uppercase tracking-widest opacity-50 mb-3">Kinh nghiệm</h4>
                              <ul className="space-y-2">
                                {aiSummaryMutation.data.experience.map((exp: string, idx: number) => (
                                  <li key={idx} className="text-xs text-[#1C1C1C] leading-tight">• {exp}</li>
                                ))}
                                {aiSummaryMutation.data.experience.length === 0 && <li className="text-xs italic text-[#1C1C1C]/40">Không tìm thấy</li>}
                              </ul>
                           </div>
                           <div className="space-y-4">
                             <div className="p-4 bg-white rounded-2xl border border-[#1C1C1C]/5 shadow-sm">
                                <h4 className="font-bold text-[#1C1C1C] text-xs uppercase tracking-widest opacity-50 mb-3">Bộ kỹ năng (Skills)</h4>
                                <div className="flex flex-wrap gap-2">
                                  {aiSummaryMutation.data.skills.map((skill: string, idx: number) => (
                                    <span key={idx} className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-1 rounded-md">{skill}</span>
                                  ))}
                                </div>
                             </div>
                             <div className="p-4 bg-white rounded-2xl border border-[#1C1C1C]/5 shadow-sm">
                                <h4 className="font-bold text-[#1C1C1C] text-xs uppercase tracking-widest opacity-50 mb-3">Mức lương kỳ vọng</h4>
                                <p className="text-sm font-bold text-green-600">{aiSummaryMutation.data.salaryExpectation}</p>
                             </div>
                           </div>
                         </div>

                         <div className="p-4 bg-[#F7F9FB] rounded-2xl border border-[#1C1C1C]/5">
                            <h4 className="font-bold text-[#1C1C1C] text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
                              <FileText className="w-4 h-4 text-[#1C1C1C]/40" /> Gợi ý Câu hỏi phỏng vấn
                            </h4>
                            <ul className="space-y-3">
                              {aiSummaryMutation.data.interviewQuestions.map((q: string, idx: number) => (
                                <li key={idx} className="text-xs font-semibold text-[#1C1C1C]/80 bg-white p-3 rounded-xl border border-[#1C1C1C]/5 shadow-sm">
                                  Q: {q}
                                </li>
                              ))}
                            </ul>
                         </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="interview" className="py-6 space-y-5">
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                           <label className="text-[9px] font-bold uppercase opacity-40 flex items-center gap-1 tracking-widest"><Calendar className="w-3 h-3" /> Ngày dự kiến</label>
                           <Input type="datetime-local" className="h-10 rounded-xl" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                           <label className="text-[9px] font-bold uppercase opacity-40 flex items-center gap-1 tracking-widest"><MapPin className="w-3 h-3" /> Hình thức</label>
                           <select 
                            className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                            value={interviewFormat}
                            onChange={(e) => setInterviewFormat(e.target.value as any)}
                           >
                             <option value="ONLINE">Google Meet (Online)</option>
                             <option value="OFFLINE">Văn phòng Q9, HCM</option>
                           </select>
                        </div>
                     </div>
                     <Button 
                      className="w-full bg-[#1C1C1C] rounded-xl h-11 text-xs font-bold uppercase tracking-widest gap-2 shadow-lg active:scale-95 transition-all" 
                      onClick={() => scheduleInterviewMutation.mutate()}
                      disabled={scheduleInterviewMutation.isPending}
                     >
                        {scheduleInterviewMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clock className="w-4 h-4" />}
                        Xác nhận đặt lịch & Gửi Email
                     </Button>
                  </TabsContent>

                  <TabsContent value="notes" className="py-6 space-y-4">
                     <Textarea 
                       placeholder="HR Note: Tính cách ứng viên ra sao? Mức lương mong muốn thực tế?..." 
                       className="min-h-[120px] rounded-2xl bg-[#F7F9FB] border-none text-sm p-4 placeholder:italic placeholder:opacity-40"
                       value={notes}
                       onChange={(e) => setNotes(e.target.value)}
                     />
                     <Button 
                      variant="outline" 
                      className="w-full rounded-xl h-11 text-xs font-bold uppercase tracking-widest border-[#1C1C1C]/10 hover:bg-[#1C1C1C]/5" 
                      onClick={() => updateNoteMutation.mutate()}
                      disabled={updateNoteMutation.isPending}
                     >
                        Cập nhật ghi chú hệ thống
                     </Button>
                  </TabsContent>
                </Tabs>
                
                <div className="mt-4 pt-4 border-t border-[#1C1C1C]/5 flex justify-end">
                  <DialogClose asChild>
                    <Button variant="ghost" className="rounded-xl text-[10px] font-bold uppercase tracking-widest opacity-40 hover:opacity-100">Đóng cửa sổ</Button>
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Loader2({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  );
}
