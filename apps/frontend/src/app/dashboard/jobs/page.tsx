'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Edit2, Eye, Trash2, Filter, Loader2, Save, Star, Copy, ExternalLink, Calendar as CalendarIcon } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from 'sonner';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function JobsManagementPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterDept, setFilterDept] = useState<string>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  
  // Form State
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    description: '',
    salaryMin: '',
    salaryMax: '',
    headcount: '1',
    status: 'OPEN',
    deadline: '',
    isFeatured: false
  });

  const { data: jobs, isLoading } = useQuery<any[]>({
    queryKey: ['dashboard-jobs'],
    queryFn: async () => {
      const res = await api.get('/jobs');
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/jobs', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-jobs'] });
      toast.success('Đã đăng tin tuyển dụng mới');
      setIsModalOpen(false);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Có lỗi xảy ra khi đăng tin';
      toast.error(message);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: any }) => api.put(`/jobs/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-jobs'] });
      toast.success('Đã cập nhật tin tuyển dụng');
      setIsModalOpen(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/jobs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-jobs'] });
      toast.success('Đã xóa tin tuyển dụng');
    }
  });

  const handleOpenCreate = () => {
    setEditingJob(null);
    setFormData({ 
      title: '', 
      department: '', 
      description: '', 
      salaryMin: '', 
      salaryMax: '', 
      headcount: '1', 
      status: 'OPEN',
      deadline: '',
      isFeatured: false
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (job: any) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      department: job.department,
      description: job.description,
      salaryMin: job.salaryMin?.toString() || '',
      salaryMax: job.salaryMax?.toString() || '',
      headcount: job.headcount?.toString() || '1',
      status: job.status,
      deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '',
      isFeatured: job.isFeatured || false
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate salary limits
    const maxVal = 999999999999;
    const sMin = formData.salaryMin ? parseFloat(formData.salaryMin) : null;
    const sMax = formData.salaryMax ? parseFloat(formData.salaryMax) : null;

    if ((sMin && sMin > maxVal) || (sMax && sMax > maxVal)) {
      toast.error('Số tiền lương quá lớn. Vui lòng kiểm tra lại (tối đa 999 tỷ)');
      return;
    }

    if (sMin && sMax && sMin > sMax) {
      toast.error('Lương tối thiểu không thể lớn hơn lương tối đa');
      return;
    }

    const payload = {
      ...formData,
      salaryMin: sMin,
      salaryMax: sMax,
      headcount: parseInt(formData.headcount) || 1,
    };

    if (editingJob) {
      updateMutation.mutate({ id: editingJob.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredJobs = jobs?.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(search.toLowerCase()) || 
                         job.department.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'ALL' || job.status === filterStatus;
    const matchesDept = filterDept === 'ALL' || job.department === filterDept;
    return matchesSearch && matchesStatus && matchesDept;
  });

  const departments = Array.from(new Set(jobs?.map(j => j.department) || []));

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Đã sao chép link ứng tuyển');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Quản Lý Tin Tuyển Dụng</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Danh sách vị trí đang tuyển & Lưu trữ</p>
        </div>
        <Button 
          onClick={handleOpenCreate}
          className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-6 h-10 font-bold text-xs uppercase tracking-widest flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Đăng tin mới
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
          <Input 
            placeholder="Tìm kiếm tin tuyển dụng..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-10 bg-white border-[#1C1C1C]/5 rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
           <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-10 rounded-xl border-[#1C1C1C]/5 bg-white text-[#1C1C1C] text-[10px] font-bold uppercase tracking-widest px-3 outline-none focus:ring-1 focus:ring-black/5"
           >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="OPEN">Đang tuyển</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="CLOSED">Đã đóng</option>
           </select>

           <select 
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className="h-10 rounded-xl border-[#1C1C1C]/5 bg-white text-[#1C1C1C] text-[10px] font-bold uppercase tracking-widest px-3 outline-none focus:ring-1 focus:ring-black/5"
           >
              <option value="ALL">Tất cả phòng ban</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
           </select>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1C1C]/5 text-[10px] font-bold uppercase tracking-widest">
                <th className="px-6 py-4">Vị Trí / Phòng Ban</th>
                <th className="px-6 py-4">Link công khai</th>
                <th className="px-6 py-4">Trạng Thái</th>
                <th className="px-6 py-4">Tin nổi bật</th>
                <th className="px-6 py-4">Hạn chót</th>
                <th className="px-6 py-4">Chỉ Tiêu</th>
                <th className="px-6 py-4">Ứng Viên</th>
                <th className="px-6 py-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm">Đang tải dữ liệu...</td>
                </tr>
              ) : filteredJobs?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm">Không tìm thấy tin tuyển dụng nào.</td>
                </tr>
              ) : (
                filteredJobs?.map((job) => (
                  <tr key={job.id} className="hover:bg-[#F7F9FB] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-[#1C1C1C] text-sm">{job.title}</div>
                      <div className="text-xs text-[#1C1C1C]/40 font-medium">{job.department}</div>
                    </td>
                    <td className="px-6 py-4">
                       {job.publicLink ? (
                         <div className="flex items-center gap-2">
                           <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyToClipboard(job.publicLink)}>
                              <Copy className="w-3 h-3" />
                           </Button>
                           <a href={job.publicLink} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline text-[10px] font-bold truncate max-w-[100px]">
                             Xem link
                           </a>
                         </div>
                       ) : <span className="text-[10px] opacity-20 italic">Chưa có link</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className={cn(
                        "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider",
                        job.status === 'OPEN' ? "bg-green-50 text-green-700" : (job.status === 'CLOSED' ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-500")
                      )}>
                         <div className={cn("w-1.5 h-1.5 rounded-full", job.status === 'OPEN' ? "bg-green-500" : "bg-gray-400")} /> 
                         {job.status === 'OPEN' ? 'Đang tuyển' : (job.status === 'CLOSED' ? 'Đã đóng' : 'Bản nháp')}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => updateMutation.mutate({ id: job.id, data: { isFeatured: !job.isFeatured } })}
                        className={cn(
                          "h-8 w-8 rounded-full transition-all",
                          job.isFeatured ? "text-yellow-500 bg-yellow-50" : "text-[#1C1C1C]/10 hover:text-yellow-500 hover:bg-yellow-50/50"
                        )}
                      >
                        <Star className={cn("w-4 h-4", job.isFeatured ? "fill-yellow-500" : "")} />
                      </Button>
                    </td>
                    <td className="px-6 py-4">
                       <span className={cn("text-[10px] font-bold", job.deadline && new Date(job.deadline) < new Date() ? "text-red-500" : "text-[#1C1C1C]/40")}>
                         {job.deadline ? new Date(job.deadline).toLocaleDateString('vi-VN') : '---'}
                       </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#1C1C1C]">
                            {job.hiredCount || 0}/{job.headcount}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1C1C1C]">{job._count?.applications || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => window.open(`/jobs/${job.id}`, '_blank')}
                          className="h-8 w-8 text-[#1C1C1C]/40 hover:bg-[#E3F5FF] hover:text-[#1C1C1C]"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleOpenEdit(job)}
                          className="h-8 w-8 text-[#1C1C1C]/40 hover:bg-[#E5ECF6] hover:text-[#1C1C1C]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => setDeleteTarget(job.id)}
                          className="h-8 w-8 text-red-500/40 hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[600px] rounded-[24px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{editingJob ? 'Sửa Tin Tuyển Dụng' : 'Đăng Tin Mới'}</DialogTitle>
              <DialogDescription>
                Điền đầy đủ thông tin để thu hút ứng viên tiềm năng nhất.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-xs font-bold uppercase opacity-40">Tiêu đề công việc</Label>
                  <Input 
                    id="title" 
                    required 
                    className="rounded-xl" 
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department" className="text-xs font-bold uppercase opacity-40">Phòng ban</Label>
                  <Input 
                    id="department" 
                    required 
                    className="rounded-xl"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase opacity-40">Mô tả công việc (Rich Text)</Label>
                <RichTextEditor 
                  value={formData.description}
                  onChange={(val) => setFormData({ ...formData, description: val })}
                  placeholder="Viết mô tả công việc, yêu cầu, phúc lợi..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="salaryMin" className="text-xs font-bold uppercase opacity-40">Lương Min ($)</Label>
                  <Input 
                    id="salaryMin" 
                    type="number" 
                    max="999999999999"
                    className="rounded-xl"
                    value={formData.salaryMin}
                    onChange={(e) => setFormData({ ...formData, salaryMin: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salaryMax" className="text-xs font-bold uppercase opacity-40">Lương Max ($)</Label>
                  <Input 
                    id="salaryMax" 
                    type="number" 
                    max="999999999999"
                    className="rounded-xl"
                    value={formData.salaryMax}
                    onChange={(e) => setFormData({ ...formData, salaryMax: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="headcount" className="text-xs font-bold uppercase opacity-40">Số lượng tuyển</Label>
                  <Input 
                    id="headcount" 
                    type="number" 
                    min="1"
                    className="rounded-xl"
                    value={formData.headcount}
                    onChange={(e) => setFormData({ ...formData, headcount: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deadline" className="text-xs font-bold uppercase opacity-40">Hạn chót ứng tuyển</Label>
                  <Input 
                    id="deadline" 
                    type="date" 
                    className="rounded-xl"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status" className="text-xs font-bold uppercase opacity-40">Trạng thái tin</Label>
                  <select
                    id="status"
                    className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="OPEN">Đang tuyển (Open)</option>
                    <option value="DRAFT">Bản nháp (Draft)</option>
                    <option value="CLOSED">Đã đóng (Closed)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-[#F7F9FB] rounded-xl border border-black/5">
                <input 
                  type="checkbox" 
                  id="isFeatured"
                  className="w-4 h-4"
                  checked={formData.isFeatured}
                  onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                />
                <Label htmlFor="isFeatured" className="text-xs font-bold cursor-pointer">Đánh dấu là Tin Tuyển Dụng Nổi Bật</Label>
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="submit" 
                className="w-full bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 rounded-xl font-bold uppercase tracking-widest text-xs h-12"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                Lưu Tin Tuyển Dụng
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title="Xóa tin tuyển dụng"
        description="Bạn có chắc chắn muốn xóa tin tuyển dụng này? Hành động này không thể hoàn tác."
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
