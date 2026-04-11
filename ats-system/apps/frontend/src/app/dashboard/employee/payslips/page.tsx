'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Download, Eye, FileText, Lock } from 'lucide-react';

export default function PayslipsPage() {
  const { data: payslips, isLoading } = useQuery<any[]>({
    queryKey: ['my-payslips'],
    queryFn: async () => {
      const res = await api.get('/payslips/my-payslips');
      return res.data;
    },
  });

  const formatCurrency = (val: string | number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseFloat(val as string));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Phiếu lương điện tử</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Thông tin chi trả lương hàng tháng</p>
        </div>
      </div>

      <div className="bg-white rounded-[24px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[#1C1C1C]/5 bg-[#FAFAFA] flex items-center justify-between">
           <h3 className="font-bold flex items-center gap-2 text-sm text-[#1C1C1C]">
             <Lock className="w-4 h-4 text-[#1C1C1C]/40" /> Dữ liệu được bảo mật cá nhân
           </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1C1C]/5 bg-white text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">
                <th className="px-6 py-4 border-r border-[#1C1C1C]/5">Kỳ lương</th>
                <th className="px-6 py-4 text-right">Lương cơ bản</th>
                <th className="px-6 py-4 text-right">Phụ cấp/Thưởng</th>
                <th className="px-6 py-4 text-right border-r border-[#1C1C1C]/5">Khấu trừ (Bảo hiểm, Thuế)</th>
                <th className="px-6 py-4 text-right text-indigo-600 bg-indigo-50/50">Thực nhận</th>
                <th className="px-6 py-4 text-center">Tùy chọn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm font-bold tracking-widest uppercase">Đang tải biểu phí...</td></tr>
              ) : payslips?.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm font-bold tracking-widest uppercase">Chưa có phiếu lương được phát hành.</td></tr>
              ) : (
                payslips?.map((slip) => (
                  <tr key={slip.id} className="hover:bg-[#F7F9FB] transition-colors">
                    <td className="px-6 py-4 border-r border-[#1C1C1C]/5">
                      <div className="text-sm font-black text-[#1C1C1C]">Tháng {slip.month}/{slip.year}</div>
                      {!slip.isViewed && <span className="inline-block mt-1 bg-red-500 text-white text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-full">Phát hành mới</span>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-xs font-semibold text-[#1C1C1C]/60">{formatCurrency(slip.baseSalary)}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-xs font-semibold text-[#1C1C1C]/60">{formatCurrency(slip.bonus)}</div>
                    </td>
                     <td className="px-6 py-4 text-right border-r border-[#1C1C1C]/5">
                      <div className="text-xs font-semibold text-red-500">-{formatCurrency(slip.deductions)}</div>
                    </td>
                    <td className="px-6 py-4 text-right bg-indigo-50/30">
                      <div className="text-sm font-black text-indigo-600">{formatCurrency(slip.netSalary)}</div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {slip.fileUrl ? (
                          <Button variant="outline" size="sm" className="h-8 text-[10px] uppercase font-bold tracking-widest flex items-center gap-1.5 rounded-xl border-[#1C1C1C]/10" onClick={() => window.open(slip.fileUrl, '_blank')}>
                            <Download className="w-3.5 h-3.5" /> Tải File
                          </Button>
                        ) : (
                          <span className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">Hiển thị thô</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
