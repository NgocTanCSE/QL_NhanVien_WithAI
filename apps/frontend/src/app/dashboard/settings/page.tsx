'use client';

export const dynamic = 'force-dynamic';

import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  User, 
  Mail, 
  Lock, 
  Bell, 
  Shield, 
  Globe, 
  Moon, 
  Save,
  Zap,
  ShieldAlert,
  Trash2,
  RefreshCcw,
  UserCheck
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useLanguage } from '@/providers/language-provider';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const { user: authUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'admin' | 'notifications' | 'security'>('profile');
  const isAdmin = authUser?.role === 'ADMIN';
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const { data: notifPrefs, refetch: refetchNotifPrefs } = useQuery<any>({
    queryKey: ['notification-preferences'],
    queryFn: async () => {
      const res = await api.get('/notifications/preferences');
      return res.data;
    },
    enabled: activeTab === 'notifications' });

  const [emailEnabled, setEmailEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);

  useEffect(() => {
    if (notifPrefs) {
      setEmailEnabled(notifPrefs.emailEnabled);
      setPushEnabled(notifPrefs.pushEnabled);
    }
  }, [notifPrefs]);

  const { data: users, refetch: refetchUsers } = useQuery<any[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data;
    },
    enabled: isAdmin && activeTab === 'admin'
  });
  
  const { data: profile, isLoading } = useQuery<any>({
    queryKey: ['my-profile'],
    queryFn: async () => {
      const res = await api.get('/employees/profile');
      return res.data;
    },
    retry: 1
  });

  const [formData, setFormData] = useState<any>(null);

  // Initialize form data when profile is loaded
  useEffect(() => {
    if (profile && !formData) {
      const data = {
        fullName: profile.fullName || (authUser as any)?.fullName || '',
        email: profile.email || authUser?.email || '',
        address: profile.employeeProfile?.address || '',
        intro: profile.employeeProfile?.notes || ''
      };
      setFormData(data);
    }
  }, [profile, formData, authUser]);

  const handleUpdateUser = async (userId: string, data: any) => {
    try {
      await api.put(`/users/${userId}`, data);
      toast.success(t('users.edit_role') + ': OK');
      refetchUsers();
    } catch {
      toast.error('Failed to update user');
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword) {
      toast.error('Vui lòng nhập mật khẩu hiện tại');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }
    setIsChangingPassword(true);
    try {
      // Đổi mật khẩu chính mình qua /auth/change-password (không còn gọi PUT /users/:id
      // — route đó chỉ ADMIN được phép, HR/EMPLOYEE bị 403).
      await api.post('/auth/change-password', { oldPassword, newPassword });
      toast.success('Đổi mật khẩu thành công');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const status = err?.response?.status;
      const raw = err?.response?.data?.error?.message ?? err?.response?.data?.message;
      const msg = typeof raw === 'object' && raw?.message ? raw.message : raw;
      if (status === 400 || status === 401) {
        toast.error(typeof msg === 'string' && msg ? msg : 'Mật khẩu hiện tại không đúng');
      } else {
        toast.error('Lỗi khi đổi mật khẩu');
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (isLoading) return <div className="p-20 text-center text-xs font-bold uppercase tracking-widest opacity-20">{t('settings.desc')}...</div>;

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1C1C1C] dark:text-white">{t('settings.title')}</h2>
          <p className="text-sm text-[#1C1C1C]/40 dark:text-white/40 mt-1">{t('settings.desc')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Navigation Tabs (Vertical) */}
        <div className="space-y-1">
          <button 
            onClick={() => setActiveTab('profile')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all text-left",
              activeTab === 'profile' ? "bg-[#1C1C1C] dark:bg-white text-white dark:text-black shadow-lg shadow-black/10 dark:shadow-white/5" : "text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5"
            )}
          >
            <User className="w-4 h-4" /> {t('settings.tab.profile')}
          </button>
          
          <button 
            onClick={() => setActiveTab('notifications')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all text-left",
              activeTab === 'notifications' ? "bg-[#1C1C1C] dark:bg-white text-white dark:text-black shadow-lg shadow-black/10 dark:shadow-white/5" : "text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5"
            )}
          >
            <Bell className="w-4 h-4" /> {t('settings.tab.notifications')}
          </button>

          <button 
            onClick={() => setActiveTab('security')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all text-left",
              activeTab === 'security' ? "bg-[#1C1C1C] dark:bg-white text-white dark:text-black shadow-lg shadow-black/10 dark:shadow-white/5" : "text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5"
            )}
          >
            <Shield className="w-4 h-4" /> {t('settings.tab.security')}
          </button>

          {isAdmin && (
            <button 
              onClick={() => setActiveTab('admin')}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all text-left",
                activeTab === 'admin' ? "bg-[#1C1C1C] dark:bg-white text-white dark:text-black shadow-lg shadow-black/10 dark:shadow-white/5" : "text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5"
              )}
            >
              <ShieldAlert className="w-4 h-4" /> {t('settings.tab.admin')}
            </button>
          )}

          <div className="pt-4 px-4">
             <Label className="text-[10px] font-black uppercase tracking-widest text-[#1C1C1C]/30 dark:text-white/30 mb-2 block">{t('settings.tab.language')}</Label>
             <div className="flex gap-2">
                <button 
                  onClick={() => setLanguage('vi')}
                  className={cn("px-3 py-1 rounded-lg text-[10px] font-bold border transition-all", language === 'vi' ? "bg-[#1C1C1C] text-white border-[#1C1C1C] dark:bg-white dark:text-black" : "bg-transparent text-[#1C1C1C]/40 border-[#1C1C1C]/10")}
                >VN</button>
                <button 
                  onClick={() => setLanguage('en')}
                  className={cn("px-3 py-1 rounded-lg text-[10px] font-bold border transition-all", language === 'en' ? "bg-[#1C1C1C] text-white border-[#1C1C1C] dark:bg-white dark:text-black" : "bg-transparent text-[#1C1C1C]/40 border-[#1C1C1C]/10")}
                >EN</button>
             </div>
          </div>
        </div>

        {/* Settings Content */}
        <div className="md:col-span-2 space-y-6">
          {activeTab === 'profile' && (
            <div className="bg-white dark:bg-[#1E1E1E] rounded-3xl p-8 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-6">
              <div className="flex items-center gap-4 border-b border-[#1C1C1C]/5 dark:border-white/5 pb-6">
                <div className="w-16 h-16 rounded-3xl bg-[#1C1C1C] dark:bg-white flex items-center justify-center text-2xl font-bold text-white dark:text-black shadow-xl shadow-black/10">
                  {profile?.fullName?.charAt(0) || profile?.email?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-bold text-[#1C1C1C] dark:text-white">{profile?.fullName || profile?.email}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-[#1C1C1C]/40 dark:text-white/40 font-bold uppercase tracking-widest bg-[#1C1C1C]/5 dark:bg-white/5 px-2 py-0.5 rounded-md">
                      {profile?.role}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-[#1C1C1C]/60 dark:text-white/60 uppercase tracking-widest pl-1">{t('settings.form.fullname')}</Label>
                  <Input 
                    value={formData?.fullName || ''} 
                    onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                    className="h-11 bg-[#F7F9FB] dark:bg-white/5 border-none rounded-2xl px-4 text-sm font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10 dark:focus-visible:ring-white/10" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-[#1C1C1C]/60 dark:text-white/60 uppercase tracking-widest pl-1">{t('settings.form.email')}</Label>
                  <Input 
                    disabled 
                    value={profile?.email || ''} 
                    className="h-11 bg-[#F7F9FB] dark:bg-white/5 border-none rounded-2xl px-4 text-sm font-medium opacity-50 cursor-not-allowed" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-[#1C1C1C]/60 dark:text-white/60 uppercase tracking-widest pl-1">{t('settings.form.intro')}</Label>
                <textarea 
                  value={formData?.intro || ''}
                  onChange={(e) => setFormData({...formData, intro: e.target.value})}
                  className="w-full min-h-[100px] bg-[#F7F9FB] dark:bg-white/5 border-none rounded-2xl p-4 text-sm font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10 dark:focus-visible:ring-white/10 resize-none text-[#1C1C1C] dark:text-white"
                  placeholder="..."
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#1C1C1C]/5 dark:border-white/5">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-[#1C1C1C]/40 dark:text-white/40" />
                  <span className="text-sm font-medium text-[#1C1C1C]/60 dark:text-white/60">{t('settings.form.darkmode')}</span>
                </div>
                <button 
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className={cn(
                    "w-12 h-6 rounded-full relative transition-all duration-300",
                    theme === 'dark' ? "bg-green-500 shadow-inner" : "bg-[#1C1C1C]/10 dark:bg-white/10"
                  )}
                >
                  <div className={cn(
                    "absolute top-1 w-4 h-4 bg-white rounded-full shadow-md transition-all duration-300",
                    theme === 'dark' ? "left-7" : "left-1"
                  )}></div>
                </button>
              </div>

              <div className="pt-4">
                <Button 
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await api.put('/employees/profile', {
                        fullName: formData.fullName,
                        address: formData.address,
                        notes: formData.intro
                      });
                      toast.success(t('settings.form.save') + ': OK');
                    } catch {
                      toast.error('Error saving profile');
                    } finally {
                      setSaving(false);
                    }
                  }}
                  disabled={saving || !formData}
                  className="w-full bg-[#1C1C1C] dark:bg-white text-white dark:text-black hover:bg-[#1C1C1C]/90 dark:hover:bg-white/90 h-12 rounded-2xl font-bold uppercase tracking-widest text-xs flex items-center gap-2 shadow-lg shadow-[#1C1C1C]/10 transition-all active:scale-[0.98]"
                >
                  {saving ? <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" /> : <Save className="w-4 h-4" />}
                  {t('settings.form.save')}
                </Button>
              </div>

              <div className="bg-rose-50 dark:bg-rose-950/20 rounded-3xl p-6 border border-rose-100 dark:border-rose-900/40 flex items-center justify-between mt-8">
                 <div className="max-w-[70%]">
                    <h4 className="text-sm font-bold text-rose-900 dark:text-rose-400">{t('settings.form.delete_account')}</h4>
                    <p className="text-[10px] leading-relaxed text-rose-700/60 dark:text-rose-500/60 mt-0.5">{t('settings.form.delete_desc')}</p>
                 </div>
                 <Button variant="ghost" className="text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900/20 font-bold text-xs uppercase tracking-widest">{t('users.disable')}</Button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white dark:bg-[#1E1E1E] rounded-3xl p-8 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-8 animate-in fade-in zoom-in-95">
               <div>
                  <h3 className="font-bold text-lg text-[#1C1C1C] dark:text-white">{t('settings.tab.notifications')}</h3>
                  <p className="text-xs text-[#1C1C1C]/40 dark:text-white/40">Quản lý thông báo hệ thống</p>
               </div>
               <div className="space-y-4">
                  {[
                    { key: 'settings.form.notifications.email', icon: Mail, enabled: emailEnabled, toggle: async () => { const newVal = !emailEnabled; setEmailEnabled(newVal); await api.put('/notifications/preferences', { emailEnabled: newVal }); refetchNotifPrefs(); } },
                    { key: 'settings.form.notifications.push', icon: Zap, enabled: pushEnabled, toggle: async () => { const newVal = !pushEnabled; setPushEnabled(newVal); await api.put('/notifications/preferences', { pushEnabled: newVal }); refetchNotifPrefs(); } }
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between p-5 bg-[#F7F9FB] dark:bg-white/5 rounded-2xl border border-[#1C1C1C]/5 dark:border-white/5">
                       <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-white dark:bg-white/5 flex items-center justify-center shadow-sm">
                            <item.icon className="w-5 h-5 text-[#1C1C1C]/60 dark:text-white/60" />
                          </div>
                          <div>
                            <span className="text-sm font-bold">{t(item.key)}</span>
                            <p className="text-[10px] opacity-40 font-medium">Tự động đồng bộ với Dashboard</p>
                          </div>
                       </div>
                       <button
                         onClick={item.toggle}
                         className={cn(
                           "w-10 h-5 rounded-full relative transition-all duration-300",
                           item.enabled ? "bg-green-500" : "bg-[#1C1C1C]/10 dark:bg-white/10"
                         )}
                       >
                          <div className={cn("absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all duration-300", item.enabled ? "left-[22px]" : "left-0.5")}></div>
                       </button>
                    </div>
                  ))}
               </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="bg-white dark:bg-[#1E1E1E] rounded-3xl p-8 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-8 animate-in fade-in zoom-in-95">
               <div>
                  <h3 className="font-bold text-lg text-[#1C1C1C] dark:text-white">{t('settings.tab.security')}</h3>
                  <p className="text-xs text-[#1C1C1C]/40 dark:text-white/40">Quản lý mật khẩu và phiên đăng nhập</p>
               </div>
               
               <div className="space-y-6">
                  <div className="p-6 bg-[#F7F9FB] dark:bg-white/5 rounded-2xl border border-[#1C1C1C]/5 dark:border-white/5">
                     <div className="flex items-center gap-3 mb-6">
                        <Lock className="w-4 h-4 text-primary" />
                        <span className="text-xs font-black uppercase tracking-widest opacity-60">{t('settings.form.security.password')}</span>
                     </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                          type="password"
                          placeholder="Mật khẩu hiện tại"
                          value={oldPassword}
                          onChange={(e) => setOldPassword(e.target.value)}
                          className="h-12 bg-white dark:bg-white/5 border-none rounded-2xl px-4"
                        />
                        <Input
                          type="password"
                          placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="h-12 bg-white dark:bg-white/5 border-none rounded-2xl px-4"
                        />
                        <Input
                          type="password"
                          placeholder="Xác nhận mật khẩu mới"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="h-12 bg-white dark:bg-white/5 border-none rounded-2xl px-4"
                        />
                        <Button
                          onClick={handleChangePassword}
                          disabled={isChangingPassword || !oldPassword || !newPassword || !confirmPassword}
                          className="h-12 rounded-2xl bg-[#1C1C1C] dark:bg-white text-white dark:text-black font-bold text-xs uppercase tracking-widest shadow-lg shadow-black/10"
                        >
                          {isChangingPassword ? 'Đang lưu...' : t('settings.form.save')}
                        </Button>
                      </div>
                  </div>

                  <div className="p-6 bg-[#F7F9FB] dark:bg-white/5 rounded-2xl border border-[#1C1C1C]/5 dark:border-white/5">
                     <div className="flex items-center gap-3 mb-4">
                        <Globe className="w-4 h-4 text-primary" />
                        <span className="text-xs font-black uppercase tracking-widest opacity-60">{t('settings.form.security.sessions')}</span>
                     </div>
                     <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm p-3 bg-white dark:bg-white/5 rounded-xl border border-black/5 dark:border-white/5">
                           <div className="flex items-center gap-3">
                              <UserCheck className="w-4 h-4 text-green-500" />
                              <div>
                                <span className="font-bold">{typeof navigator !== 'undefined' ? navigator.platform : 'Current Device'}</span>
                                <p className="text-[10px] opacity-40 font-medium">Phiên hiện tại</p>
                              </div>
                           </div>
                           <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded">Đang hoạt động</span>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'admin' && (
            <div className="bg-white dark:bg-[#1E1E1E] rounded-3xl p-8 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-6 overflow-x-auto animate-in fade-in zoom-in-95">
               <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-lg text-[#1C1C1C] dark:text-white">{t('settings.tab.admin')}</h3>
                  <Button variant="outline" size="sm" onClick={() => refetchUsers()} className="rounded-xl h-8 text-[10px] font-black uppercase tracking-widest gap-2">
                    <RefreshCcw className="w-3 h-3" /> sync
                  </Button>
               </div>
               <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/5 dark:border-white/5">
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest">{t('sidebar.users')}</th>
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest">Role</th>
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest">Status</th>
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/5">
                    {users?.map((u: any) => (
                      <tr key={u.id} className="group hover:bg-[#F7F9FB] dark:hover:bg-white/5 transition-colors">
                        <td className="py-5">
                          <p className="font-bold text-sm">{u.fullName || 'No Name'}</p>
                          <p className="text-[10px] opacity-40 font-medium italic">{u.email}</p>
                        </td>
                        <td className="py-5">
                          <select 
                            value={u.role}
                            onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                            className="bg-[#1C1C1C]/5 dark:bg-white/5 rounded-lg px-2 py-1 outline-none border-none text-[10px] font-bold uppercase tracking-widest"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="HR">HR</option>
                            <option value="INTERVIEWER">INTERVIEWER</option>
                            <option value="EMPLOYEE">EMPLOYEE</option>
                          </select>
                        </td>
                        <td className="py-5">
                           <button 
                            onClick={() => handleUpdateUser(u.id, { isActive: !u.isActive })}
                            className={cn(
                              "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter transition-all",
                              u.isActive ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400"
                            )}
                           >
                             {u.isActive ? 'Active' : 'Disabled'}
                           </button>
                        </td>
                        <td className="py-5 text-right">
                           <Button variant="ghost" size="icon" className="h-9 w-9 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Trash2 className="w-4 h-4 text-red-500" />
                           </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
               </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
