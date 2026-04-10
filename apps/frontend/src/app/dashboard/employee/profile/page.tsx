'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Save, User, Building2, Briefcase, Calendar, CreditCard, Receipt, MapPin, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';

export default function EmployeeProfilePage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    fullName: '',
    department: '',
    position: '',
    bankAccount: '',
    taxCode: '',
    address: ''
  });

  const { data: profile, isLoading } = useQuery<any>({
    queryKey: ['my-profile'],
    queryFn: async () => {
      const res = await api.get('/employees/profile');
      return res.data;
    },
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        fullName: profile.fullName || '',
        department: profile.employeeProfile?.department || '',
        position: profile.employeeProfile?.position || '',
        bankAccount: profile.employeeProfile?.bankAccount || '',
        taxCode: profile.employeeProfile?.taxCode || '',
        address: profile.employeeProfile?.address || ''
      });
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put('/employees/profile', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      toast.success('Đã lưu thông tin hồ sơ thành công!');
    },
    onError: () => toast.error('Lỗi khi lưu thông tin. Vui lòng thử lại.')
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) return <div className="p-8 text-center text-[#1C1C1C]/40">Đang tải hồ sơ...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1C1C]">Hồ sơ cá nhân</h2>
          <p className="text-xs font-medium text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Cập nhật thông tin nhân sự và thuế</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column - Readonly Info */}
        <div className="col-span-1 space-y-6">
          <div className="bg-white rounded-[24px] border border-[#1C1C1C]/5 overflow-hidden shadow-sm p-6 flex flex-col items-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-indigo-500/30 mb-4">
              {profile?.fullName?.charAt(0) || 'U'}
            </div>
            <h3 className="font-bold text-lg text-center text-[#1C1C1C]">{profile?.fullName || profile?.email}</h3>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full mt-2">
              {profile?.employeeProfile?.employeeCode || 'Chưa cấp mã'}
            </p>
            <div className="w-full h-px bg-[#1C1C1C]/5 my-6" />
            <div className="w-full space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <User className="w-4 h-4 text-[#1C1C1C]/40" />
                <span className="font-semibold text-[#1C1C1C]/80">{profile?.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-[#1C1C1C]/40" />
                <span className="font-semibold text-[#1C1C1C]/80">
                  Ngày vào làm: {profile?.employeeProfile?.joinDate ? new Date(profile.employeeProfile.joinDate).toLocaleDateString('vi-VN') : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Edit Form */}
        <div className="col-span-1 md:col-span-2">
          <div className="bg-white rounded-[24px] border border-[#1C1C1C]/5 shadow-sm p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div className="space-y-4">
                <h4 className="text-sm font-bold border-b border-[#1C1C1C]/5 pb-2 text-[#1C1C1C]/80 uppercase tracking-widest">Thông tin Công việc</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-[#1C1C1C]/40"/> Họ và tên</Label>
                    <Input 
                      value={formData.fullName} 
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})} 
                      className="bg-gray-50/50"
                    />
                  </div>
                  <div className="hidden md:block"></div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[#1C1C1C]/40"/> Phòng ban</Label>
                    <Input 
                      value={formData.department} 
                      onChange={(e) => setFormData({...formData, department: e.target.value})} 
                      placeholder="VD: Phòng IT"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2"><Briefcase className="w-3.5 h-3.5 text-[#1C1C1C]/40"/> Chức vụ</Label>
                    <Input 
                      value={formData.position} 
                      onChange={(e) => setFormData({...formData, position: e.target.value})} 
                      placeholder="VD: Frontend Developer"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4">
                <h4 className="text-sm font-bold border-b border-[#1C1C1C]/5 pb-2 text-[#1C1C1C]/80 uppercase tracking-widest">Thông tin Thanh toán & Liên hệ</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2"><CreditCard className="w-3.5 h-3.5 text-[#1C1C1C]/40"/> Số tài khoản Ngân hàng</Label>
                    <Input 
                      value={formData.bankAccount} 
                      onChange={(e) => setFormData({...formData, bankAccount: e.target.value})} 
                      placeholder="VD: 190xxxx - Techcombank"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2"><Receipt className="w-3.5 h-3.5 text-[#1C1C1C]/40"/> Mã số thuế cá nhân</Label>
                    <Input 
                      value={formData.taxCode} 
                      onChange={(e) => setFormData({...formData, taxCode: e.target.value})} 
                      placeholder="Mã số thuế"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[#1C1C1C]/40"/> Địa chỉ hiện tại</Label>
                    <Input 
                      value={formData.address} 
                      onChange={(e) => setFormData({...formData, address: e.target.value})} 
                      placeholder="Địa chỉ thường trú/tạm trú"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex justify-end">
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending} 
                  className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-8 h-10 font-bold text-xs uppercase tracking-widest flex items-center gap-2"
                >
                  {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
