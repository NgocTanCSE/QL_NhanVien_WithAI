import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Search, Zap, Code, Laptop, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Home() {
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
              Đăng nhập HR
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
            Chúng tôi đang mở 15+ vị trí mới!
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-[#1C1C1C] max-w-4xl mb-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            Định Hình Tương Lai Cùng <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1C1C1C] via-[#1C1C1C]/60 to-[#1C1C1C]">Đội Ngũ Tinh Hoa</span>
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

          {/* Feature/Job Cards in SnowUI Style */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl animate-in fade-in slide-in-from-bottom-20 duration-1000 delay-500">
            {[
              { 
                title: 'Backend Engineer', 
                desc: 'Xây dựng hệ thống hiệu năng cao, chịu tải lớn với NestJS, Go, Redis.', 
                icon: Code,
                color: 'bg-[#E3F5FF]'
              },
              { 
                title: 'React / Next.js Dev', 
                desc: 'Kiến tạo trải nghiệm người dùng tuyệt đẹp với React Server Components.', 
                icon: Laptop,
                color: 'bg-[#E5ECF6]',
                hot: true
              },
              { 
                title: 'Growth Manager', 
                desc: 'Dẫn dắt chiến lược tăng trưởng, tối ưu hoá vòng đời người dùng.', 
                icon: Zap,
                color: 'bg-[#FFD384]'
              },
            ].map((job, i) => (
              <div key={i} className="snow-card group relative text-left flex flex-col">
                {job.hot && (
                  <div className="absolute top-6 right-6 bg-[#1C1C1C] text-[10px] text-white px-2 py-0.5 rounded-full font-bold">HOT</div>
                )}
                <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-[#1C1C1C] mb-6 transition-transform group-hover:scale-110", job.color)}>
                  <job.icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-xl text-[#1C1C1C] mb-3">{job.title}</h3>
                <p className="text-[#949494] text-sm leading-relaxed mb-6">{job.desc}</p>
                <div className="mt-auto pt-4 flex items-center text-sm font-bold text-[#1C1C1C] cursor-pointer group/link">
                  Ứng tuyển ngay 
                  <ArrowRight className="ml-2 w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* SnowUI Minimal Footer */}
      <footer className="bg-white border-t border-[#1C1C1C]/5 py-12 px-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#1C1C1C]/5 flex items-center justify-center text-[#1C1C1C]/40 font-bold text-[10px]">
              A
            </div>
            <span className="font-medium text-xs text-[#1C1C1C]/40 tracking-tight">ATS Recruitment Premium</span>
          </div>
          <div className="flex gap-8 text-[10px] uppercase tracking-widest font-bold text-[#1C1C1C]/40">
             <Link href="#" className="hover:text-[#1C1C1C] transition-colors">Privacy Policy</Link>
             <Link href="#" className="hover:text-[#1C1C1C] transition-colors">Terms of Service</Link>
             <Link href="#" className="hover:text-[#1C1C1C] transition-colors">Cookies</Link>
          </div>
          <p className="text-[10px] font-medium text-[#1C1C1C]/40 uppercase tracking-widest">© 2026 ATS System</p>
        </div>
      </footer>
    </div>
  );
}
