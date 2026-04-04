'use client';

import { useQuery } from '@tanstack/react-query';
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
import { useAuth } from '@/hooks/use-auth';
import { Star, ClipboardCheck, Video, Calendar, ArrowRight } from 'lucide-react';

export default function EvaluationsPage() {
  const { isInterviewer, isAdmin } = useAuth();

  const { data: pendingEvaluations, isLoading } = useQuery<any[]>({
    queryKey: ['pending-evaluations'],
    queryFn: async () => {
      // Logic: Mock or real endpoint for assigned interviews
      // For now, returning empty/mock to show the structure
      return []; 
    },
    enabled: isInterviewer || isAdmin
  });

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
                <TableRow><TableCell colSpan={4} className="text-center py-12 opacity-40">Đang tải...</TableCell></TableRow>
              ) : pendingEvaluations?.length === 0 ? (
                <TableRow>
                   <TableCell colSpan={4} className="text-center py-20">
                      <ClipboardCheck className="w-12 h-12 text-[#1C1C1C]/10 mx-auto mb-4" />
                      <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Không có đánh giá chờ xử lý</p>
                      <p className="text-[10px] text-[#1C1C1C]/20 mt-1">Lịch phỏng vấn của bạn hiện đã hoàn thành Scorecard.</p>
                   </TableCell>
                </TableRow>
              ) : (
                pendingEvaluations?.map((item) => (
                  <TableRow key={item.id} className="border-b border-[#1C1C1C]/5">
                    <TableCell className="py-5 px-6">
                       <p className="text-sm font-bold text-[#1C1C1C]">{item.applicantName}</p>
                       <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase mt-1">{item.jobTitle}</p>
                    </TableCell>
                    <TableCell>
                       <div className="flex items-center gap-2 text-xs text-[#1C1C1C]/60">
                          <Clock className="w-3.5 h-3.5 opacity-40" />
                          <span>{new Date(item.date).toLocaleDateString()}</span>
                       </div>
                    </TableCell>
                    <TableCell>
                       <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Pending Evaluation</Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <Button size="sm" className="bg-[#1C1C1C] text-white rounded-lg text-[10px] font-bold gap-2">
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
              <p className="text-[10px] opacity-40 mt-1">Tuần này bạn đã thực hiện 5 buổi phỏng vấn chất lượng cao.</p>
           </div>
        </div>
      </div>
    </div>
  );
}

function Clock(props: any) {
  return (
    <svg 
      {...props} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}
