'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  CalendarCheck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search,
  User,
  MoreVertical,
  Calendar,
  Loader2,
  Inbox
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export default function HRLeavesPage() {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>('PENDING');

  const { data: leaves, isLoading } = useQuery<any[]>({
    queryKey: ['admin-leaves', filterStatus],
    queryFn: async () => {
      const res = await api.get('/leaves/all', { params: { status: filterStatus || undefined } });
      return res.data;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string, status: string }) => 
      api.put(`/leaves/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-leaves'] });
      toast.success('Đã cập nhật trạng thái đơn nghỉ phép');
    },
    onError: () => toast.error('Lỗi khi cập nhật trạng thái')
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING': return <Badge className="bg-amber-500/10 text-amber-600 border-none rounded-lg text-[9px] font-black uppercase px-2 py-0.5 tracking-widest">Đang chờ</Badge>;
      case 'APPROVED': return <Badge className="bg-emerald-500/10 text-emerald-600 border-none rounded-lg text-[9px] font-black uppercase px-2 py-0.5 tracking-widest">Đã duyệt</Badge>;
      case 'REJECTED': return <Badge className="bg-rose-500/10 text-rose-600 border-none rounded-lg text-[9px] font-black uppercase px-2 py-0.5 tracking-widest">Từ chối</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const calculateDays = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    const diff = Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return diff;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black tracking-tight flex items-center gap-3">
            <CalendarCheck className="w-5 h-5" /> Duyệt Nghỉ phép
          </h2>
          <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Phê duyệt đơn xin nghỉ từ nhân viên</p>
        </div>
        <div className="flex bg-white p-1 rounded-xl border border-[#1C1C1C]/5 gap-1 shadow-sm">
          <Button 
            onClick={() => setFilterStatus('PENDING')}
            className={cn(
              "h-9 px-4 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
              filterStatus === 'PENDING' ? "bg-[#1C1C1C] text-white shadow-lg" : "bg-transparent text-[#1C1C1C]/40 hover:bg-gray-50"
            )}
          >
            Chờ duyệt
          </Button>
          <Button 
            onClick={() => setFilterStatus('APPROVED')}
            className={cn(
              "h-9 px-4 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
              filterStatus === 'APPROVED' ? "bg-[#1C1C1C] text-white shadow-lg" : "bg-transparent text-[#1C1C1C]/40 hover:bg-gray-50"
            )}
          >
            Đã duyệt
          </Button>
          <Button 
            onClick={() => setFilterStatus('REJECTED')}
            className={cn(
              "h-9 px-4 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all",
              filterStatus === 'REJECTED' ? "bg-[#1C1C1C] text-white shadow-lg" : "bg-transparent text-[#1C1C1C]/40 hover:bg-gray-50"
            )}
          >
            Đã từ chối
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          <div className="py-20 text-center bg-white rounded-[32px] border border-[#1C1C1C]/5 shadow-sm">
            <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#1C1C1C]/20" />
            <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mt-4">Đang tải yêu cầu...</p>
          </div>
        ) : (!leaves || leaves.length === 0) ? (
          <div className="py-20 text-center bg-white rounded-[32px] border border-[#1C1C1C]/5 shadow-sm">
             <Inbox className="w-10 h-10 mx-auto text-[#1C1C1C]/10 mb-4" />
             <p className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">Không có đơn nghỉ phép nào trong mục này</p>
          </div>
        ) : leaves.map((leave) => (
          <div key={leave.id} className="bg-white rounded-[24px] border border-[#1C1C1C]/5 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-8 group hover:shadow-xl hover:shadow-indigo-500/5 transition-all">
            <div className="flex items-start gap-6">
              <div className="w-12 h-12 rounded-[18px] bg-[#E5ECF6] flex items-center justify-center shrink-0">
                <User className="w-6 h-6 text-[#1C1C1C]/30" />
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                   <h3 className="text-sm font-black text-[#1C1C1C]">{leave.user?.fullName}</h3>
                   <Badge variant="outline" className="text-[8px] font-bold px-1.5 py-0 border-[#1C1C1C]/10 text-[#1C1C1C]/60 uppercase tracking-widest">{leave.type}</Badge>
                   {getStatusBadge(leave.status)}
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-bold text-[#1C1C1C]/50 italic">
                   <div className="flex items-center gap-2">
                     <Calendar className="w-3.5 h-3.5" />
                     {new Date(leave.startDate).toLocaleDateString('vi-VN')} - {new Date(leave.endDate).toLocaleDateString('vi-VN')}
                   </div>
                   <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" />
                      {calculateDays(leave.startDate, leave.endDate)} ngày
                   </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 text-[11px] font-medium leading-relaxed max-w-md">
                   "{leave.reason}"
                </div>
              </div>
            </div>

            {leave.status === 'PENDING' && (
              <div className="flex items-center gap-2 shrink-0 md:pl-8 md:border-l border-[#1C1C1C]/5">
                <Button 
                  onClick={() => updateStatusMutation.mutate({ id: leave.id, status: 'APPROVED' })}
                  disabled={updateStatusMutation.isPending}
                  className="h-11 px-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                >
                  {updateStatusMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  Duyệt đơn
                </Button>
                <Button 
                   onClick={() => updateStatusMutation.mutate({ id: leave.id, status: 'REJECTED' })}
                   disabled={updateStatusMutation.isPending}
                   variant="ghost" 
                   className="h-11 px-6 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Từ chối
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
