'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { 
  Briefcase, 
  Users, 
  TrendingUp, 
  ShieldCheck, 
  Activity, 
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

const COLORS = ['#1C1C1C', '#E5ECF6', '#949494', '#E3F5FF', '#FFD384'];

export default function AdminDashboardPage() {
  const { data: sysStats, isLoading, error } = useQuery({
    queryKey: ['system-stats'],
    queryFn: async () => {
      const res = await api.get('/reports/system-stats');
      return res.data;
    },
  });

  if (isLoading) return <LoadingSkeleton type="stat" />;

  if (error) return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#1C1C1C]">Quản Trị Hệ Thống</h2>
        <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Thông số vận hành & Quản lý người dùng</p>
      </div>
      <div className="bg-red-50 border border-red-200 rounded-[16px] p-6 text-center">
        <p className="text-sm font-bold text-red-600">Không thể tải dữ liệu hệ thống</p>
        <p className="text-xs text-red-500 mt-1">Vui lòng thử lại sau hoặc liên hệ quản trị viên.</p>
      </div>
    </div>
  );

  const counts = sysStats?.counts || { jobs: 0, applications: 0, candidates: 0, interviews: 0 };
  const health = sysStats?.systemHealth || { uptime: 0, memoryUsage: 0, dbStatus: 'UNKNOWN' };

  const cards = [
    { title: 'Tổng Người dùng', value: sysStats?.roleDistribution.reduce((acc: any, curr: any) => acc + curr.count, 0) || 0, trend: 'Hệ thống', icon: Users, color: 'text-blue-500' },
    { title: 'Tin Tuyển dụng', value: counts.jobs, trend: 'Toàn sàn', icon: Briefcase, color: 'text-emerald-500' },
    { title: 'Hồ sơ Ứng tuyển', value: counts.applications, trend: 'Tất cả', icon: TrendingUp, color: 'text-amber-500' },
    { title: 'ID Database', value: counts.candidates, trend: 'Sẵn sàng', icon: Activity, color: 'text-purple-500' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-[#1C1C1C]">Quản Trị Hệ Thống</h2>
        <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Thông số vận hành & Quản lý người dùng</p>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 border border-[#1C1C1C]/5 shadow-sm hover:shadow-md transition-all">
             <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">{card.title}</p>
                <card.icon className={cn("w-4 h-4", card.color)} />
             </div>
             <div className="flex items-end justify-between">
                <h3 className="text-2xl font-black">{card.value}</h3>
                <div className="text-[10px] font-bold text-[#1C1C1C]/20">{card.trend}</div>
             </div>
          </div>
        ))}
      </div>

      {/* System Health & User Dist Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Role Distribution */}
        <div className="bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm">
           <h3 className="text-sm font-bold mb-8">Phân bổ Quyền hạn</h3>
           <div className="flex items-center justify-between">
              <div className="h-[200px] w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie
                       data={sysStats?.roleDistribution.map((r: any) => ({ name: r.role, value: r.count })) || []}
                       cx="50%"
                       cy="50%"
                       innerRadius={60}
                       outerRadius={80}
                       paddingAngle={5}
                       dataKey="value"
                     >
                       {(sysStats?.roleDistribution || []).map((entry: any, index: number) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                       ))}
                     </Pie>
                     <Tooltip />
                   </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-1/2 space-y-4">
                 {(sysStats?.roleDistribution || []).map((entry: any, index: number) => (
                   <div key={index} className="flex items-center justify-between text-xs font-bold">
                      <div className="flex items-center gap-2">
                         <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                         <span className="text-[#1C1C1C]/60">{entry.role}</span>
                      </div>
                      <span>{entry.count}</span>
                   </div>
                 ))}
              </div>
           </div>
        </div>

        {/* System Health Stats */}
        <div className="bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm">
           <h3 className="text-sm font-bold mb-8">Trạng thái Server</h3>
           <div className="space-y-6">
              <div className="flex items-center justify-between group">
                 <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#1C1C1C]/60 capitalize italic">Database</span>
                    <span className="text-xs font-black text-emerald-500">{health.dbStatus}</span>
                 </div>
                 <ShieldCheck className="w-8 h-8 text-emerald-500 opacity-20" />
              </div>
              <div className="h-[1px] bg-[#1C1C1C]/5 w-full" />
              <div className="flex items-center justify-between">
                 <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#1C1C1C]/60 capitalize italic">Uptime</span>
                    <span className="text-xs font-black">{Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m</span>
                 </div>
                 <Activity className="w-8 h-8 text-blue-500 opacity-20" />
              </div>
              <div className="h-[1px] bg-[#1C1C1C]/5 w-full" />
              <div className="flex items-center justify-between">
                 <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#1C1C1C]/60 capitalize italic">Memory Usage</span>
                    <span className="text-xs font-black">{Math.round(health.memoryUsage / 1024 / 1024)} MB</span>
                 </div>
                 <TrendingUp className="w-8 h-8 text-purple-500 opacity-20" />
              </div>
           </div>
        </div>

        {/* Latest System Users */}
        <div className="bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm overflow-hidden">
           <h3 className="text-sm font-bold mb-6">Thành viên mới nhất</h3>
           <div className="space-y-4">
              {sysStats?.latestUsers.map((user: any) => (
                <div key={user.id} className="flex items-center justify-between py-2 border-b border-[#1C1C1C]/5 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#1C1C1C]/5 flex items-center justify-center text-[10px] font-bold">
                       {user.email.charAt(0).toUpperCase()}
                    </div>
                    <div>
                       <div className="text-[11px] font-bold truncate max-w-[120px]">{user.email}</div>
                       <div className="text-[9px] font-bold text-[#1C1C1C]/40 uppercase tracking-tighter">{user.role}</div>
                    </div>
                  </div>
                  <div className="text-[9px] text-[#1C1C1C]/30 font-bold italic">
                    {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                  </div>
                </div>
              ))}
              <Link href="/dashboard/users" className="block w-full mt-4 py-3 bg-[#F7F9FB] rounded-xl text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors text-center">
                 Tất cả người dùng
              </Link>
           </div>
        </div>
      </div>
    </div>
  );
}
