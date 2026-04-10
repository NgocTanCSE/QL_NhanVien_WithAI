'use client';

export const dynamic = 'force-dynamic';

import { useParams, useRouter, usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, MapPin, Briefcase, Calendar, CheckCircle2, ChevronRight, UploadCloud, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Footer } from '@/components/layout/footer';

// Shared type mock
interface JobDto {
  id: string;
  title: string;
  description: string;
  department: string;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string | null;
  createdAt: string;
}

export default function JobDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const pathname = usePathname();
  const [isApplying, setIsApplying] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '' });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('ats_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      // Pre-fill form if user is logged in
      setFormData({
        fullName: parsedUser.fullName || '',
        email: parsedUser.email || '',
        phone: parsedUser.phone || ''
      });
    }
  }, []);

  const handleOpenDialog = (isOpen: boolean) => {
    if (isOpen && !user) {
      toast.info('Vui lòng đăng nhập để ứng tuyển');
      router.push(`/login?redirect=${pathname}`);
      return;
    }
    setOpen(isOpen);
  };

  const { data: job, isLoading } = useQuery<JobDto>({
    queryKey: ['job', id],
    queryFn: async () => {
      const res = await api.get(`/jobs/public/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 1. Validate Name (No numbers or special characters)
    const nameRegex = /^[a-zA-ZÀ-ỹ\s]+$/;
    if (!nameRegex.test(formData.fullName)) {
      toast.error('Họ tên không hợp lệ', { description: 'Họ tên chỉ được chứa chữ cái và khoảng trắng.' });
      return;
    }

    // 2. Validate Phone (10-11 digits)
    if (formData.phone.length < 10 || formData.phone.length > 11 || !/^\d+$/.test(formData.phone)) {
      toast.error('Số điện thoại không hợp lệ', { description: 'SĐT phải từ 10-11 chữ số.' });
      return;
    }

    // 3. Validate CV File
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
      submitData.append('cv', cvFile);

      await api.post('/applications/public/apply', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Nộp đơn thành công!', { description: 'Chúng tôi sẽ sớm liên hệ lại với bạn.' });
      setOpen(false);
      setFormData({ fullName: '', email: '', phone: '' });
      setCvFile(null);
    } finally {
      setIsApplying(false);
    }
  };

  const handle1ClickApply = async () => {
    setIsApplying(true);
    try {
      await api.post('/applications/apply-with-profile', { jobId: id });
      toast.success('Nộp đơn thành công!', { 
        description: 'Hồ sơ Google của bạn đã được gửi tới nhà tuyển dụng.' 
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

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!job) return <div className="text-center py-20 min-h-screen">Tin tuyển dụng không tồn tại</div>;

  return (
    <div className="min-h-screen pb-20">
      <div className="glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between shadow-sm">
        <Link href="/jobs" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-5 h-5" /> Trở lại danh sách
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="hidden sm:flex border-primary/20 text-primary">{job.department}</Badge>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 pt-12">
        {/* Job Header */}
        <div className="animate-slide-up bg-card p-8 md:p-12 rounded-3xl shadow-xl shadow-primary/5 border border-border/50 mb-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-accent" />
          <h1 className="text-3xl md:text-5xl font-bold mb-6 text-foreground tracking-tight leading-tight">{job.title}</h1>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-muted-foreground mb-8 text-sm md:text-base">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary/70" /> TP.Hồ Chí Minh, VN
            </div>
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary/70" />
              {job.salaryMin && job.salaryMax ? `$${job.salaryMin} - $${job.salaryMax}` : 'Thỏa thuận'}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary/70" />
              Hạn chót: {job.deadline ? new Date(job.deadline).toLocaleDateString('vi-VN') : 'Không giới hạn'}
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
                  <Input id="email" type="email" required className="glass border-primary/20 h-12" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="nguyenvana@gmail.com" />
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
                        "glass border-2 border-dashed border-primary/20 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 hover:border-primary/40 transition-all cursor-pointer",
                        cvFile ? "bg-primary/5" : ""
                      )}
                      onClick={() => document.getElementById('cv-upload')?.click()}
                    >
                      <UploadCloud className={cn("w-8 h-8 text-primary transition-transform", !cvFile && "animate-bounce")} />
                      <p className="text-xs font-bold text-primary italic">
                        {cvFile ? cvFile.name : 'Nhấn để chọn file CV của bạn'}
                      </p>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Hỗ trợ định dạng PDF, tối đa 5MB</p>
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
                <Button type="submit" disabled={isApplying} className="w-full rounded-full h-12 mt-4 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg text-white font-bold uppercase tracking-widest text-xs">
                  {isApplying ? <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2" /> : null}
                  Nộp Đơn Ứng Tuyển
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Job Description HTML rendering */}
        <div className="animate-slide-up prose prose-neutral dark:prose-invert max-w-none prose-h3:text-primary prose-a:text-accent prose-li:marker:text-primary/50 text-foreground/90 bg-card p-8 md:p-12 rounded-3xl shadow-sm border border-border/30" style={{ animationDelay: '0.1s' }}
          dangerouslySetInnerHTML={{ __html: job.description }}
        />

        {/* Features banner */}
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
