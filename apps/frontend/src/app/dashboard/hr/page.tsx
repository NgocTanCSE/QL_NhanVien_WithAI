'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { 
  Briefcase, 
  FileText, 
  CalendarCheck, 
  UserCheck, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight,
  Sparkles,
  Users,
  Receipt,
  Upload,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const COLORS = ['#1C1C1C', '#E5ECF6', '#949494', '#E3F5FF', '#FFD384', '#BAEDBD'];

export default function HRDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const res = await api.get('/reports/dashboard');
      return res.data;
    },
  });

  const { data: recentApps, refetch: refetchApps } = useQuery({
    queryKey: ['recent-applications'],
    queryFn: async () => {
      const res = await api.get('/applications', { params: { status: 'NEW' } });
      return res.data.slice(0, 5); // Lấy 5 hồ sơ mới nhất
    },
  });

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await api.put(`/applications/${id}/status`, { status });
      toast.success('Cập nhật trạng thái thành công');
      refetchApps();
    } catch (err) {
      toast.error('Lỗi khi cập nhật trạng thái');
    }
  };

  const handleExportCsv = () => {
    if (!recentApps || recentApps.length === 0) {
      toast.error('Không có dữ liệu để xuất CSV');
      return;
    }
    const headers = ['Tên Ứng viên', 'Email', 'Vị trí', 'AI Match %'];
    const rows = recentApps.map((app: any) => [
      app.candidate.fullName,
      app.candidate.email,
      app.job.title,
      `${app.aiMatchingScore}%`,
    ]);
    const csvContent = [headers, ...rows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'recent_applications.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Đã tải file CSV');
  };

  const [jobForm, setJobForm] = useState({ title: '', department: '', salaryMin: '', salaryMax: '', description: '', headcount: '1', deadline: '' });
  const [isJobDialogOpen, setIsJobDialogOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({ cvText: '', jobDescription: '' });
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/jobs', {
        title: jobForm.title,
        department: jobForm.department,
        salaryMin: jobForm.salaryMin ? Number(jobForm.salaryMin) : null,
        salaryMax: jobForm.salaryMax ? Number(jobForm.salaryMax) : null,
        description: jobForm.description,
        headcount: Number(jobForm.headcount || 1),
        deadline: jobForm.deadline || null,
        status: 'OPEN',
      });
      toast.success('Đã đăng tin tuyển dụng mới');
      setIsJobDialogOpen(false);
      setJobForm({ title: '', department: '', salaryMin: '', salaryMax: '', description: '', headcount: '1', deadline: '' });
    } catch (err) {
      toast.error('Lỗi khi tạo tin tuyển dụng');
    }
  };

  const handleCreateBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkForm.cvText.trim() || !bulkForm.jobDescription.trim()) {
      toast.error('Vui lòng nhập đầy đủ nội dung CV và mô tả công việc');
      return;
    }
    setBulkLoading(true);
    try {
      await api.post('/ai/bulk-cv', {
        jobs: [{ cvText: bulkForm.cvText, jobDescription: bulkForm.jobDescription }]
      });
      toast.success('Đã gửi phân tích CV thành công');
      setIsBulkDialogOpen(false);
      setBulkForm({ cvText: '', jobDescription: '' });
    } catch (err) {
      toast.error('Lỗi khi gửi phân tích CV');
    } finally {
      setBulkLoading(false);
    }
  };

  const hrMetrics = [
    { title: 'Tin Tuyển Dụng', value: stats?.totalJobs || 0, trend: 'Active', up: true },
    { title: 'Hồ Sơ Mới', value: (stats?.statusDist?.find((s: any) => s.name === 'NEW')?.value) || 0, trend: '+24 today', up: true },
    { title: 'Phỏng Vấn Sắp Tới', value: stats?.pendingInterviews || 0, trend: 'In 7 days', up: true },
    { title: 'Tổng Nhân Viên', value: stats?.totalUsers || 0, trend: 'System', up: true },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex items-center justify-between">
         <h2 className="text-xl font-black tracking-tight">Workspace Nhân Sự</h2>
         <Dialog open={isJobDialogOpen} onOpenChange={setIsJobDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl h-10 px-4 text-xs font-bold uppercase tracking-widest transition-all">
                <Plus className="w-4 h-4 mr-2" /> Tạo tin tuyển dụng
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] bg-white rounded-[24px] border-none shadow-2xl">
              <form onSubmit={handleCreateJob}>
                <DialogHeader>
                  <DialogTitle className="text-xl font-black">Tạo tin tuyển dụng mới</DialogTitle>
                  <DialogDescription className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">
                    Nhập thông tin chi tiết cho vị trí cần tuyển
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Tiêu đề công việc</Label>
                    <Input 
                      placeholder="VD: Senior React Developer" 
                      value={jobForm.title}
                      onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                      required
                      className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Bộ phận</Label>
                      <Input 
                        placeholder="VD: Engineering" 
                        value={jobForm.department}
                        onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
                        required
                        className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                       <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Lương Min ($)</Label>
                          <Input 
                            type="number" 
                            placeholder="1500" 
                            value={jobForm.salaryMin}
                            onChange={(e) => setJobForm({ ...jobForm, salaryMin: e.target.value })}
                            className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm"
                          />
                       </div>
                       <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Lương Max ($)</Label>
                          <Input 
                            type="number" 
                            placeholder="3000" 
                            value={jobForm.salaryMax}
                            onChange={(e) => setJobForm({ ...jobForm, salaryMax: e.target.value })}
                            className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm"
                          />
                       </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Số lượng tuyển</Label>
                      <Input 
                        type="number" 
                        placeholder="1" 
                        value={jobForm.headcount}
                        onChange={(e) => setJobForm({ ...jobForm, headcount: e.target.value })}
                        required
                        min="1"
                        className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Hạn chót</Label>
                      <Input 
                        type="date" 
                        value={jobForm.deadline}
                        onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })}
                        className="h-11 bg-[#F7F9FB] border-none rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Mô tả công việc</Label>
                    <Textarea 
                      placeholder="Mô tả các yêu cầu và quyền lợi..." 
                      value={jobForm.description}
                      onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                      required
                      className="min-h-[120px] bg-[#F7F9FB] border-none rounded-xl text-sm"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="w-full h-12 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl font-bold text-xs uppercase tracking-widest">
                    Đăng tin tuyển dụng
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          {/* Bulk CV Dialog */}
          <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
            <DialogTrigger asChild>
              <Button className="ml-2 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl h-10 px-4 text-xs font-bold uppercase tracking-widest transition-all">
                <Upload className="w-4 h-4 mr-2" /> Phân tích CV
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] bg-white rounded-[24px] border-none shadow-2xl">
              <form onSubmit={handleCreateBulk}>
                <DialogHeader>
                  <DialogTitle className="text-xl font-black">Phân tích CV bằng AI</DialogTitle>
                  <DialogDescription className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">
                    Nhập nội dung CV và mô tả công việc để AI phân tích
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Nội dung CV</Label>
                    <Textarea
                      placeholder="Dán nội dung CV vào đây..."
                      value={bulkForm.cvText}
                      onChange={(e) => setBulkForm({ ...bulkForm, cvText: e.target.value })}
                      rows={6}
                      className="min-h-[150px] bg-[#F7F9FB] border-none rounded-xl text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Mô tả công việc (JD)</Label>
                    <Textarea
                      placeholder="Dán mô tả công việc vào đây..."
                      value={bulkForm.jobDescription}
                      onChange={(e) => setBulkForm({ ...bulkForm, jobDescription: e.target.value })}
                      rows={4}
                      className="min-h-[100px] bg-[#F7F9FB] border-none rounded-xl text-sm"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={bulkLoading} className="w-full h-12 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl font-bold text-xs uppercase tracking-widest">
                    {bulkLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    {bulkLoading ? 'Đang phân tích...' : 'Phân tích CV'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
       </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {hrMetrics.map((m, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 border border-[#1C1C1C]/5 shadow-sm hover:shadow-md transition-all">
             <p className="text-xs font-bold text-[#1C1C1C] mb-2 uppercase tracking-widest opacity-40">{m.title}</p>
             <div className="flex items-end justify-between">
                <h3 className="text-2xl font-black">{isLoading ? '...' : m.value}</h3>
                <div className={cn(
                  "flex items-center text-[10px] font-bold",
                  m.up ? "text-emerald-500" : "text-rose-500"
                )}>
                  {m.trend}
                  {m.up ? <ArrowUpRight className="w-3 h-3 ml-0.5" /> : <ArrowDownRight className="w-3 h-3 ml-0.5" />}
                </div>
             </div>
          </div>
        ))}
      </div>

      {/* HRIS Navigation Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <Link href="/dashboard/users" className="group p-8 bg-white rounded-[32px] border border-[#1C1C1C]/5 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-[20px] bg-indigo-50 flex items-center justify-center text-indigo-600 mb-6 group-hover:scale-110 transition-transform">
               <Users className="w-7 h-7" />
            </div>
            <h4 className="font-black text-sm uppercase tracking-widest mb-2">QUẢN LÝ NHÂN SỰ</h4>
            <p className="text-[10px] font-bold text-[#1C1C1C]/40">Danh sách nhân viên, hồ sơ & lương</p>
         </Link>
         <Link href="/dashboard/hr/leaves" className="group p-8 bg-white rounded-[32px] border border-[#1C1C1C]/5 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5 transition-all flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-[20px] bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform">
               <CalendarCheck className="w-7 h-7" />
            </div>
            <h4 className="font-black text-sm uppercase tracking-widest mb-2">DUYỆT NGHỈ PHÉP</h4>
            <p className="text-[10px] font-bold text-[#1C1C1C]/40">Xem và phê duyệt đơn từ nhân viên</p>
         </Link>
         <Link href="/dashboard/hr/payslips" className="group p-8 bg-white rounded-[32px] border border-[#1C1C1C]/5 shadow-sm hover:shadow-xl hover:shadow-amber-500/5 transition-all flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-[20px] bg-amber-50 flex items-center justify-center text-amber-600 mb-6 group-hover:scale-110 transition-transform">
               <Receipt className="w-7 h-7" />
            </div>
            <h4 className="font-black text-sm uppercase tracking-widest mb-2">QUẢN LÝ LƯƠNG</h4>
            <p className="text-[10px] font-bold text-[#1C1C1C]/40">Chốt lương và theo dõi chi phí</p>
         </Link>
      </div>

      {/* Pipeline Analytics Area */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Pipeline Chart */}
        <div className="xl:col-span-2 bg-white rounded-3xl border border-[#1C1C1C]/5 p-8 shadow-sm relative">
           <div className="flex items-center justify-between mb-10">
              <div>
                <h3 className="text-sm font-bold">Phễu Tuyển Dụng (Pipeline)</h3>
                <p className="text-[10px] text-[#1C1C1C]/40 font-bold uppercase tracking-widest mt-1">Chuyển đổi trạng thái ứng viên</p>
              </div>
              <div className="flex gap-2">
                 <Button variant="ghost" size="sm" className="h-8 text-[10px] font-bold bg-[#1C1C1C]/5 rounded-lg">Tháng này</Button>
                 <Button variant="ghost" size="sm" className="h-8 text-[10px] font-bold text-[#1C1C1C]/40">Năm nay</Button>
              </div>
           </div>
           
           <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.statusDist || []}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1C1C1C05" />
                   <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#1C1C1C40' }} 
                   />
                   <Tooltip 
                     cursor={{ fill: 'transparent' }}
                     contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                   />
                   <Bar dataKey="value" radius={[10, 10, 0, 0]} barSize={45}>
                      {(stats?.statusDist || []).map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill="#1C1C1C" />
                      ))}
                   </Bar>
                </BarChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* AI Insight Sidebar */}
        <div className="bg-[#1C1C1C] rounded-3xl p-8 text-white relative shadow-2xl flex flex-col justify-center overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-[80px]" />
           
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">AI Assistant</span>
              </div>
              
              <h3 className="text-xl font-bold leading-tight mb-4">
                {isLoading ? 'Đang tải dữ liệu AI...' : `Tổng quan hệ thống: ${stats?.totalApplications || 0} hồ sơ, ${stats?.pendingInterviews || 0} phỏng vấn sắp tới`}
              </h3>
              
              <p className="text-white/40 text-xs mb-8 leading-relaxed">
                {isLoading ? 'Đang tải...' : `Hệ thống đang quản lý ${stats?.totalJobs || 0} tin tuyển dụng hoạt động. Bạn có thể theo dõi pipeline ở bên dưới.`}
              </p>
             
             <Button 
               asChild
               className="w-full bg-white text-[#1C1C1C] hover:bg-white/90 font-bold rounded-xl h-12 text-[11px] uppercase tracking-widest transition-all hover:scale-[1.02]"
             >
               <Link href="/dashboard/pipeline">Xem danh sách đề xuất</Link>
             </Button>
           </div>
        </div>
      </div>
      {/* Recent Applications Section (Manual Review) */}
      <div className="bg-white rounded-3xl border border-[#1C1C1C]/5 p-8 shadow-sm">
        <div className="flex items-center justify-between mb-8">
           <div>
              <h3 className="text-sm font-bold">Hồ sơ mới chờ duyệt</h3>
              <p className="text-[10px] text-[#1C1C1C]/40 font-bold uppercase tracking-widest mt-1">Duyệt thủ công hoặc xem chi tiết</p>
           </div>
            <Button variant="ghost" size="sm" className="h-8 text-[10px] font-bold text-[#1C1C1C]/40 mr-2" onClick={handleExportCsv}>Xuất CSV</Button>
            <Button variant="ghost" size="sm" className="h-8 text-[10px] font-bold text-[#1C1C1C]/40">Xem tất cả</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-[#1C1C1C]/5">
                <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Ứng viên</th>
                <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Vị trí</th>
                <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 text-center">AI Match</th>
                <th className="pb-4 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {recentApps?.map((app: any) => (
                <tr key={app.id} className="group hover:bg-[#F7F9FB] transition-colors">
                  <td className="py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#E3F5FF] flex items-center justify-center text-[10px] font-bold text-[#1C1C1C]/60">
                        {app.candidate.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-bold">{app.candidate.fullName}</p>
                        <p className="text-[10px] text-[#1C1C1C]/40">{app.candidate.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4">
                    <p className="text-xs font-bold">{app.job.title}</p>
                    <p className="text-[10px] text-[#1C1C1C]/40 opacity-0 group-hover:opacity-100 transition-opacity">Ứng tuyển từ {app.candidate.source}</p>
                  </td>
                  <td className="py-4 text-center">
                    <span className={cn(
                      "inline-flex items-center px-2 py-1 rounded-md text-[10px] font-bold",
                      app.aiMatchingScore > 80 ? "bg-emerald-50 text-emerald-600" : "bg-[#1C1C1C]/5 text-[#1C1C1C]/40"
                    )}>
                      {app.aiMatchingScore}%
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                       <Button 
                         variant="ghost" 
                         size="sm" 
                         className="h-8 w-8 p-0 rounded-lg hover:bg-emerald-50 hover:text-emerald-600"
                         onClick={() => handleUpdateStatus(app.id, 'REVIEWING')}
                       >
                         <UserCheck className="w-4 h-4" />
                       </Button>
                       <Button 
                         variant="ghost" 
                         size="sm" 
                         className="h-8 w-8 p-0 rounded-lg hover:bg-rose-50 hover:text-rose-600"
                         onClick={() => handleUpdateStatus(app.id, 'REJECTED')}
                       >
                         <FileText className="w-4 h-4" />
                       </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {(!recentApps || recentApps.length === 0) && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">
                    Chưa có hồ sơ mới nào cần duyệt
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
