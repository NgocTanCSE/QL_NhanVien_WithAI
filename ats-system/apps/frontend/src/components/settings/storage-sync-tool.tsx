'use client';

import { useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { RefreshCw, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

export function StorageSyncTool() {
  const [syncResult, setSyncResult] = useState<any>(null);

  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/storage/admin/sync');
      return res.data;
    },
    onSuccess: (data) => {
      setSyncResult(data);
      toast.success('Đã hoàn thành đồng bộ hóa tệp tin');
    },
    onError: () => toast.error('Lỗi khi đồng bộ hóa')
  });

  return (
    <div className="bg-white rounded-[32px] border border-[#1C1C1C]/5 p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-[#1C1C1C]">Công cụ Đồng bộ CV</h3>
          <p className="text-[10px] font-bold text-[#1C1C1C]/40 mt-1 uppercase tracking-widest leading-relaxed">
            Sửa lỗi định dạng PDF trên Cloudinary & di chuyển tệp cục bộ
          </p>
        </div>
        <Button 
          onClick={() => syncMutation.mutate()}
          disabled={syncMutation.isPending}
          className="h-12 px-8 bg-[#1C1C1C] hover:bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-3 transition-all active:scale-95"
        >
          {syncMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Bắt đầu đồng bộ
        </Button>
      </div>

      {syncResult && (
        <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100 animate-in slide-in-from-top-4 duration-500">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
             <div className="space-y-1">
                <p className="text-[9px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Đã kiểm tra</p>
                <p className="text-xl font-black">{syncResult.totalScanned}</p>
             </div>
             <div className="space-y-1">
                <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest">Đã sửa link Cloudinary</p>
                <p className="text-xl font-black text-emerald-600">{syncResult.repairedCloudinary}</p>
             </div>
             <div className="space-y-1">
                <p className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest">Đã đẩy lên Cloud</p>
                <p className="text-xl font-black text-indigo-600">{syncResult.migratedToCloud}</p>
             </div>
             <div className="space-y-1">
                <p className="text-[9px] font-bold text-rose-500 uppercase tracking-widest">Lỗi / Không tìm thấy</p>
                <p className="text-xl font-black text-rose-600">{syncResult.failed}</p>
             </div>
          </div>
          <div className="mt-6 pt-4 border-t border-gray-200 flex items-center gap-2 text-[10px] font-bold text-[#1C1C1C]/40 italic">
             <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Hoàn tất: Hệ thống hiện đã sử dụng PDF chuẩn.
          </div>
        </div>
      )}
    </div>
  );
}
