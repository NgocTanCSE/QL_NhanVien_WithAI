'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { ClipboardCheck, ArrowRight, Star, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function EvaluationsPage() {
  const { isInterviewer, isAdmin, user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedInterview, setSelectedInterview] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [evalForm, setEvalForm] = useState({ skillsScore: 3, attitudeScore: 3, englishScore: 3, note: '', isPassed: false });

  const { data: interviews, isLoading } = useQuery<any[]>({
    queryKey: ['interviewer-evaluations'],
    queryFn: async () => {
      const res = await api.get('/interviews');
      return res.data;
    },
    enabled: isInterviewer || isAdmin
  });

  const pendingEvaluations = interviews?.filter((iv: any) => iv.status === 'COMPLETED') || [];

  const submitEvalMutation = useMutation({
    mutationFn: async () => {
      if (!selectedInterview) return;
      return api.post('/evaluations', {
        applicationId: selectedInterview.applicationId,
        interviewerId: user?.id,
        skillsScore: evalForm.skillsScore,
        attitudeScore: evalForm.attitudeScore,
        englishScore: evalForm.englishScore,
        note: evalForm.note,
        isPassed: evalForm.isPassed,
      });
    },
    onSuccess: () => {
      toast.success('Đã gửi đánh giá thành công');
      setIsDialogOpen(false);
      setSelectedInterview(null);
      setEvalForm({ skillsScore: 3, attitudeScore: 3, englishScore: 3, note: '', isPassed: false });
      queryClient.invalidateQueries({ queryKey: ['interviewer-evaluations'] });
    },
    onError: () => toast.error('Lỗi khi gửi đánh giá'),
  });

  const handleOpenEval = (interview: any) => {
    setSelectedInterview(interview);
    setIsDialogOpen(true);
  };

  if (!isInterviewer && !isAdmin) return <div className="p-8 text-center">Bạn không có quyền truy cập trang này.</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1C1C1C]">Đánh Giá & Phản Hồi</h2>
          <p className="text-sm text-[#1C1C1C]/40 mt-1">Danh sách các ứng viên đã phỏng vấn cần hoàn thiện Scorecard.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white rounded-[24px] border border-[#1C1C1C]/5 shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-[#F7F9FB]">
              <TableRow className="border-none">
                <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4 px-6 text-[#1C1C1C]/40">Ứng viên & Vị trí</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4 text-[#1C1C1C]/40">Thời gian</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4 text-[#1C1C1C]/40">Trạng thái</TableHead>
                <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4 text-right pr-6 text-[#1C1C1C]/40">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-12"><Loader2 className="w-5 h-5 animate-spin mx-auto text-[#1C1C1C]/20" /></TableCell></TableRow>
              ) : pendingEvaluations.length === 0 ? (
                <TableRow>
                   <TableCell colSpan={4} className="text-center py-20">
                      <ClipboardCheck className="w-12 h-12 text-[#1C1C1C]/10 mx-auto mb-4" />
                      <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Không có đánh giá chờ xử lý</p>
                      <p className="text-[10px] text-[#1C1C1C]/20 mt-1">Lịch phỏng vấn của bạn hiện đã hoàn thành Scorecard.</p>
                   </TableCell>
                </TableRow>
              ) : (
                pendingEvaluations.map((item: any) => (
                  <TableRow key={item.id} className="border-b border-[#1C1C1C]/5">
                    <TableCell className="py-5 px-6">
                       <p className="text-sm font-bold text-[#1C1C1C]">{item.application?.candidate?.fullName || 'Ứng viên'}</p>
                       <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase mt-1">{item.application?.job?.title || 'N/A'}</p>
                    </TableCell>
                    <TableCell>
                       <div className="flex items-center gap-2 text-xs text-[#1C1C1C]/60">
                          <span>{new Date(item.scheduledAt).toLocaleDateString('vi-VN')}</span>
                       </div>
                    </TableCell>
                    <TableCell>
                       <Badge className={cn(
                         "border-none",
                         item.status === 'COMPLETED' ? "bg-emerald-50 text-emerald-600" : "bg-yellow-100 text-yellow-700"
                       )}>
                         {item.status === 'COMPLETED' ? 'Đã hoàn thành' : 'Chờ đánh giá'}
                       </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <Button size="sm" onClick={() => handleOpenEval(item)} className="bg-[#1C1C1C] text-white rounded-lg text-[10px] font-bold gap-2">
                        Viết đánh giá <ArrowRight className="w-3 h-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="space-y-6">
           <div className="bg-[#E3F5FF] rounded-[24px] p-6">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#1C1C1C]/40 mb-4">Gợi ý phỏng vấn</h3>
              <div className="space-y-3">
                 <div className="p-3 bg-white/50 rounded-xl">
                    <p className="text-[10px] font-bold text-[#1C1C1C]">Kỹ năng Backend</p>
                    <p className="text-[10px] text-[#1C1C1C]/60 mt-1">Gợi ý đặt câu hỏi về Node.js Event Loop và Microservices patterns.</p>
                 </div>
                 <div className="p-3 bg-white/50 rounded-xl">
                    <p className="text-[10px] font-bold text-[#1C1C1C]">Văn hóa DN</p>
                    <p className="text-[10px] text-[#1C1C1C]/60 mt-1">Kiểm tra khả năng làm việc nhóm và tinh thần học hỏi.</p>
                 </div>
              </div>
           </div>

           <div className="bg-[#1C1C1C] rounded-[24px] p-6 text-center text-white">
              <Star className="w-10 h-10 text-yellow-400 mx-auto mb-4" />
              <h3 className="text-sm font-bold">Thành tích phỏng vấn</h3>
              <p className="text-[10px] opacity-40 mt-1">Tổng cộng {pendingEvaluations.length} buổi phỏng vấn đã hoàn thành.</p>
           </div>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-white rounded-[24px] border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">Viết Đánh Giá Phỏng Vấn</DialogTitle>
            <DialogDescription className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">
              {selectedInterview?.application?.candidate?.fullName || 'Ứng viên'} - {selectedInterview?.application?.job?.title || ''}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Kỹ năng (1-5)</Label>
                <Input type="number" min={1} max={5} value={evalForm.skillsScore} onChange={(e) => setEvalForm({ ...evalForm, skillsScore: Number(e.target.value) })} className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Thái độ (1-5)</Label>
                <Input type="number" min={1} max={5} value={evalForm.attitudeScore} onChange={(e) => setEvalForm({ ...evalForm, attitudeScore: Number(e.target.value) })} className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Tiếng Anh (1-5)</Label>
                <Input type="number" min={1} max={5} value={evalForm.englishScore} onChange={(e) => setEvalForm({ ...evalForm, englishScore: Number(e.target.value) })} className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Ghi chú</Label>
              <Textarea placeholder="Nhận xét về ứng viên..." value={evalForm.note} onChange={(e) => setEvalForm({ ...evalForm, note: e.target.value })} className="min-h-[100px] bg-[#F7F9FB] border-none rounded-xl text-sm" />
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="isPassed" checked={evalForm.isPassed} onChange={(e) => setEvalForm({ ...evalForm, isPassed: e.target.checked })} className="rounded" />
              <Label htmlFor="isPassed" className="text-xs font-bold">Đạt yêu cầu</Label>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => submitEvalMutation.mutate()} disabled={submitEvalMutation.isPending} className="w-full h-12 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl font-bold text-xs uppercase tracking-widest">
              {submitEvalMutation.isPending ? 'Đang gửi...' : 'Gửi đánh giá'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
