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
  CheckCircle2,
  Zap,
  MoreVertical,
  ShieldAlert,
  Trash2,
  RefreshCcw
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
  const [activeTab, setActiveTab] = useState<'profile' | 'admin'>('profile');
  const isAdmin = authUser?.role === 'ADMIN';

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
    }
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
      toast.success('Updated user successfully');
      refetchUsers();
    } catch (err) {
      toast.error('Failed to update user');
    }
  };

  if (isLoading) return <div className="p-20 text-center text-xs font-bold uppercase tracking-widest opacity-20">{t('settings.desc')}...</div>;

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1C1C1C] dark:text-white">{t('settings.title')}</h2>
        <p className="text-sm text-[#1C1C1C]/40 dark:text-white/40 mt-1">{t('settings.desc')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Navigation Tabs (Vertical) */}
        <div className="space-y-1">
          <button 
            onClick={() => setActiveTab('profile')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all text-left",
              activeTab === 'profile' ? "bg-[#1C1C1C] dark:bg-white text-white dark:text-black" : "text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5"
            )}
          >
            <User className="w-4 h-4" /> {t('settings.tab.profile')}
          </button>
          
          {isAdmin && (
            <button 
              onClick={() => setActiveTab('admin')}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all text-left",
                activeTab === 'admin' ? "bg-[#1C1C1C] dark:bg-white text-white dark:text-black" : "text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5"
              )}
            >
              <ShieldAlert className="w-4 h-4" /> {language === 'vi' ? 'Quản lý người dùng' : 'User Mgmt'}
            </button>
          )}

          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5 text-sm font-bold transition-all text-left">
            <Bell className="w-4 h-4" /> {t('settings.tab.notifications')}
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[#1C1C1C]/60 dark:text-white/60 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5 text-sm font-bold transition-all text-left">
            <Shield className="w-4 h-4" /> {t('settings.tab.security')}
          </button>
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
          {activeTab === 'profile' ? (
            <div className="bg-white dark:bg-[#282828] rounded-3xl p-8 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-6">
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
                <div 
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className={cn("w-10 h-5 rounded-full relative cursor-pointer group transition-colors", theme === 'dark' ? "bg-green-500" : "bg-[#1C1C1C]/5 dark:bg-white/5")}
                >
                  <div className={cn("absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all", theme === 'dark' ? "left-[22px]" : "left-0.5")}></div>
                </div>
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
                    } catch (err) {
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
            </div>
          ) : (
            <div className="bg-white dark:bg-[#282828] rounded-3xl p-8 border border-[#1C1C1C]/5 dark:border-white/5 shadow-sm space-y-6 overflow-x-auto">
               <h3 className="font-bold text-lg mb-4">{language === 'vi' ? 'Danh sách người dùng' : 'User Management'}</h3>
               <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/5 dark:border-white/5">
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest">{language === 'vi' ? 'Người dùng' : 'User'}</th>
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest">{language === 'vi' ? 'Vai trò' : 'Role'}</th>
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest">{language === 'vi' ? 'Trạng thái' : 'Status'}</th>
                      <th className="pb-4 font-bold opacity-40 uppercase text-[10px] tracking-widest text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/5">
                    {users?.map((u: any) => (
                      <tr key={u.id} className="group">
                        <td className="py-4">
                          <p className="font-bold">{u.fullName || 'No Name'}</p>
                          <p className="text-[10px] opacity-40">{u.email}</p>
                        </td>
                        <td className="py-4 text-[10px] font-bold">
                          <select 
                            value={u.role}
                            onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                            className="bg-primary/5 rounded px-2 py-1 outline-none border-none uppercase tracking-widest"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="HR">HR</option>
                            <option value="INTERVIEWER">INTERVIEWER</option>
                          </select>
                        </td>
                        <td className="py-4">
                           <button 
                            onClick={() => handleUpdateUser(u.id, { isActive: !u.isActive })}
                            className={cn(
                              "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-tighter",
                              u.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                            )}
                           >
                             {u.isActive ? (language === 'vi' ? 'Hoạt động' : 'Active') : (language === 'vi' ? 'Vô hiệu' : 'Disabled')}
                           </button>
                        </td>
                        <td className="py-4 text-right">
                           <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreVertical className="w-4 h-4" />
                           </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
               </table>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="bg-rose-50 dark:bg-rose-950/20 rounded-3xl p-6 border border-rose-100 dark:border-rose-900/40 flex items-center justify-between">
               <div>
                  <h4 className="text-sm font-bold text-rose-900 dark:text-rose-400">Xóa tài khoản</h4>
                  <p className="text-xs text-rose-700/60 dark:text-rose-500/60 mt-0.5">Hành động này không thể hoàn tác.</p>
               </div>
               <Button variant="ghost" className="text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900/20 font-bold text-xs">Xóa ngay</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
