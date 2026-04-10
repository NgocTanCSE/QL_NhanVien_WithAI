'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Search, Zap, Code, Laptop, Sparkles, Loader2, Star, Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";
import { Footer } from "@/components/layout/footer";
import api from "@/lib/api";

export default function Home() {
  const { data: jobs, isLoading } = useQuery<any[]>({
    queryKey: ['featured-jobs'],
    queryFn: async () => {
      const res = await api.get('/jobs/public');
      // Lọc các job nổi bật hoặc lấy 3 cái mới nhất
      return res.data;
    }
  });

  const featuredJobs = jobs?.filter(j => j.isFeatured).slice(0, 3) || [];
  const displayJobs = featuredJobs.length > 0 ? featuredJobs : jobs?.slice(0, 3) || [];

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F9FB]">
      {/* SnowUI Header */}
      <nav className="h-16 px-12 flex justify-between items-center bg-white/80 backdrop-blur-sm sticky top-0 z-50 border-b border-[#1C1C1C]/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-lg shadow-sm">
            A
          </div>
          <span className="font-bold text-xl tracking-tight text-[#1C1C1C]">ATS Premium</span>
        </div>
        <div className="flex items-center gap-8">
          <Link href="/jobs" className="text-sm font-medium text-[#1C1C1C]/60 hover:text-[#1C1C1C] transition-colors">
            Tuyển Dụng
          </Link>
          <Link href="/login">
            <Button variant="outline" className="rounded-lg border-[#1C1C1C]/10 text-[#1C1C1C] hover:bg-[#F7F9FB] transition-all px-6">
              Đăng nhập
            </Button>
          </Link>
        </div>
      </nav>

      <main className="flex-1">
        {/* Modern Clean Hero */}
        <section className="relative px-6 pt-24 pb-32 flex flex-col items-center justify-center text-center">
          {/* Subtle background element */}
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[#E3F5FF]/40 rounded-full blur-[120px] -z-10" />

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E3F5FF] text-[#1C1C1C] text-xs font-semibold mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Sparkles className="w-3.5 h-3.5" />
            Chúng tôi đang mở {jobs?.length || 0}+ vị trí mới!
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-[#1C1C1C] max-w-4xl mb-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            Định Hình Tương Lai Cùng <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1C1C1C] via-[#1C1C1C]/60 to-[#1C1C1C]">Visionary</span>
          </h1>
          
          <p className="text-lg md:text-xl text-[#949494] max-w-2xl mb-12 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-200">
            Khám phá cơ hội nghề nghiệp tại công ty công nghệ hàng đầu thế giới. Chúng tôi tìm kiếm những cá nhân đam mê sáng tạo và kiến tạo sự khác biệt.
          </p>

          <Link href="/jobs" className="mb-24 animate-in fade-in slide-in-from-bottom-16 duration-1000 delay-300">
            <Button size="lg" className="rounded-xl bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white px-10 h-14 text-base font-semibold group shadow-xl shadow-[#1C1C1C]/10">
              Xem Vị Trí Tuyển Dụng
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>

          {/* Feature/Job Cards Injected with Real Data */}
          <div className="w-full max-w-6xl">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-[#1C1C1C]">Vị trí nổi bật</h2>
              <Link href="/jobs" className="text-sm font-bold text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors flex items-center gap-1">
                Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]/20" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full animate-in fade-in slide-in-from-bottom-20 duration-1000 delay-500">
                {displayJobs.map((job, i) => (
                  <Link href={`/jobs/${job.id}`} key={job.id}>
                    <div className="snow-card group relative text-left h-full flex flex-col border border-transparent hover:border-[#1C1C1C]/5 hover:shadow-xl hover:shadow-[#1C1C1C]/5 transition-all cursor-pointer">
                      {job.isFeatured && (
                        <div className="absolute top-6 right-6 bg-yellow-400 text-[10px] text-[#1C1C1C] px-2 py-0.5 rounded-full font-black flex items-center gap-1 shadow-sm">
                          <Star className="w-2.5 h-2.5 fill-current" /> NỔI BẬT
                        </div>
                      )}
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center text-[#1C1C1C] mb-6 transition-transform group-hover:scale-110 shadow-sm border border-white/50",
                        ["bg-[#E3F5FF]", "bg-[#E5ECF6]", "bg-[#FFD384]"][i % 3]
                      )}>
                        {i % 3 === 0 ? <Code className="w-6 h-6" /> : i % 3 === 1 ? <Laptop className="w-6 h-6" /> : <Briefcase className="w-6 h-6" />}
                      </div>
                      <h3 className="font-bold text-xl text-[#1C1C1C] mb-2">{job.title}</h3>
                      <div className="text-[10px] font-black uppercase tracking-widest text-[#1C1C1C]/30 mb-4">{job.department}</div>
                      <p className="text-[#949494] text-sm leading-relaxed mb-6 line-clamp-2">
                        Gia nhập đội ngũ {job.title} tại Visionary để cùng chúng tôi kiến tạo các giải pháp đột phá.
                      </p>
                      <div className="mt-auto pt-4 flex items-center text-sm font-bold text-[#1C1C1C] group/link">
                        Ứng tuyển ngay 
                        <ArrowRight className="ml-2 w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

