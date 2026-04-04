'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, MapPin, Briefcase, Clock, ArrowRight, ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface JobPostingDto {
  id: string;
  title: string;
  department: string;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string | null;
}

export default function JobsPage() {
  const [search, setSearch] = useState('');

  const { data: jobs, isLoading } = useQuery<JobPostingDto[]>({
    queryKey: ['public-jobs'],
    queryFn: async () => {
      const res = await api.get('/jobs/public');
      return res.data;
    },
  });

  const filtered = jobs?.filter(job => 
    job.title.toLowerCase().includes(search.toLowerCase()) || 
    job.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col">
      {/* SnowUI Header */}
      <nav className="h-16 px-12 flex justify-between items-center bg-white/80 backdrop-blur-sm sticky top-0 z-50 border-b border-[#1C1C1C]/5">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-lg shadow-sm">
            A
          </div>
          <span className="font-bold text-xl tracking-tight text-[#1C1C1C]">ATS Premium</span>
        </Link>
        <div className="flex items-center gap-8">
          <Link href="/jobs" className="text-sm font-bold text-[#1C1C1C] transition-colors border-b-2 border-[#1C1C1C] pb-0.5">
            Tuyển Dụng
          </Link>
          <Link href="/login">
            <Button variant="outline" className="rounded-lg border-[#1C1C1C]/10 text-[#1C1C1C] hover:bg-[#F7F9FB] px-6">
              Đăng nhập HR
            </Button>
          </Link>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 pt-16 pb-24">
        {/* Page Header */}
        <div className="flex flex-col items-center text-center mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
           <Link href="/" className="flex items-center gap-1 text-xs font-bold text-[#949494] hover:text-[#1C1C1C] transition-colors mb-6 group">
             <ChevronLeft className="w-3.5 h-3.5" /> QUAY LẠI TRANG CHỦ
           </Link>
           <h1 className="text-4xl md:text-6xl font-bold text-[#1C1C1C] tracking-tight mb-4">Cơ Hội Nghề Nghiệp</h1>
           <p className="text-[#949494] text-lg max-w-2xl mb-10">
             Tham gia cùng chúng tôi để tạo ra những sản phẩm thay đổi cuộc sống hàng triệu người sử dụng.
           </p>
           
           <div className="relative w-full max-w-xl group">
             <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#1C1C1C]/20 group-focus-within:text-[#1C1C1C]/60 transition-colors" />
             <Input 
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               placeholder="Tìm kiếm vị trí, phòng ban..." 
               className="h-14 pl-12 bg-white border-[#1C1C1C]/10 rounded-xl text-lg shadow-sm focus-visible:ring-[#1C1C1C]/10 focus-visible:ring-1"
             />
           </div>
        </div>

        {/* Jobs Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="animate-spin w-10 h-10 rounded-full border-2 border-[#1C1C1C] border-t-transparent"></div>
            <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Đang tải dữ liệu...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {filtered?.map((job) => {
              const salaryFormat = job.salaryMin && job.salaryMax 
                ? `$${job.salaryMin.toLocaleString()} - $${job.salaryMax.toLocaleString()}`
                : 'Thỏa thuận';
                
              return (
                <div key={job.id} className="snow-card flex flex-col h-full group hover:shadow-xl hover:shadow-[#1C1C1C]/5 transition-all">
                  <div className="mb-6">
                    <div className="flex justify-between items-start mb-4">
                      <Badge className="bg-[#E3F5FF] text-[#1C1C1C] border-none font-bold text-[10px] px-2.5 py-1 uppercase rounded-md shadow-none hover:bg-[#E3F5FF]">
                        {job.department}
                      </Badge>
                      {new Date(job.deadline || '').getTime() - Date.now() < 7 * 86400000 && (
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-red-50 text-red-500 text-[10px] font-bold uppercase">
                          <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Gấp
                        </div>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-[#1C1C1C] leading-tight group-hover:text-[#1C1C1C]/70 transition-colors">
                      {job.title}
                    </h3>
                  </div>

                  <div className="flex-1 space-y-3 mb-8">
                     <div className="flex items-center gap-2.5 text-sm text-[#949494]">
                       <Briefcase className="w-4 h-4 text-[#1C1C1C]/20" /> 
                       <span className="font-medium">{salaryFormat}</span>
                     </div>
                     <div className="flex items-center gap-2.5 text-sm text-[#949494]">
                       <MapPin className="w-4 h-4 text-[#1C1C1C]/20" /> 
                       <span className="font-medium">TP.Hồ Chí Minh</span>
                     </div>
                     <div className="flex items-center gap-2.5 text-sm text-[#949494]">
                       <Clock className="w-4 h-4 text-[#1C1C1C]/20" /> 
                       <span className="font-medium">Hạn: {new Date(job.deadline || '').toLocaleDateString('vi-VN')}</span>
                     </div>
                  </div>

                  <Link href={`/jobs/${job.id}`} className="mt-auto">
                    <Button className="w-full h-11 rounded-lg border-[#1C1C1C]/10 text-[#1C1C1C] hover:bg-[#1C1C1C] hover:text-white transition-all font-bold text-xs uppercase tracking-wider" variant="outline">
                      Chi Tiết Vai Trò
                      <ArrowRight className="ml-2 w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </div>
              );
            })}
            
            {filtered?.length === 0 && (
              <div className="col-span-full py-32 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-full bg-[#1C1C1C]/5 flex items-center justify-center mb-6">
                   <Search className="w-8 h-8 text-[#1C1C1C]/20" />
                </div>
                <h3 className="text-xl font-bold text-[#1C1C1C] mb-2">Không tìm thấy vị trí phù hợp</h3>
                <p className="text-[#949494] max-w-xs">Thử tìm kiếm với từ khóa khác hoặc quay lại sau nhé.</p>
                <Button variant="link" onClick={() => setSearch('')} className="mt-4 text-[#1C1C1C] font-bold">
                  Xóa bộ lọc
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Minimalism Footer */}
      <footer className="mt-auto bg-white border-t border-[#1C1C1C]/5 py-10 px-12 text-center flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">© 2026 ATS System</p>
        <div className="flex gap-8 text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">
           <Link href="/" className="hover:text-[#1C1C1C] transition-colors">Về chúng tôi</Link>
           <Link href="/dashboard" className="hover:text-[#1C1C1C] transition-colors">Admin Portal</Link>
        </div>
      </footer>
    </div>
  );
}
