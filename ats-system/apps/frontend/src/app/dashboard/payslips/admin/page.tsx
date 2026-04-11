'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CircleDollarSign, Calendar, Calculator, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function PayrollAdminPage() {
  const queryClient = useQueryClient();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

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
    mutationFn: (data: { month: number; year: number }) => 
      api.post('/payslips/generate-monthly', data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-payslips'] });
      toast.success('Thành công!', { 
        description: res.data.message || 'Hệ thống đã tự động tính toán lương và tạo phiếu dự thảo.' 
      });
    },
    onError: () => {
      toast.error('Lỗi!', { description: 'Không thể tính lương vào lúc này.' });
    }
  });

  const handleGenerate = () => {
    if (window.confirm(`Bạn có chắc muốn chốt lương cho tháng ${selectedMonth}/${selectedYear}?`)) {
      generateMutation.mutate({ month: selectedMonth, year: selectedYear });
    }
  };

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const years = [2024, 2025, 2026];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1C1C]">Quản lý Lương & Phiếu lương</h1>
          <p className="text-sm text-[#1C1C1C]/40 font-medium">Đối soát và chốt lương hàng tháng cho nhân sự.</p>
        </div>
        <div className="flex gap-2">
           <select 
             className="h-10 rounded-xl bg-white border border-[#1C1C1C]/5 text-xs font-bold px-4 outline-none"
             value={selectedMonth}
             onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
           >
             {months.map(m => <option key={m} value={m}>Tháng {m}</option>)}
           </select>
           <select 
             className="h-10 rounded-xl bg-white border border-[#1C1C1C]/5 text-xs font-bold px-4 outline-none"
             value={selectedYear}
             onChange={(e) => setSelectedYear(parseInt(e.target.value))}
           >
             {years.map(y => <option key={y} value={y}>Năm {y}</option>)}
           </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm rounded-[24px] bg-[#E3F5FF]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-[#1C1C1C]/40">Tổng quỹ lương</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#1C1C1C]">
              {payslips?.reduce((acc, curr) => acc + Number(curr.netSalary), 0).toLocaleString('vi-VN')} đ
            </div>
            <p className="text-[10px] text-[#1C1C1C]/60 mt-1 font-bold">Dự thảo cho {payslips?.length || 0} nhân sự</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-[24px] bg-white border border-[#1C1C1C]/5 flex flex-col justify-center items-center p-6 text-center">
            <Calculator className="w-8 h-8 text-[#1C1C1C]/20 mb-3" />
            <h4 className="text-sm font-bold">Quy tắc tính lương</h4>
            <p className="text-[10px] text-[#1C1C1C]/40 mt-1 leading-relaxed">
              Lương = Base + Thưởng - Nghỉ không lương.<br/>
              Công chuẩn: 26 ngày/tháng.
            </p>
        </Card>

        <Button 
          className="h-full rounded-[24px] bg-[#1C1C1C] text-white flex flex-col items-center justify-center gap-2 hover:bg-[#1C1C1C]/90 shadow-lg shadow-[#1C1C1C]/20 grayscale hover:grayscale-0 transition-all"
          onClick={handleGenerate}
          disabled={generateMutation.isPending}
        >
          {generateMutation.isPending ? <Calculator className="w-8 h-8 animate-spin" /> : <Calculator className="w-8 h-8" />}
          <span className="font-bold text-sm">Chốt Lương {selectedMonth}/{selectedYear}</span>
          <span className="text-[10px] opacity-60">System Payroll Engine</span>
        </Button>
      </div>

      <div className="bg-white rounded-[24px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1C1C1C]/5 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">
              <th className="px-6 py-4">Nhân viên</th>
              <th className="px-6 py-4">Lương cơ bản</th>
              <th className="px-6 py-4">Khấu trừ (Nghi không lương)</th>
              <th className="px-6 py-4">Thực nhận</th>
              <th className="px-6 py-4">Trạng thái</th>
              <th className="px-6 py-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C1C1C]/5">
            {isLoading ? (
              <tr><td colSpan={6} className="px-6 py-20 text-center text-xs font-bold opacity-20 uppercase">Đang tải dữ liệu...</td></tr>
            ) : payslips?.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-20 text-center text-xs font-bold opacity-20 uppercase">Chưa có dữ liệu lương tháng này. Hãy nhấn nút "Chốt lương".</td></tr>
            ) : (
              payslips?.map((slip) => (
                <tr key={slip.id} className="hover:bg-[#F7F9FB] transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-bold text-sm">{slip.user?.fullName}</div>
                    <div className="text-[10px] text-[#1C1C1C]/40 font-bold">{slip.user?.email}</div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">{Number(slip.baseSalary).toLocaleString('vi-VN')} đ</td>
                  <td className="px-6 py-4 text-sm font-medium text-red-500">-{Number(slip.deductions).toLocaleString('vi-VN')} đ</td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-bold text-[#1C1C1C]">{Number(slip.netSalary).toLocaleString('vi-VN')} đ</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      slip.status === 'PAID' ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                    )}>
                      {slip.status === 'PAID' ? 'Đã thanh toán' : 'Dự thảo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="sm" className="h-8 rounded-xl text-xs font-bold text-indigo-500">
                      <Download className="w-4 h-4 mr-2" /> PDF
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
