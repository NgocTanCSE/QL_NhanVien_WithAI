'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { History, User, Activity, Clock, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AuditLogsPage() {
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const { data: logs, isLoading } = useQuery<any[]>({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      const res = await api.get('/audit/logs');
      return res.data;
    },
  });

  const filteredLogs = logs?.filter(log => 
    log.action.toLowerCase().includes(search.toLowerCase()) ||
    log.entity.toLowerCase().includes(search.toLowerCase()) ||
    log.user?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1C1C1C]">Lịch sử hệ thống</h1>
          <p className="text-sm text-[#1C1C1C]/40 font-medium">Ghi lại toàn bộ các thao tác quan trọng trên hệ thống.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
            <Input 
              placeholder="Tìm hành động, đối tượng..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-64 pl-10 bg-white border-[#1C1C1C]/5 rounded-xl text-xs"
            />
          </div>
          <Button 
            variant="outline" 
            onClick={() => {
              if (!logs?.length) return;
              const headers = ['ID', 'User', 'Action', 'Entity', 'Entity ID', 'Created At'];
              const rows = logs.map((log: any) => [log.id, log.userId || '', log.action, log.entity, log.entityId, log.createdAt]);
              const csv = [headers, ...rows].map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = 'audit_logs.csv';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }}
            className="h-10 rounded-xl border-[#1C1C1C]/5 bg-white text-xs font-bold uppercase tracking-widest px-4"
          >
            Xuất Báo Cáo
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          <div className="py-20 text-center text-[#1C1C1C]/20 font-bold uppercase tracking-widest text-xs">
            Đang tải dữ liệu lịch sử...
          </div>
        ) : filteredLogs?.length === 0 ? (
          <div className="py-20 text-center text-[#1C1C1C]/20 font-bold uppercase tracking-widest text-xs border-2 border-dashed border-[#1C1C1C]/5 rounded-2xl">
            Chưa có hành động nào được ghi nhận
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLogs?.map((log) => (
              <div key={log.id} className="bg-white p-4 rounded-2xl border border-[#1C1C1C]/5 hover:border-[#1C1C1C]/10 transition-all flex items-center gap-4 group">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm",
                  log.action.includes('UPDATE') ? "bg-amber-50 text-amber-600" :
                  log.action.includes('DELETE') ? "bg-red-50 text-red-600" :
                  "bg-indigo-50 text-indigo-600"
                )}>
                  {log.action.includes('UPDATE') ? <Activity className="w-5 h-5" /> : 
                   log.action.includes('DELETE') ? <Activity className="w-5 h-5" /> :
                   <Clock className="w-5 h-5" />}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#1C1C1C] truncate">{log.action}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-[#1C1C1C]/5 text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]/40">
                      {log.entity}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] font-medium text-[#1C1C1C]/40">
                    <div className="flex items-center gap-1">
                      <User className="w-3 h-3" /> {log.user?.email}
                    </div>
                    <span>•</span>
                    <div>ID đối tượng: {log.entityId.slice(0, 8)}...</div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-[#1C1C1C]/30 group-hover:text-[#1C1C1C] transition-colors">
                    {new Date(log.createdAt).toLocaleString('vi-VN')}
                  </div>
                  <button 
                    onClick={() => setSelectedLog(log)}
                    className="text-[10px] font-bold uppercase tracking-widest text-indigo-500 hover:text-indigo-600 mt-1"
                  >
                    Xem chi tiết
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="sm:max-w-2xl rounded-[32px] border-[#1C1C1C]/5">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-500" /> Chi tiết thao tác
            </DialogTitle>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4 py-4">
               <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-[#F7F9FB] rounded-2xl">
                     <span className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Hành động</span>
                     <div className="text-sm font-bold mt-1 text-indigo-600">{selectedLog.action}</div>
                  </div>
                  <div className="p-4 bg-[#F7F9FB] rounded-2xl">
                     <span className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Đối tượng</span>
                     <div className="text-sm font-bold mt-1">{selectedLog.entity} ({selectedLog.entityId})</div>
                  </div>
               </div>
               
               <div className="p-4 bg-[#F7F9FB] rounded-2xl">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Dữ liệu chi tiết (JSON)</span>
                  <pre className="mt-2 text-[11px] font-mono bg-white p-4 rounded-xl border border-[#1C1C1C]/5 overflow-auto max-h-64">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
               </div>

               <div className="flex items-center gap-3 p-4 border border-[#1C1C1C]/5 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center font-bold text-indigo-600 text-xs">
                     {selectedLog.user?.email.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                     <div className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Thực hiện bởi</div>
                     <div className="text-xs font-bold">{selectedLog.user?.email}</div>
                  </div>
                  <div className="text-right">
                     <div className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Thời gian</div>
                     <div className="text-xs font-bold">{new Date(selectedLog.createdAt).toLocaleString('vi-VN')}</div>
                  </div>
               </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
