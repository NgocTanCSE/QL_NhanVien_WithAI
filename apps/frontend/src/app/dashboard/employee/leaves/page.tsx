'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar, Plus, Clock, CheckCircle2, XCircle, Search } from 'lucide-react';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from 'sonner';

export default function LeavesPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    reason: '',
    type: 'ANNUAL'
  });

  const { data: balance, isLoading: balanceLoading } = useQuery<any>({
    queryKey: ['leave-balance'],
    queryFn: async () => {
      const res = await api.get('/leaves/balance');
      return res.data;
    },
  });

  const { data: leaves, isLoading: leavesLoading } = useQuery<any[]>({
    queryKey: ['my-leaves'],
    queryFn: async () => {
      const res = await api.get('/leaves/my-leaves');
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/leaves', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
      toast.success('Đã gửi đơn xin phép thành công!');
      setIsModalOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const statusMap: any = {
    'PENDING': { label: 'Chờ duyệt', color: 'text-orange-600 bg-orange-50', icon: Clock },
    'APPROVED': { label: 'Đã duyệt', color: 'text-green-600 bg-green-50', icon: CheckCircle2 },
    'REJECTED': { label: 'Từ chối', color: 'text-red-600 bg-red-50', icon: XCircle }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Nghỉ phép của tôi</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Quản lý ngày phép và vắng mặt</p>
        </div>
        <Button 
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-6 h-10 font-bold text-[11px] uppercase tracking-widest flex items-center gap-2 shadow-md shadow-indigo-600/20"
        >
          <Plus className="w-4 h-4" /> Đăng ký nghỉ
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white rounded-3xl p-6 border border-[#1C1C1C]/5 shadow-sm relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 z-0" />
           <div className="relative z-10 flex flex-col items-start">
             <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
               <Calendar className="w-5 h-5" />
             </div>
             <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-1">Tổng quỹ phép (Năm)</p>
             <h3 className="text-3xl font-black text-[#1C1C1C]">{balance?.total || 0} <span className="text-sm font-bold text-[#1C1C1C]/40">ngày</span></h3>
           </div>
         </div>

         <div className="bg-white rounded-3xl p-6 border border-[#1C1C1C]/5 shadow-sm relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 z-0" />
           <div className="relative z-10 flex flex-col items-start">
             <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center text-green-600 mb-4">
               <CheckCircle2 className="w-5 h-5" />
             </div>
             <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-1">Số phép còn lại</p>
             <h3 className="text-3xl font-black text-[#1C1C1C]">{balance?.remaining || 0} <span className="text-sm font-bold text-[#1C1C1C]/40">ngày</span></h3>
           </div>
         </div>

         <div className="bg-white rounded-3xl p-6 border border-[#1C1C1C]/5 shadow-sm relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-32 h-32 bg-red-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110 z-0" />
           <div className="relative z-10 flex flex-col items-start">
             <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center text-red-600 mb-4">
               <XCircle className="w-5 h-5" />
             </div>
             <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-1">Đã sử dụng</p>
             <h3 className="text-3xl font-black text-[#1C1C1C]">{balance?.used || 0} <span className="text-sm font-bold text-[#1C1C1C]/40">ngày</span></h3>
           </div>
         </div>
      </div>

      <div className="bg-white rounded-[24px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[#1C1C1C]/5">
           <h3 className="font-bold text-sm">Lịch sử xin phép</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1C1C]/5 bg-[#F7F9FB] text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">
                <th className="px-6 py-4">Ngày tạo</th>
                <th className="px-6 py-4">Loại phép</th>
                <th className="px-6 py-4">Thời gian</th>
                <th className="px-6 py-4">Lý do</th>
                <th className="px-6 py-4">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {leavesLoading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm font-bold tracking-widest uppercase">Đang tải...</td></tr>
              ) : leaves?.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm font-bold tracking-widest uppercase">Bạn chưa có đơn xin phép nào.</td></tr>
              ) : (
                leaves?.map((leave) => {
                  const statusInfo = statusMap[leave.status];
                  const Icon = statusInfo.icon;
                  return (
                    <tr key={leave.id} className="hover:bg-[#F7F9FB] transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-xs font-bold text-[#1C1C1C]">{new Date(leave.createdAt).toLocaleDateString('vi-VN')}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] font-bold uppercase tracking-widest bg-[#1C1C1C]/5 px-2 py-1 rounded-md">
                          {leave.type === 'ANNUAL' ? 'Phép năm' : leave.type === 'SICK' ? 'Nghỉ ốm' : 'Nghỉ không lương'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-semibold text-[#1C1C1C]/80">
                          Từ: {new Date(leave.startDate).toLocaleDateString('vi-VN')}
                        </div>
                        <div className="text-xs font-semibold text-[#1C1C1C]/80 mt-1">
                          Đến: {new Date(leave.endDate).toLocaleDateString('vi-VN')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-medium text-[#1C1C1C]/60 truncate max-w-[200px]">{leave.reason}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest ${statusInfo.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                          {statusInfo.label}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-[24px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-lg">Đăng ký nghỉ phép</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Từ ngày</Label>
                  <Input id="startDate" type="date" required value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">Đến ngày</Label>
                  <Input id="endDate" type="date" required value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Loại phép</Label>
                <select id="type" className="flex h-10 w-full border border-input rounded-md px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}>
                  <option value="ANNUAL">Phép năm lưu lương (Còn {balance?.remaining || 0} ngày)</option>
                  <option value="SICK">Nghỉ ốm (Cần giấy tờ)</option>
                  <option value="UNPAID">Nghỉ không lương</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Lý do</Label>
                <textarea id="reason" required className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500" value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl uppercase tracking-widest text-[11px] font-bold">
                {createMutation.isPending ? 'Đang gửi...' : 'Gửi đơn cho HR'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
