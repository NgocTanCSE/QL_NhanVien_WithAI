'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import Image from 'next/image';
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
import { useLanguage } from '@/providers/language-provider';
import { 
  Plus, 
  MoreHorizontal, 
  UserPlus, 
  UserCog, 
  Mail, 
  Loader2, 
  UserCheck,
  ShieldAlert,
  Users as UsersIcon,
  Globe
} from 'lucide-react';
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { toast } from 'sonner';

export default function UsersPage() {
  const { user: currentUser, isAdmin, isHR } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState(UserRole.HR);
  const [confirmRoleTarget, setConfirmRoleTarget] = useState<{ id: string; nextRole: string } | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<{ id: string; email: string } | null>(null);

  // Fetch staff (users model)
  const { data: users, isLoading: isLoadingUsers } = useQuery<any[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/auth/users');
      return res.data;
    },
  });

  // Fetch external candidates (social logins)
  const { data: candidates, isLoading: isLoadingCandidates } = useQuery<any[]>({
    queryKey: ['candidates'],
    queryFn: async () => {
      const res = await api.get('/auth/candidates');
      return res.data;
    },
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
      toast.error('Có lỗi xảy ra');
    }
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string, role: string }) => {
      return api.post(`/auth/users/${id}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã cập nhật quyền');
    },
  });

  const hireEmployeeMutation = useMutation({
    mutationFn: async (email: string) => {
      // Logic: Biến tài khoản social thành User nội bộ (EMPLOYEE)
      await api.post('/auth/register', { email, role: UserRole.EMPLOYEE });
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      toast.success(t('users.approve') + ' thành công');
    },
    onError: (error: any) => {
       if (error.response?.status === 409) {
          toast.error('Tài khoản này đã tồn tại trong danh sách nhân sự');
       } else {
          toast.error('Có lỗi xảy ra khi duyệt');
       }
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/auth/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã vô hiệu hóa');
    },
  });

  const handleUpdateRole = (id: string, currentRole: string) => {
    if (!isAdmin) return;
    const roles = [UserRole.ADMIN, UserRole.HR, UserRole.INTERVIEWER, UserRole.EMPLOYEE];
    const currentIndex = roles.indexOf(currentRole as UserRole);
    const nextRole = roles[(currentIndex + 1) % roles.length];
    setConfirmRoleTarget({ id, nextRole });
  };

  const handleDeleteUser = (id: string, email: string) => {
    if (!isAdmin) return;
    setConfirmDeleteTarget({ id, email });
  };

  if (!isAdmin && !isHR) {
    return null; // Layout guard redirects
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1C1C1C] dark:text-white">{t('users.title')}</h2>
          <p className="text-sm text-[#1C1C1C]/40 dark:text-white/40 mt-1">Quản lý nhân sự nội bộ và tài khoản xã hội của ứng viên.</p>
        </div>
        
        {isAdmin && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#1C1C1C] dark:bg-white dark:text-black hover:opacity-90 rounded-xl gap-2 font-bold text-xs uppercase tracking-widest transition-all">
                <UserPlus className="w-4 h-4" /> Thêm thành viên
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-[24px] border-[#1C1C1C]/5 dark:border-white/5 dark:bg-[#1C1C1C]">
              <form onSubmit={(e) => { e.preventDefault(); addUserMutation.mutate({ email: newEmail, role: newRole }); }}>
                <DialogHeader>
                  <DialogTitle>Thêm thành viên</DialogTitle>
                  <DialogDescription>Mật khẩu mặc định: Welcome@123</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label className="text-xs font-bold uppercase tracking-widest opacity-40">Email</Label>
                    <Input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required className="rounded-xl border-[#1C1C1C]/10 dark:border-white/10" />
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-xs font-bold uppercase tracking-widest opacity-40">Vai Trò</Label>
                    <select value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)} className="flex h-10 w-full rounded-xl border border-[#1C1C1C]/10 bg-background px-3 py-2 text-sm focus:outline-none">
                      <option value={UserRole.HR}>HR Manager</option>
                      <option value={UserRole.INTERVIEWER}>Interviewer</option>
                      <option value={UserRole.ADMIN}>Administrator</option>
                    </select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="w-full bg-[#1C1C1C] dark:bg-white dark:text-black rounded-xl" disabled={addUserMutation.isPending}>
                    {addUserMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Xác Nhận'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="staff" className="w-full">
        <TabsList className="bg-[#1C1C1C]/5 dark:bg-white/5 p-1 rounded-2xl mb-8">
          <TabsTrigger value="staff" className="rounded-xl px-6 py-2 text-xs font-bold gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all">
            <UsersIcon className="w-3.5 h-3.5" /> {t('users.staff')}
          </TabsTrigger>
          <TabsTrigger value="external" className="rounded-xl px-6 py-2 text-xs font-bold gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-[#282828] data-[state=active]:shadow-sm transition-all">
            <Globe className="w-3.5 h-3.5" /> {t('users.external')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="staff">
          <div className="bg-white dark:bg-[#282828] rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
            <Table>
              <TableHeader className="bg-[#1C1C1C]/2 dark:bg-white/2">
                <TableRow className="border-none">
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5 px-8">Nhân sự</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5">Vai trò</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5">Ngày tạo</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5 text-right pr-8">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingUsers ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-20 opacity-40">Đang tải...</TableCell></TableRow>
                ) : (
                  users?.map((u) => (
                    <TableRow key={u.id} className="border-b border-[#1C1C1C]/5 dark:border-white/5 hover:bg-[#1C1C1C]/2 dark:hover:bg-white/2 transition-colors">
                      <TableCell className="py-5 px-8">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-900/40 flex items-center justify-center font-bold text-indigo-500 shadow-sm border border-indigo-100/50 dark:border-indigo-500/20">
                             {u.email.charAt(0).toUpperCase()}
                           </div>
                           <div className="flex flex-col">
                              <span className="text-sm font-bold dark:text-white">{u.email}</span>
                              <span className="text-[10px] text-[#1C1C1C]/40 dark:text-white/40 font-medium">{u.id.substring(0, 8)}</span>
                           </div>
                        </div>
                      </TableCell>
                      <TableCell><RoleBadge role={u.role} /></TableCell>
                      <TableCell className="text-xs text-[#1C1C1C]/40 dark:text-white/40 font-medium">{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right pr-8">
                        {isAdmin ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-9 w-9 text-[#1C1C1C]/40 hover:bg-[#1C1C1C]/5 rounded-xl">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-2xl border-[#1C1C1C]/5 p-1.5 min-w-[160px] dark:bg-[#1C1C1C] dark:border-white/10">
                              <DropdownMenuItem onClick={() => handleUpdateRole(u.id, u.role)} className="text-xs font-bold gap-2.5 p-2.5 rounded-xl">
                                <UserCog className="w-4 h-4 text-indigo-500" /> {t('users.edit_role')}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDeleteUser(u.id, u.email)} className="text-xs font-bold gap-2.5 p-2.5 rounded-xl text-red-500 focus:text-red-600 focus:bg-red-50">
                                <ShieldAlert className="w-4 h-4" /> {t('users.disable')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : (
                           <span className="text-[9px] font-bold uppercase text-[#1C1C1C]/30 dark:text-white/30 italic">Admin Only</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="external">
          <div className="bg-white dark:bg-[#282828] rounded-[32px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
            <Table>
              <TableHeader className="bg-[#1C1C1C]/2 dark:bg-white/2">
                <TableRow className="border-none">
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5 px-8">Tài khoản Google</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5">Email</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5">Ngày tham gia</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-widest py-5 text-right pr-8">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingCandidates ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-20 opacity-40">Đang tải...</TableCell></TableRow>
                ) : (
                  candidates?.map((c) => (
                    <TableRow key={c.id} className="border-b border-[#1C1C1C]/5 dark:border-white/5 hover:bg-[#1C1C1C]/2 dark:hover:bg-white/2 transition-colors">
                      <TableCell className="py-5 px-8">
                        <div className="flex items-center gap-4">
                           {c.avatarUrl ? (
                             <Image src={c.avatarUrl} alt="" width={40} height={40} className="w-10 h-10 rounded-2xl object-cover shadow-sm" />
                           ) : (
                             <div className="w-10 h-10 rounded-2xl bg-[#F7F9FB] dark:bg-white/5 flex items-center justify-center font-bold text-[#1C1C1C]/40">
                               {c.fullName.charAt(0).toUpperCase()}
                             </div>
                           )}
                           <div className="flex flex-col">
                              <span className="text-sm font-bold dark:text-white">{c.fullName}</span>
                              <Badge variant="outline" className="w-fit mt-1 text-[8px] bg-green-50 dark:bg-green-900/20 text-green-600 border-none font-bold">SOCIAL ACCOUNT</Badge>
                           </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-medium dark:text-white/60">{c.email}</TableCell>
                      <TableCell className="text-xs text-[#1C1C1C]/40 dark:text-white/40 font-medium">{new Date(c.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right pr-8">
                         <Button 
                           variant="outline"
                           size="sm"
                           onClick={() => hireEmployeeMutation.mutate(c.email)}
                           disabled={hireEmployeeMutation.isPending}
                           className="rounded-xl font-bold text-[10px] uppercase gap-2 hover:bg-indigo-500 hover:text-white hover:border-indigo-500 transition-all border-[#1C1C1C]/10 dark:border-white/10 dark:text-white"
                         >
                            {hireEmployeeMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
                            {t('users.approve')}
                         </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={!!confirmRoleTarget}
        onOpenChange={(open) => { if (!open) setConfirmRoleTarget(null); }}
        title="Đổi vai trò"
        description={`Bạn muốn đổi vai trò thành ${confirmRoleTarget?.nextRole}?`}
        variant="default"
        onConfirm={() => {
          if (confirmRoleTarget) {
            updateRoleMutation.mutate({ id: confirmRoleTarget.id, role: confirmRoleTarget.nextRole });
            setConfirmRoleTarget(null);
          }
        }}
        isLoading={updateRoleMutation.isPending}
      />

      <ConfirmDialog
        open={!!confirmDeleteTarget}
        onOpenChange={(open) => { if (!open) setConfirmDeleteTarget(null); }}
        title="Vô hiệu hóa tài khoản"
        description={`Bạn muốn vô hiệu hóa tài khoản ${confirmDeleteTarget?.email}?`}
        onConfirm={() => {
          if (confirmDeleteTarget) {
            deleteUserMutation.mutate(confirmDeleteTarget.id);
            setConfirmDeleteTarget(null);
          }
        }}
        isLoading={deleteUserMutation.isPending}
      />
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const styles: any = {
    [UserRole.ADMIN]: "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800",
    [UserRole.HR]: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
    [UserRole.INTERVIEWER]: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800",
    [UserRole.EMPLOYEE]: "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800",
  };

  return (
    <Badge variant="outline" className={cn("rounded-lg font-bold text-[9px] uppercase px-2 py-0.5 border shadow-none", styles[role] || "bg-gray-100 text-gray-700")}>
      {role}
    </Badge>
  );
}
