'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UserRole } from '@repo/shared-types';
import { useAuth } from '@/hooks/use-auth';
import { Plus, MoreHorizontal, UserPlus, Shield, UserCog, Mail, Loader2, UserCheck } from 'lucide-react';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from 'sonner';

export default function UsersPage() {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState(UserRole.HR);

  const { data: users, isLoading } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/auth/users');
      return res.data;
    },
    enabled: isAdmin
  });

  const addUserMutation = useMutation({
    mutationFn: async (data: { email: string, role: string }) => {
      return api.post('/auth/register', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã thêm thành viên mới');
      setIsAddOpen(false);
      setNewEmail('');
    },
    onError: () => {
      toast.error('Có lỗi xảy ra khi thêm thành viên');
    }
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string, role: string }) => {
      return api.post(`/auth/users/${id}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã cập nhật quyền hạn người dùng');
    },
    onError: () => {
      toast.error('Có lỗi xảy ra khi cập nhật quyền');
    }
  });

  const hireEmployeeMutation = useMutation({
    mutationFn: async (id: string) => {
      // 1. Update role to EMPLOYEE
      await api.post(`/auth/users/${id}/role`, { role: UserRole.EMPLOYEE });
      // 2. Setup onboarding tasks
      await api.post(`/employees/${id}/setup-onboarding`);
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã duyệt nhân viên vào làm và khởi tạo quy trình Onboarding');
    },
    onError: () => {
      toast.error('Có lỗi xảy ra khi duyệt nhân viên');
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/auth/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã xóa người dùng khỏi hệ thống');
    },
    onError: () => {
      toast.error('Có lỗi xảy ra khi xóa người dùng');
    }
  });

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail) return;
    addUserMutation.mutate({ email: newEmail, role: newRole });
  };

  const handleUpdateRole = (id: string, currentRole: string) => {
    const roles = [UserRole.ADMIN, UserRole.HR, UserRole.INTERVIEWER];
    const currentIndex = roles.indexOf(currentRole as UserRole);
    const nextRole = roles[(currentIndex + 1) % roles.length];
    
    if (window.confirm(`Bạn có muốn thay đổi vai trò của người dùng này sang ${nextRole}?`)) {
      updateRoleMutation.mutate({ id, role: nextRole });
    }
  };

  const handleDeleteUser = (id: string, email: string) => {
    if (window.confirm(`BẠN CÓ CHẮC CHẮN muốn xóa người dùng ${email}? Hành động này không thể hoàn tác.`)) {
      deleteUserMutation.mutate(id);
    }
  };

  if (!isAdmin) return <div className="p-8 text-center">Bạn không có quyền truy cập trang này.</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1C1C1C]">Quản Lý Người Dùng</h2>
          <p className="text-sm text-[#1C1C1C]/40 mt-1">Phân quyền và quản lý tài khoản HR, Interviewer trong hệ thống.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl gap-2 font-bold text-xs uppercase tracking-widest">
              <UserPlus className="w-4 h-4" /> Thêm Thành Viên
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] rounded-[24px] border-[#1C1C1C]/5">
            <form onSubmit={handleAddUser}>
              <DialogHeader>
                <DialogTitle>Thêm Thành Viên Mới</DialogTitle>
                <DialogDescription>
                  Nhập email và chọn vai trò cho thành viên mới. Mật khẩu mặc định sẽ là Welcome@123.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="email" className="text-xs font-bold uppercase tracking-widest opacity-40">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    required
                    className="rounded-xl border-[#1C1C1C]/10"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role" className="text-xs font-bold uppercase tracking-widest opacity-40">Vai Trò</Label>
                  <select
                    id="role"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="flex h-10 w-full rounded-xl border border-[#1C1C1C]/10 bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value={UserRole.HR}>HR Manager</option>
                    <option value={UserRole.INTERVIEWER}>Interviewer</option>
                    <option value={UserRole.ADMIN}>Administrator</option>
                  </select>
                </div>
              </div>
              <DialogFooter>
                <Button 
                  type="submit" 
                  className="w-full bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 rounded-xl font-bold uppercase tracking-widest text-xs"
                  disabled={addUserMutation.isPending}
                >
                  {addUserMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Xác Nhận'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-[24px] border border-[#1C1C1C]/5 shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-[#F7F9FB]">
            <TableRow className="border-none hover:bg-transparent">
              <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4 px-6">Người dùng</TableHead>
              <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4">Vai trò</TableHead>
              <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4">Ngày tạo</TableHead>
              <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4 text-right pr-6">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={4} className="text-center py-12 opacity-40">Đang tải dữ liệu...</TableCell></TableRow>
            ) : (
              users?.map((user) => (
                <TableRow key={user.id} className="border-b border-[#1C1C1C]/5 hover:bg-[#F7F9FB]/50 transition-colors">
                  <TableCell className="py-4 px-6">
                    <div className="flex items-center gap-3">
                       <div className="w-9 h-9 rounded-full bg-[#E5ECF6] flex items-center justify-center font-bold text-[#1C1C1C]/60">
                         {user.email.charAt(0).toUpperCase()}
                       </div>
                       <div>
                          <p className="text-sm font-bold text-[#1C1C1C]">{user.email}</p>
                          <div className="flex items-center gap-1 mt-0.5 opacity-40">
                             <Mail className="w-3 h-3" />
                             <span className="text-[10px]">{user.id.substring(0, 8)}...</span>
                          </div>
                       </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <RoleBadge role={user.role} />
                  </TableCell>
                  <TableCell className="text-xs text-[#1C1C1C]/60">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-[#1C1C1C]/40">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-xl border-[#1C1C1C]/5">
                        {user.role !== UserRole.EMPLOYEE && user.role !== UserRole.ADMIN && (
                          <DropdownMenuItem 
                            onClick={() => {
                              if (window.confirm('Xác nhận duyệt người dùng này vào làm chính thức?')) {
                                hireEmployeeMutation.mutate(user.id);
                              }
                            }}
                            className="text-xs font-bold gap-2 text-indigo-600 focus:text-indigo-600 focus:bg-indigo-50"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Duyệt vào làm
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem 
                          onClick={() => handleUpdateRole(user.id, user.role)}
                          className="text-xs font-semibold gap-2"
                        >
                          <UserCog className="w-3.5 h-3.5" /> Sửa quyền
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDeleteUser(user.id, user.email)}
                          className="text-xs font-semibold gap-2 text-red-500"
                        >
                          <Plus className="w-3.5 h-3.5 rotate-45" /> Vô hiệu hóa
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const styles: any = {
    [UserRole.ADMIN]: "bg-purple-100 text-purple-700 border-purple-200",
    [UserRole.HR]: "bg-blue-100 text-blue-700 border-blue-200",
    [UserRole.INTERVIEWER]: "bg-orange-100 text-orange-700 border-orange-200",
    [UserRole.EMPLOYEE]: "bg-green-100 text-green-700 border-green-200",
  };

  return (
    <Badge variant="outline" className={cn("rounded-md font-bold text-[10px] uppercase px-2 py-0.5 border shadow-none", styles[role] || "bg-gray-100 text-gray-700")}>
      {role}
    </Badge>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
