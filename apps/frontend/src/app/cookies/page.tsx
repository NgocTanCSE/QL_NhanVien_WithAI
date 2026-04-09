import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Footer } from '@/components/layout/footer';

export default function CookiesPage() {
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
        
        <h1 className="text-4xl md:text-5xl font-bold text-[#1C1C1C] tracking-tight mb-8">Chính sách Cookies</h1>
        <div className="prose prose-neutral max-w-none space-y-8 text-[#949494]">
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">1. Cookies là gì?</h2>
            <p>Cookies là các tệp văn bản nhỏ được lưu trữ trên thiết bị của bạn khi bạn truy cập trang web. Chúng giúp trang web ghi nhớ thông tin về chuyến thăm của bạn.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">2. Cách chúng tôi sử dụng Cookies</h2>
            <p>Chúng tôi sử dụng cookies để duy trì phiên đăng nhập, ghi nhớ tùy chọn của bạn và phân tích lưu lượng truy cập để cải thiện trải nghiệm người dùng.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">3. Quản lý Cookies</h2>
            <p>Bạn có thể kiểm soát và/hoặc xóa cookies theo ý muốn thông qua cài đặt trình duyệt của mình. Tuy nhiên, việc này có thể ảnh hưởng đến khả năng sử dụng một số tính năng của trang web.</p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
