'use client';

export const dynamic = 'force-dynamic';

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Code, Laptop, Sparkles, Loader2, Star, Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";
import { Footer } from "@/components/layout/footer";
import { PublicHeader } from "@/components/layout/public-header";
import api from "@/lib/api";

export default function Home() {
  const { data: jobs, isLoading } = useQuery<any[]>({
    queryKey: ['featured-jobs'],
    queryFn: async () => {
      const res = await api.get('/jobs/public');
      return res.data;
    }
  });

  const featuredJobs = jobs?.filter(j => j.isFeatured).slice(0, 3) || [];
  const displayJobs = featuredJobs.length > 0 ? featuredJobs : jobs?.slice(0, 3) || [];

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F9FB]">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative px-6 pt-24 pb-28 flex flex-col items-center justify-center text-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,theme(color.secondary)/0.6,transparent_60%),radial-gradient(ellipse_at_bottom_right,theme(color.secondary)/0.4,transparent_60%)]"
          />

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary text-foreground text-xs font-medium mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Sparkles className="w-3.5 h-3.5" />
            {jobs?.length ? `Đang mở ${jobs.length} vị trí mới` : 'Cơ hội nghề nghiệp đang chờ bạn'}
          </div>

          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground max-w-4xl mb-6 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            Kết nối tài năng với cơ hội <br />
            <span className="text-foreground">thông qua nền tảng tuyển dụng thông minh</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-12 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-200">
            Nền tảng ATS Premium tích hợp AI giúp tự động hoá quy trình lọc hồ sơ, chấm điểm ứng viên và tối ưu quy trình tuyển dụng.
          </p>

          <Link href="/jobs" className="mb-20 animate-in fade-in slide-in-from-bottom-16 duration-1000 delay-300">
            <Button
              size="lg"
              className="rounded-[12px] bg-foreground hover:bg-foreground/90 text-background px-10 h-13 text-base font-semibold group shadow-lg"
            >
              Xem vị trí tuyển dụng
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
                        Gia nhập đội ngũ {job.title} tại ATS Premium để cùng chúng tôi kiến tạo các giải pháp đột phá.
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

