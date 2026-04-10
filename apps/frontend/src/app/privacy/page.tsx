export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Footer } from '@/components/layout/footer';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col">
      <nav className="h-16 px-12 flex justify-between items-center bg-white/80 backdrop-blur-sm sticky top-0 z-50 border-b border-[#1C1C1C]/5">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-lg shadow-sm">
            A
          </div>
          <span className="font-bold text-xl tracking-tight text-[#1C1C1C]">ATS Premium</span>
        </Link>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-24">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors mb-12 uppercase tracking-widest">
          <ArrowLeft className="w-4 h-4" /> Trở về trang chủ
        </Link>
        
        <h1 className="text-4xl md:text-5xl font-bold text-[#1C1C1C] tracking-tight mb-8">Chính sách Bảo mật</h1>
        <div className="prose prose-neutral max-w-none space-y-8 text-[#949494]">
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">1. Thu thập thông tin</h2>
            <p>Chúng tôi thu thập thông tin cá nhân mà bạn cung cấp trực tiếp cho chúng tôi khi bạn nộp đơn ứng tuyển, bao gồm họ tên, email, số điện thoại và nội dung CV của bạn.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">2. Sử dụng thông tin</h2>
            <p>Thông tin của bạn được sử dụng để xử lý đơn ứng tuyển, liên lạc với bạn về các cơ hội nghề nghiệp và cải thiện quy trình tuyển dụng của chúng tôi.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">3. Bảo mật dữ liệu</h2>
            <p>Chúng tôi áp dụng các biện pháp bảo mật nghiêm ngặt để bảo vệ dữ liệu cá nhân của bạn khỏi việc truy cập trái phép hoặc tiết lộ.</p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
