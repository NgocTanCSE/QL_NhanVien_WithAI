'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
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
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const res = await api.get('/reports/dashboard');
      return res.data;
    },
  });

  const cards = [
    { title: 'Views', value: '7,265', trend: '+11.01%', up: true },
    { title: 'Visits', value: '3,671', trend: '-0.03%', up: false },
    { title: 'New Users', value: stats?.totalUsers || '0', trend: '+15.03%', up: true },
    { title: 'Active Users', value: '2,318', trend: '+6.01%', up: true },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 border border-[#1C1C1C]/5 shadow-sm hover:shadow-md transition-all">
             <p className="text-xs font-bold text-[#1C1C1C] mb-2">{card.title}</p>
             <div className="flex items-end justify-between">
                <h3 className="text-2xl font-black">{card.value}</h3>
                <div className={cn(
                  "flex items-center text-[10px] font-bold",
                  card.up ? "text-emerald-500" : "text-rose-500"
                )}>
                  {card.trend}
                  {card.up ? <ArrowUpRight className="w-3 h-3 ml-0.5" /> : <ArrowDownRight className="w-3 h-3 ml-0.5" />}
                </div>
             </div>
             {/* Mini line placeholder */}
             <div className="mt-4 h-1 bg-[#1C1C1C]/5 rounded-full overflow-hidden">
                <div className={cn("h-full rounded-full", card.up ? "bg-emerald-400" : "bg-rose-400")} style={{ width: '60%' }} />
             </div>
          </div>
        ))}
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Large Area Chart */}
        <div className="lg:col-span-3 bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm">
           <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-6">
                 <h3 className="text-sm font-bold">Total Users</h3>
                 <div className="flex items-center gap-4 text-[10px] text-[#1C1C1C]/40 font-bold uppercase tracking-widest">
                    <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#1C1C1C]"></span> This year</span>
                    <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#E5ECF6]"></span> Last year</span>
                 </div>
              </div>
           </div>
           
           <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.trendData || []}>
                  <defs>
                    <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1C1C1C" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#1C1C1C" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1C1C1C05" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#1C1C1C40' }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#1C1C1C40' }} 
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="applications" 
                    stroke="#1C1C1C" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorApps)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="interviews" 
                    stroke="#E5ECF6" 
                    strokeWidth={2}
                    fill="transparent" 
                  />
                </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Traffic by Website (Source) */}
        <div className="bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm">
           <h3 className="text-sm font-bold mb-8">Traffic by Website</h3>
           <div className="space-y-6">
              {(stats?.sourceDist || [
                { name: 'Google', value: 3.5 },
                { name: 'YouTube', value: 2.2 },
                { name: 'Instagram', value: 1.8 },
                { name: 'Pinterest', value: 1.2 },
                { name: 'Facebook', value: 0.9 }
              ]).map((source: any, i: number) => (
                <div key={i} className="flex items-center justify-between group">
                   <span className="text-xs font-bold text-[#1C1C1C]/60 group-hover:text-[#1C1C1C] transition-colors">{source.name}</span>
                   <div className="flex items-center gap-3 flex-1 px-4">
                      <div className="h-1 bg-[#1C1C1C]/5 flex-1 rounded-full overflow-hidden">
                         <div className="h-full bg-[#1C1C1C] rounded-full" style={{ width: `${Math.min(100, source.value * 10)}%` }} />
                      </div>
                   </div>
                </div>
              ))}
           </div>
        </div>
      </div>

      {/* Bottom Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Device Distribution (Source Bar Chart) */}
        <div className="bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm">
           <h3 className="text-sm font-bold mb-8">Traffic by Device (Skills)</h3>
           <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.sourceDist || []}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1C1C1C05" />
                   <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#1C1C1C40' }} 
                   />
                   <Tooltip />
                   <Bar dataKey="value" fill="#1C1C1C" radius={[10, 10, 0, 0]} barSize={25} />
                </BarChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Location (Status Distribution) */}
        <div className="bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm">
           <h3 className="text-sm font-bold mb-8">Traffic by Location (Status)</h3>
           <div className="flex items-center justify-between">
              <div className="h-[200px] w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie
                       data={stats?.statusDist || []}
                       cx="50%"
                       cy="50%"
                       innerRadius={60}
                       outerRadius={80}
                       paddingAngle={5}
                       dataKey="value"
                     >
                       {(stats?.statusDist || []).map((entry: any, index: number) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                       ))}
                     </Pie>
                     <Tooltip />
                   </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-1/2 space-y-4">
                 {(stats?.statusDist || []).map((entry: any, index: number) => (
                   <div key={index} className="flex items-center justify-between text-xs font-bold">
                      <div className="flex items-center gap-2">
                         <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                         <span className="text-[#1C1C1C]/60">{entry.name}</span>
                      </div>
                      <span>{entry.value}%</span>
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
