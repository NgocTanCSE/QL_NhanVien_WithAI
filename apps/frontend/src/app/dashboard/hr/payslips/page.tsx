'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  Receipt, 
  DollarSign, 
  Download, 
  Filter, 
  Plus, 
  Search,
  CheckCircle2,
  Calendar,
  Loader2,
  MoreVertical,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export default function HRPayslipsPage() {
  const queryClient = useQueryClient();
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  const { data: payslips, isLoading } = useQuery<any[]>({
    queryKey: ['admin-payslips', selectedMonth, selectedYear],
    queryFn: async () => {
      const res = await api.get('/payslips/all', { 
        params: { month: selectedMonth, year: selectedYear } 
      });
      return res.data;
    },
  });

  const generateMutation = useMutation({
    mutationFn: (data: { month: number, year: number }) => 
      api.post('/payslips/generate-monthly', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-payslips'] });
      toast.success(res.data.message || 'Đã chốt lương thành công!');
    },
    onError: () => toast.error('Lỗi khi chốt lương')
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const totals = payslips?.reduce((acc, curr) => ({
    base: acc.base + curr.baseSalary,
    net: acc.net + curr.netSalary,
    count: acc.count + 1,
    paidCount: acc.paidCount + (curr.status === 'PAID' ? 1 : 0),
  }), { base: 0, net: 0, count: 0, paidCount: 0 });

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black tracking-tight flex items-center gap-3">
            <Receipt className="w-5 h-5" /> Quản lý Bảng lương
          </h2>
          <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Chốt lương và theo dõi chi phí nhân sự</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white border border-[#1C1C1C]/5 p-1 px-2 rounded-xl flex items-center gap-2 shadow-sm">
             <Calendar className="w-3.5 h-3.5 text-[#1C1C1C]/20" />
             <select 
               value={selectedMonth} 
               onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
               className="bg-transparent border-none text-[10px] font-black uppercase tracking-widest outline-none py-2"
             >
               {[...Array(12)].map((_, i) => (
                 <option key={i+1} value={i+1}>Tháng {i+1}</option>
               ))}
             </select>
             <div className="h-4 w-px bg-[#1C1C1C]/5 mx-1" />
              <select 
                value={selectedYear} 
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="bg-transparent border-none text-[10px] font-black uppercase tracking-widest outline-none py-2 pr-2"
              >
                {[2026, 2025, 2024, 2023].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
          </div>
          <Button 
            onClick={() => generateMutation.mutate({ month: selectedMonth, year: selectedYear })}
            disabled={generateMutation.isPending}
            className="h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest px-6 shadow-lg shadow-indigo-600/20 gap-2"
          >
            {generateMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Chốt lương tháng {selectedMonth}
          </Button>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-[#1C1C1C] rounded-[32px] p-8 text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
            <p className="text-[10px] font-bold opacity-40 uppercase tracking-widest mb-3">Tổng lương Net đã chốt</p>
            <h3 className="text-2xl font-black">{formatCurrency(totals?.net || 0)}</h3>
            <div className="flex items-center gap-2 mt-4">
               <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
               <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{totals?.count || 0} Nhân viên</span>
            </div>
         </div>
         <div className="bg-white rounded-[32px] border border-[#1C1C1C]/5 p-8 shadow-sm">
            <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-3">Tổng ngân quỹ tháng {selectedMonth}</p>
            <h3 className="text-2xl font-black">{formatCurrency(totals?.base || 0)}</h3>
            <div className="w-full h-1.5 bg-gray-50 rounded-full mt-6 overflow-hidden">
               <div className="w-3/4 h-full bg-[#1C1C1C] rounded-full" />
            </div>
         </div>
          <div className="bg-white rounded-[32px] border border-[#1C1C1C]/5 p-8 shadow-sm">
            <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mb-3">Trạng thái thanh toán</p>
            <div className="flex items-center justify-between">
               <h3 className="text-2xl font-black">{totals?.count ? Math.round((totals.paidCount || 0) / totals.count * 100) : 0}%</h3>
               <Badge className={cn("border-none rounded-lg text-[10px] font-black uppercase tracking-widest",
                 (totals?.paidCount || 0) === (totals?.count || 0) ? "bg-emerald-50 text-emerald-600" : "bg-yellow-50 text-yellow-600"
               )}>
                 {(totals?.paidCount || 0) === (totals?.count || 0) ? 'Hoàn thành' : 'Đang xử lý'}
               </Badge>
            </div>
            <p className="text-[10px] font-bold text-[#1C1C1C]/40 mt-6 italic">{totals?.paidCount || 0}/{totals?.count || 0} Nhân viên đã nhận lương</p>
          </div>
      </div>

      <div className="bg-white rounded-[40px] border border-[#1C1C1C]/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-[#1C1C1C]/5 bg-gray-50/50">
                <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40">Nhân viên</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40">Lương cơ bản</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40">Khấu trừ / Thưởng</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40 font-bold">Lương NET</th>
                <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40">Trạng thái</th>
                <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <Loader2 className="w-7 h-7 animate-spin mx-auto opacity-20" />
                  </td>
                </tr>
              ) : (!payslips || payslips.length === 0) ? (
                <tr>
                   <td colSpan={6} className="py-20 text-center">
                      <p className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">Chưa có dữ liệu lương tháng {selectedMonth}/{selectedYear}</p>
                   </td>
                </tr>
              ) : payslips.map((slip) => (
                <tr key={slip.id} className="group hover:bg-[#F7F9FB] transition-colors">
                  <td className="px-10 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center text-[10px] font-black text-[#1C1C1C]/40">
                        {slip.user?.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-black">{slip.user?.fullName}</p>
                        <p className="text-[10px] font-bold text-[#1C1C1C]/40">ID: {slip.id.slice(0, 8)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <p className="text-xs font-bold">{formatCurrency(slip.baseSalary)}</p>
                  </td>
                  <td className="px-6 py-5">
                    <div className="space-y-1">
                       <p className="text-[10px] font-bold text-rose-500">-{formatCurrency(slip.deductions)}</p>
                       <p className="text-[10px] font-bold text-emerald-500">+{formatCurrency(slip.bonus)}</p>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <p className="text-sm font-black text-[#1C1C1C]">{formatCurrency(slip.netSalary)}</p>
                  </td>
                  <td className="px-6 py-5">
                    <Badge className={cn(
                       "border-none rounded-lg text-[9px] font-black uppercase px-2 py-0.5 tracking-widest",
                       slip.status === 'PAID' ? "bg-emerald-500/10 text-emerald-600" : "bg-gray-100 text-[#1C1C1C]/40"
                    )}>
                      {slip.status === 'PAID' ? 'Đã thanh toán' : 'Bản nháp'}
                    </Badge>
                  </td>
                  <td className="px-10 py-5 text-right">
                    <Button variant="ghost" className="h-9 w-9 p-0 rounded-xl hover:bg-white shadow-sm border border-transparent hover:border-[#1C1C1C]/5">
                       <Download className="w-4 h-4 text-[#1C1C1C]/40" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
