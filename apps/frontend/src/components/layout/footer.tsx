import Link from 'next/link';
import { Logo } from '@/components/logo';

export function Footer() {
  return (
    <footer className="bg-card border-t border-border py-16 px-6 md:px-12 mt-auto">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2 space-y-6">
            <Logo className="h-9 w-auto" />
            <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
              Hệ thống Quản lý Tuyển dụng thông minh kết nối tài năng hàng đầu với cơ hội nghề nghiệp đột phá.
            </p>
          </div>

          <div className="space-y-6">
            <h4 className="text-[10px] font-bold text-foreground uppercase tracking-[0.2em]">Khám Phá</h4>
            <ul className="space-y-4">
              <li>
                <Link href="/jobs" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Vị trí tuyển dụng</Link>
              </li>
              <li>
                <Link href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Về chúng tôi</Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Dành cho Nhà tuyển dụng</Link>
              </li>
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="text-[10px] font-bold text-foreground uppercase tracking-[0.2em]">Pháp Lý</h4>
            <ul className="space-y-4">
              <li>
                <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Chính sách Bảo mật</Link>
              </li>
              <li>
                <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Điều khoản Sử dụng</Link>
              </li>
              <li>
                <Link href="/cookies" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Chính sách Cookies</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-medium text-muted-foreground/40 uppercase tracking-[0.2em]">
            © {new Date().getFullYear()} ATS Premium — Hệ thống Tuyển dụng thông minh. All rights reserved.
          </p>
          <span className="text-[10px] font-medium text-muted-foreground/40 uppercase tracking-[0.15em]">
            Phiên bản 2.0
          </span>
        </div>
      </div>
    </footer>
  );
}
