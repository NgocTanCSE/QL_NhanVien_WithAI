'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { MapPin, Briefcase, Calendar, CheckCircle2, ChevronRight, UploadCloud, Loader2, FileText, X, User, UserCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Footer } from '@/components/layout/footer';
import { PublicHeader } from '@/components/layout/public-header';
import { formatDate } from '@/lib/date-utils';

interface JobDto {
  id: string;
  title: string;
  description: string;
  department: string;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string | null;
  headcount: number;
  createdAt: string;
  _count?: {
    applications: number;
  };
}

export default function JobDetailClient({ initialData, id }: { initialData?: JobDto, id: string }) {
  const [isApplying, setIsApplying] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '' });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [source, setSource] = useState('DIRECT');
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  
  const [isVerified, setIsVerified] = useState(false);
  const [isSendingVerification, setIsSendingVerification] = useState(false);
  const [isPolling, setIsPolling] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('ats_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setFormData({
        fullName: parsedUser.fullName || '',
        email: parsedUser.email || '',
        phone: parsedUser.phone || ''
      });
      setIsVerified(true);
    }
  }, []);

  useEffect(() => {
    let interval: any;
    if (isPolling && formData.email) {
      interval = setInterval(async () => {
        try {
          const res = await api.get(`/candidates/check-status?email=${formData.email}`);
          if (res.data.isVerified) {
            setIsVerified(true);
            setIsPolling(false);
            toast.success('Xác thực email thành công!', { description: 'Bây giờ bạn có thể nộp đơn.' });
          }
        } catch (e) {
          console.error('Polling error:', e);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isPolling, formData.email]);

  const handleOpenDialog = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setIsPolling(false);
    }
  };

  const handleSendVerification = async () => {
    if (!formData.email || !formData.email.includes('@')) {
      toast.error('Vui lòng nhập email hợp lệ');
      return;
    }

    setIsSendingVerification(true);
    try {
      await api.post('/candidates/send-verification', { 
        email: formData.email,
        fullName: formData.fullName 
      });
      setIsPolling(true);
      toast.info('Link xác thực đã được gửi!', { 
        description: 'Vui lòng kiểm tra hộp thư và nhấn vào link để tiếp tục.',
        duration: 10000 
      });
    } catch (err: any) {
      toast.error('Lỗi khi gửi mail', { description: err.response?.data?.message });
    } finally {
      setIsSendingVerification(false);
    }
  };

  const { data: job, isLoading } = useQuery<JobDto>({
    queryKey: ['job', id],
    queryFn: async () => {
      const res = await api.get(`/jobs/public/${id}`);
      return res.data;
    },
    initialData,
    enabled: !!id });

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isVerified) {
      toast.error('Email chưa được xác thực', { description: 'Vui lòng nhấn nút Xác thực email trước.' });
      return;
    }
    
    const nameRegex = /^[a-zA-ZÀ-ỹ\s]+$/;
    if (!nameRegex.test(formData.fullName)) {
      toast.error('Họ tên không hợp lệ', { description: 'Họ tên chỉ được chứa chữ cái và khoảng trắng.' });
      return;
    }

    if (formData.phone.length < 10 || formData.phone.length > 11 || !/^\d+$/.test(formData.phone)) {
      toast.error('Số điện thoại không hợp lệ', { description: 'SĐT phải từ 10-11 chữ số.' });
      return;
    }

    if (!cvFile) {
      toast.error('Thiếu hồ sơ CV', { description: 'Vui lòng tải lên file CV của bạn.' });
      return;
    }

    setIsApplying(true);
    try {
      const submitData = new FormData();
      submitData.append('jobId', id);
      submitData.append('fullName', formData.fullName);
      submitData.append('email', formData.email);
      submitData.append('phone', formData.phone);
      submitData.append('source', source);
      submitData.append('cv', cvFile);

      const res = await api.post('/applications/public/apply', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success(res.data.message || 'Nộp đơn thành công!', { 
        description: res.data.isUpdate ? 'Chúng tôi đã ghi nhận bản cập nhật hồ sơ của bạn.' : 'Chúng tôi sẽ sớm liên hệ lại với bạn.' 
      });
      setOpen(false);
      setFormData({ fullName: '', email: '', phone: '' });
      setCvFile(null);
    } catch (err: any) {
      toast.error('Lỗi khi nộp đơn', { 
        description: err.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại sau.' 
      });
    } finally {
      setIsApplying(false);
    }
  };

  const handle1ClickApply = async () => {
    setIsApplying(true);
    try {
      const res = await api.post('/applications/apply-with-profile', { jobId: id });
      toast.success(res.data.message || 'Nộp đơn thành công!', { 
        description: res.data.isUpdate ? 'Bản cập nhật hồ sơ Google của bạn đã được gửi.' : 'Hồ sơ Google của bạn đã được gửi tới nhà tuyển dụng.' 
      });
      setOpen(false);
    } catch (err: any) {
      toast.error('Không thể nộp đơn', { 
        description: err.response?.data?.message || 'Vui lòng thử lại sau.' 
      });
    } finally {
      setIsApplying(false);
    }
  };

  if (isLoading && !job) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!job) return <div className="text-center py-20 min-h-screen">Tin tuyển dụng không tồn tại</div>;

  return (
    <div className="min-h-screen pb-20">
      <PublicHeader />

      <div className="max-w-4xl mx-auto px-6 pt-12">
        <div className="animate-slide-up bg-card p-8 md:p-12 rounded-3xl shadow-xl shadow-primary/5 border border-border/50 mb-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-accent" />
          <h1 className="text-3xl md:text-5xl font-bold mb-6 text-foreground tracking-tight leading-tight">{job.title}</h1>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-muted-foreground mb-8 text-sm md:text-base">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary/70" /> TP.Hồ Chí Minh, VN
            </div>
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary/70" />
              {job.salaryMin && job.salaryMax
                ? `${new Intl.NumberFormat('vi-VN').format(job.salaryMin)}₫ - ${new Intl.NumberFormat('vi-VN').format(job.salaryMax)}₫`
                : 'Thỏa thuận'}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary/70" />
              Hạn chót: {formatDate(job.deadline)}
            </div>
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-primary/70" />
              Chỉ tiêu: {job.headcount || 1} người
            </div>
            <div className="flex items-center gap-2 bg-primary/5 px-3 py-1 rounded-full border border-primary/10">
              <User className="w-4 h-4 text-primary" />
              <span className="font-bold text-primary">{job._count?.applications || 0} người đã ứng tuyển</span>
            </div>
          </div>

          <Dialog open={open} onOpenChange={handleOpenDialog}>
            <DialogTrigger asChild>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button size="lg" className="rounded-full px-8 text-base shadow-lg hover:shadow-primary/30 group">
                  Ứng Tuyển Ngay <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                </Button>
                
                {user?.role === 'CANDIDATE' && (
                  <Button 
                    variant="outline" 
                    size="lg" 
                    onClick={(e) => {
                      e.stopPropagation();
                      handle1ClickApply();
                    }}
                    disabled={isApplying}
                    className="rounded-full border-primary/20 text-primary hover:bg-primary/5 px-8 flex items-center gap-2"
                  >
                    {isApplying ? <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full" /> : <CheckCircle2 className="w-5 h-5" />}
                    1-Click Apply (Google Profile)
                  </Button>
                )}
              </div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] glass rounded-3xl border-primary/20 p-6 md:p-8">
              <DialogHeader className="mb-4">
                <DialogTitle className="text-2xl text-gradient">Đơn Ứng Tuyển</DialogTitle>
                <DialogDescription className="text-base text-muted-foreground">Bạn đang ứng tuyển vị trí <span className="font-semibold text-foreground">{job.title}</span>.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleApply} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-muted-foreground">Họ và tên</Label>
                  <Input id="fullName" required className="glass border-primary/20 h-12" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} placeholder="Nguyễn Văn A" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-muted-foreground">Email</Label>
                  <div className="flex gap-2">
                    <Input 
                      id="email" 
                      type="email" 
                      required 
                      disabled={isVerified}
                      className={cn("glass border-primary/20 h-12 flex-1", isVerified && "bg-green-500/5 border-green-500/30 text-green-600 dark:text-green-400")} 
                      value={formData.email} 
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                      placeholder="nguyenvana@gmail.com" 
                    />
                    <Button 
                      type="button"
                      variant="outline"
                      disabled={isVerified || isSendingVerification || !formData.email}
                      onClick={handleSendVerification}
                      className={cn(
                        "h-12 px-4 rounded-xl border-primary/20 font-bold text-[10px] uppercase tracking-widest transition-all shrink-0",
                        isVerified ? "bg-green-500 text-white border-none cursor-default hover:bg-green-500" : "hover:bg-primary/5 hover:border-primary/40"
                      )}
                    >
                      {isSendingVerification ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      {isVerified ? (
                        <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Đã xác thực</span>
                      ) : isPolling ? (
                        "Đã gửi mail..."
                      ) : (
                        "Xác thực"
                      )}
                    </Button>
                  </div>
                  {isPolling && !isVerified && (
                    <p className="text-[10px] text-muted-foreground animate-pulse flex items-center gap-1.5 mt-1 ml-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                      Hệ thống đang chờ bạn nhấn vào link trong email...
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-muted-foreground">Số điện thoại</Label>
                  <Input id="phone" type="tel" required className="glass border-primary/20 h-12" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="0901234567" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cv" className="text-muted-foreground font-bold text-xs uppercase tracking-widest opacity-60">Upload CV (Dạng PDF)</Label>
                  <div className="relative group">
                    <div 
                      className={cn(
                        "glass border-2 border-dashed border-primary/20 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 hover:border-primary/40 transition-all cursor-pointer min-h-[140px]",
                        cvFile ? "bg-primary/5 border-primary/40" : ""
                      )}
                      role="button"
                      tabIndex={0}
                      onClick={() => !cvFile && document.getElementById('cv-upload')?.click()}
                      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !cvFile) { e.preventDefault(); document.getElementById('cv-upload')?.click(); } }}
                    >
                      {cvFile ? (
                        <div className="flex items-center gap-3 p-4 bg-white/50 dark:bg-white/5 rounded-2xl border border-primary/10 w-full animate-in zoom-in-95 duration-300">
                          <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center shrink-0">
                            <FileText className="w-6 h-6 text-red-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold truncate text-[#1C1C1C] dark:text-white">{cvFile.name}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">
                              {(cvFile.size / 1024 / 1024).toFixed(2)} MB • PDF Ready
                            </p>
                          </div>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-full hover:bg-red-500/10 hover:text-red-500"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCvFile(null);
                            }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-1 transition-transform group-hover:scale-110">
                            <UploadCloud className="w-6 h-6 text-primary" />
                          </div>
                          <p className="text-sm font-bold text-primary italic">Nhấn để chọn file CV của bạn</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Hỗ trợ định dạng PDF, tối đa 5MB</p>
                        </>
                      )}
                    </div>
                    <input 
                      id="cv-upload" 
                      type="file" 
                      accept=".pdf"
                      className="hidden" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setCvFile(file);
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="source" className="text-muted-foreground">Bạn biết tin tuyển dụng này qua đâu?</Label>
                  <select
                    id="source"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="glass border-primary/20 h-12 w-full rounded-xl px-4 text-sm bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    <option value="DIRECT">Truy cập trực tiếp</option>
                    <option value="FACEBOOK">Facebook</option>
                    <option value="LINKEDIN">LinkedIn</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
                <Button 
                  type="submit" 
                  disabled={isApplying || !isVerified} 
                  className={cn(
                    "w-full rounded-full h-12 mt-4 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg text-white font-bold uppercase tracking-widest text-xs transition-all",
                    !isVerified && "opacity-50 cursor-not-allowed grayscale"
                  )}
                >
                  {isApplying ? <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2" /> : null}
                  {!isVerified ? "Vui lòng xác thực email để nộp đơn" : "Nộp Đơn Ứng Tuyển"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="animate-slide-up prose prose-neutral dark:prose-invert max-w-none prose-h3:text-primary prose-a:text-accent prose-li:marker:text-primary/50 text-foreground/90 bg-card p-8 md:p-12 rounded-3xl shadow-sm border border-border/30" style={{ animationDelay: '0.1s' }}
          dangerouslySetInnerHTML={{ __html: job.description }}
        />

        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="glass-card flex items-center gap-4">
            <CheckCircle2 className="w-8 h-8 text-primary shrink-0" />
            <div>
              <h4 className="font-semibold text-lg">Quy trình nhanh chóng</h4>
              <p className="text-sm text-muted-foreground">Bạn sẽ nhận được phản hồi trong vòng 48h từ khi gửi hồ sơ.</p>
            </div>
          </div>
          <div className="glass-card flex items-center gap-4">
            <CheckCircle2 className="w-8 h-8 text-accent shrink-0" />
            <div>
              <h4 className="font-semibold text-lg">Phỏng vấn linh hoạt</h4>
              <p className="text-sm text-muted-foreground">Hỗ trợ phỏng vấn Online/Offline tùy thuộc vào vị trí của bạn.</p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
