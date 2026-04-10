export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Footer } from '@/components/layout/footer';

export default function TermsPage() {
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
        
        <h1 className="text-4xl md:text-5xl font-bold text-[#1C1C1C] tracking-tight mb-8">Điều khoản Sử dụng</h1>
        <div className="prose prose-neutral max-w-none space-y-8 text-[#949494]">
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">1. Chấp nhận các Điều khoản</h2>
            <p>Bằng cách truy cập và sử dụng hệ thống ATS Recruitment Premium, bạn đồng ý tuân thủ các điều khoản và điều kiện được nêu tại đây.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">2. Quyền hạn và Trách nhiệm</h2>
            <p>Bạn chịu trách nhiệm về tính chính xác của thông tin nộp trong đơn ứng tuyển. Việc cung cấp thông tin sai lệch có thể dẫn đến việc hồ sơ bị loại bỏ.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-[#1C1C1C] mb-4">3. Thay đổi Điều khoản</h2>
            <p>Chúng tôi có quyền cập nhật các điều khoản này theo thời gian. Việc bạn tiếp tục sử dụng hệ thống sau khi có thay đổi đồng nghĩa với việc bạn chấp nhận các điều khoản mới.</p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
