'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, MoreVertical, Edit2, Eye, Trash2, Filter } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function JobsManagementPage() {
  const [search, setSearch] = useState('');

  const { data: jobs, isLoading } = useQuery<any[]>({
    queryKey: ['dashboard-jobs'],
    queryFn: async () => {
      const res = await api.get('/jobs');
      return res.data;
    },
  });

  const filteredJobs = jobs?.filter(job => 
    job.title.toLowerCase().includes(search.toLowerCase()) || 
    job.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Quản Lý Tin Tuyển Dụng</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Danh sách vị trí đang tuyển & Lưu trữ</p>
        </div>
        <Button className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-6 h-10 font-bold text-xs uppercase tracking-widest flex items-center gap-2">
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
        <div className="flex items-center gap-2">
           <Button variant="outline" className="h-10 rounded-xl border-[#1C1C1C]/5 bg-white text-[#1C1C1C]/60 font-bold text-[10px] uppercase tracking-widest px-4 gap-2">
             <Filter className="w-3.5 h-3.5" /> Bộ lọc
           </Button>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-white rounded-[16px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1C1C]/5">
                <th className="px-6 py-4 label-sm">Vị Trí / Phòng Ban</th>
                <th className="px-6 py-4 label-sm">Trạng Thái</th>
                <th className="px-6 py-4 label-sm">Ứng Viên</th>
                <th className="px-6 py-4 label-sm">Ngày Đăng</th>
                <th className="px-6 py-4 label-sm text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm">Đang tải dữ liệu...</td>
                </tr>
              ) : filteredJobs?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#1C1C1C]/40 text-sm">Không tìm thấy tin tuyển dụng nào.</td>
                </tr>
              ) : (
                filteredJobs?.map((job) => (
                  <tr key={job.id} className="hover:bg-[#F7F9FB] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-[#1C1C1C] text-sm">{job.title}</div>
                      <div className="text-xs text-[#1C1C1C]/40 font-medium">{job.department}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#E3F5FF] text-[#1C1C1C] text-[10px] font-bold uppercase tracking-wider">
                         <div className="w-1.5 h-1.5 rounded-full bg-[#1C1C1C] animate-pulse" /> Đang tuyển
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1C1C1C]">{job._count?.applications || 0}</span>
                        <span className="text-[10px] text-[#1C1C1C]/40 uppercase font-bold">Hồ sơ</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-medium text-[#1C1C1C]/60">{new Date(job.createdAt).toLocaleDateString('vi-VN')}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-[#1C1C1C]/40 hover:bg-[#E3F5FF] hover:text-[#1C1C1C]">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-[#1C1C1C]/40 hover:bg-[#E5ECF6] hover:text-[#1C1C1C]">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500/40 hover:bg-red-50 hover:text-red-500">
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
    </div>
  );
}
