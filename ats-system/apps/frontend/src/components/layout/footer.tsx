import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-white border-t border-[#1C1C1C]/5 py-16 px-6 md:px-12 mt-auto">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2 space-y-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#1C1C1C] flex items-center justify-center text-white font-bold text-lg shadow-sm">
                A
              </div>
              <span className="font-bold text-xl tracking-tight text-[#1C1C1C]">ATS Premium</span>
            </div>
            <p className="text-[#949494] text-sm max-w-sm leading-relaxed">
              Hệ thống Quản lý Tuyển dụng thông minh giúp kết nối những tài năng hàng đầu với các cơ hội nghề nghiệp đột phá.
            </p>
          </div>

          <div className="space-y-6">
            <h4 className="text-[10px] font-bold text-[#1C1C1C] uppercase tracking-[0.2em]">Khám Phá</h4>
            <ul className="space-y-4">
              <li>
                <Link href="/jobs" className="text-sm text-[#949494] hover:text-[#1C1C1C] transition-colors">Vị trí tuyển dụng</Link>
              </li>
              <li>
                <Link href="/" className="text-sm text-[#949494] hover:text-[#1C1C1C] transition-colors">Về chúng tôi</Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-sm text-[#949494] hover:text-[#1C1C1C] transition-colors">Dành cho Nhà tuyển dụng</Link>
              </li>
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="text-[10px] font-bold text-[#1C1C1C] uppercase tracking-[0.2em]">Pháp Lý</h4>
            <ul className="space-y-4">
              <li>
                <Link href="/privacy" className="text-sm text-[#949494] hover:text-[#1C1C1C] transition-colors">Chính sách Bảo mật</Link>
              </li>
              <li>
                <Link href="/terms" className="text-sm text-[#949494] hover:text-[#1C1C1C] transition-colors">Điều khoản Sử dụng</Link>
              </li>
              <li>
                <Link href="/cookies" className="text-sm text-[#949494] hover:text-[#1C1C1C] transition-colors">Chính sách Cookies</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-[#1C1C1C]/5 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-medium text-[#1C1C1C]/30 uppercase tracking-[0.2em]">
            © {new Date().getFullYear()} ATS Recruitment System. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-[0.15em] border-r border-[#1C1C1C]/10 pr-6">Version 2.0</span>
            <span className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-[0.15em]">Made with Visionary AI</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
