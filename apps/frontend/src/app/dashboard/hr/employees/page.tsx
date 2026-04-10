'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '@/lib/api';
import { 
  Users, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Edit3, 
  Mail, 
  Phone, 
  Building2, 
  Briefcase,
  Loader2,
  DollarSign,
  UserPlus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription 
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { StorageSyncTool } from '@/components/settings/storage-sync-tool';

export default function HREmployeesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const { data: employees, isLoading } = useQuery<any[]>({
    queryKey: ['admin-employees'],
    queryFn: async () => {
      const res = await api.get('/employees/admin/all');
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put(`/employees/admin/${editingEmployee.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-employees'] });
      toast.success('Cập nhật hồ sơ nhân sự thành công');
      setIsEditModalOpen(false);
    },
    onError: () => toast.error('Lỗi khi cập nhật hồ sơ')
  });

  const filteredEmployees = employees?.filter(emp => 
    emp.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (emp: any) => {
    setEditingEmployee({
      id: emp.id,
      fullName: emp.fullName,
      department: emp.employeeProfile?.department || '',
      position: emp.employeeProfile?.position || '',
      baseSalary: emp.employeeProfile?.baseSalary || 0,
      bankAccount: emp.employeeProfile?.bankAccount || '',
      taxCode: emp.employeeProfile?.taxCode || '',
      address: emp.employeeProfile?.address || ''
    });
    setIsEditModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(editingEmployee);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black tracking-tight flex items-center gap-3">
            <Users className="w-5 h-5" /> Danh sách Nhân sự
          </h2>
          <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Quản lý hồ sơ và lương thưởng toàn hệ thống</p>
        </div>
        <div className="flex items-center gap-3">
           <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/30" />
             <Input 
               placeholder="Tìm theo tên, email..." 
               className="h-10 pl-10 w-[240px] bg-white border-[#1C1C1C]/5 rounded-xl text-xs font-bold"
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
             />
           </div>
           <Button variant="outline" className="h-10 rounded-xl border-[#1C1C1C]/5 bg-white text-[10px] font-black uppercase tracking-widest px-4">
             <Filter className="w-3.5 h-3.5 mr-2" /> Lọc
           </Button>
        </div>
      </div>

      <StorageSyncTool />

      <div className="bg-white rounded-[32px] border border-[#1C1C1C]/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-[#1C1C1C]/5 bg-gray-50/50">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40">Họ và tên</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40">Mã NV / Phòng ban</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40">Vị trí</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40 text-center">Lương cơ bản</th>
                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/40 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1C]/5">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto opacity-20" />
                  </td>
                </tr>
              ) : filteredEmployees?.map((emp: any) => (
                <tr key={emp.id} className="group hover:bg-[#F7F9FB] transition-colors">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-[15px] bg-[#E5ECF6] flex items-center justify-center text-xs font-black text-[#1C1C1C]/40">
                        {emp.fullName?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-black">{emp.fullName || 'No Name'}</p>
                        <p className="text-[10px] font-bold text-[#1C1C1C]/40">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <p className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded inline-block mb-1 tracking-widest">
                      {emp.employeeProfile?.employeeCode || 'NEW'}
                    </p>
                    <p className="text-[10px] font-bold text-[#1C1C1C]/60 flex items-center gap-1.5">
                      <Building2 className="w-3 h-3" /> {emp.employeeProfile?.department || 'N/A'}
                    </p>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                       <Briefcase className="w-3.5 h-3.5 text-[#1C1C1C]/20" />
                       <span className="text-xs font-bold">{emp.employeeProfile?.position || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <p className="text-xs font-black text-emerald-600">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(emp.employeeProfile?.baseSalary || 0)}
                    </p>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <Button 
                      onClick={() => handleEdit(emp)}
                      variant="ghost" 
                      className="h-9 w-9 p-0 rounded-xl hover:bg-white text-[#1C1C1C]/40 hover:text-indigo-600 hover:shadow-sm"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[550px] bg-white rounded-[32px] border-none shadow-2xl p-0 overflow-hidden">
          <form onSubmit={handleSave}>
            <div className="p-8 pb-4">
              <DialogHeader>
                <DialogTitle className="text-xl font-black">Chỉnh sửa hồ sơ Nhân sự</DialogTitle>
                <DialogDescription className="text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40">Xác nhận thông tin nội bộ và lương thưởng</DialogDescription>
              </DialogHeader>
            </div>
            
            <div className="p-8 pt-0 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-40 ml-1">Họ và tên</Label>
                  <Input 
                    value={editingEmployee?.fullName || ''} 
                    onChange={e => setEditingEmployee({ ...editingEmployee, fullName: e.target.value })}
                    className="h-11 bg-gray-50 border-none rounded-xl font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-40 ml-1">Phòng ban</Label>
                  <Input 
                    value={editingEmployee?.department || ''} 
                    onChange={e => setEditingEmployee({ ...editingEmployee, department: e.target.value })}
                    className="h-11 bg-gray-50 border-none rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-40 ml-1">Chức vụ</Label>
                  <Input 
                    value={editingEmployee?.position || ''} 
                    onChange={e => setEditingEmployee({ ...editingEmployee, position: e.target.value })}
                    className="h-11 bg-gray-50 border-none rounded-xl font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-40 ml-1">Lương cơ bản (VND)</Label>
                  <Input 
                    type="number"
                    value={editingEmployee?.baseSalary || 0} 
                    onChange={e => setEditingEmployee({ ...editingEmployee, baseSalary: e.target.value })}
                    className="h-11 bg-gray-50 border-none rounded-xl font-bold text-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-40 ml-1">Số tài khoản</Label>
                  <Input 
                    value={editingEmployee?.bankAccount || ''} 
                    onChange={e => setEditingEmployee({ ...editingEmployee, bankAccount: e.target.value })}
                    className="h-11 bg-gray-50 border-none rounded-xl font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest opacity-40 ml-1">Mã số thuế</Label>
                  <Input 
                    value={editingEmployee?.taxCode || ''} 
                    onChange={e => setEditingEmployee({ ...editingEmployee, taxCode: e.target.value })}
                    className="h-11 bg-gray-50 border-none rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase tracking-widest opacity-40 ml-1">Địa chỉ thường trú</Label>
                <Input 
                  value={editingEmployee?.address || ''} 
                  onChange={e => setEditingEmployee({ ...editingEmployee, address: e.target.value })}
                  className="h-11 bg-gray-50 border-none rounded-xl font-bold"
                />
              </div>
            </div>

            <div className="p-8 pt-4 bg-gray-50/80">
              <DialogFooter>
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending}
                  className="w-full h-12 bg-[#1C1C1C] hover:bg-black text-white rounded-xl text-xs font-black uppercase tracking-widest gap-2 shadow-xl shadow-black/10 transition-all"
                >
                  {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <DollarSign className="w-4 h-4" />}
                  Cập nhật thông tin nhân sự
                </Button>
              </DialogFooter>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
