'use client';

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
  CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

export default function SettingsPage() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success('Đã lưu thay đổi cài đặt');
    }, 1000);
  };

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1C1C1C]">Cài đặt Hệ thống</h2>
        <p className="text-sm text-[#1C1C1C]/40 mt-1">Quản lý tài khoản và tùy chỉnh trải nghiệm của bạn</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Navigation Tabs (Vertical) */}
        <div className="space-y-1">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#1C1C1C] text-white text-sm font-bold transition-all">
            <User className="w-4 h-4" /> Hồ sơ cá nhân
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[#1C1C1C]/60 hover:bg-[#1C1C1C]/5 text-sm font-bold transition-all">
            <Bell className="w-4 h-4" /> Thông báo
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[#1C1C1C]/60 hover:bg-[#1C1C1C]/5 text-sm font-bold transition-all">
            <Shield className="w-4 h-4" /> Bảo mật
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[#1C1C1C]/60 hover:bg-[#1C1C1C]/5 text-sm font-bold transition-all">
            <Globe className="w-4 h-4" /> Ngôn ngữ
          </button>
        </div>

        {/* Settings Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-[#1C1C1C]/5 shadow-sm space-y-6">
            <div className="flex items-center gap-4 border-b border-[#1C1C1C]/5 pb-6">
              <div className="w-16 h-16 rounded-3xl bg-[#E5ECF6] flex items-center justify-center text-2xl font-bold text-[#1C1C1C]/40">
                {user?.email?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4 className="font-bold text-[#1C1C1C]">{user?.email}</h4>
                <p className="text-xs text-[#1C1C1C]/40 font-medium">Vai trò: <span className="text-[#1C1C1C] uppercase">{user?.role}</span></p>
              </div>
              <Button variant="outline" className="ml-auto h-9 text-xs font-bold rounded-xl border-[#1C1C1C]/5 hover:bg-[#1C1C1C]/5 px-4">Thay đổi ảnh</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-bold text-[#1C1C1C]/60 uppercase tracking-widest pl-1">Họ và Tên</Label>
                <Input defaultValue="Admin ATS" className="h-11 bg-[#F7F9FB] border-none rounded-2xl px-4 text-sm font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-bold text-[#1C1C1C]/60 uppercase tracking-widest pl-1">Email liên hệ</Label>
                <Input defaultValue={user?.email} className="h-11 bg-[#F7F9FB] border-none rounded-2xl px-4 text-sm font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10" />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold text-[#1C1C1C]/60 uppercase tracking-widest pl-1">Giới thiệu ngắn</Label>
              <textarea 
                className="w-full min-h-[100px] bg-[#F7F9FB] border-none rounded-2xl p-4 text-sm font-medium focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10 resize-none"
                placeholder="Viết vài dòng về bản thân..."
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#1C1C1C]/5">
              <div className="flex items-center gap-2">
                 <Moon className="w-4 h-4 text-[#1C1C1C]/40" />
                 <span className="text-sm font-medium text-[#1C1C1C]/60">Chế độ tối (Dark Mode)</span>
              </div>
              <div className="w-10 h-5 bg-[#1C1C1C]/5 rounded-full relative cursor-pointer group">
                 <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm group-hover:translate-x-0.5 transition-all"></div>
              </div>
            </div>

            <div className="pt-4">
              <Button 
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 h-12 rounded-2xl font-bold uppercase tracking-widest text-xs flex items-center gap-2 shadow-lg shadow-[#1C1C1C]/10"
              >
                {saving ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Save className="w-4 h-4" />}
                Lưu Thay Đổi
              </Button>
            </div>
          </div>

          <div className="bg-rose-50 rounded-3xl p-6 border border-rose-100 flex items-center justify-between">
             <div>
                <h4 className="text-sm font-bold text-rose-900">Xóa tài khoản</h4>
                <p className="text-xs text-rose-700/60 mt-0.5">Hành động này không thể hoàn tác. Mọi dữ liệu sẽ bị xóa vĩnh viễn.</p>
             </div>
             <Button variant="ghost" className="text-rose-600 hover:bg-rose-100 font-bold text-xs">Xóa ngay</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
