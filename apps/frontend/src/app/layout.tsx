import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/providers/query-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import { LanguageProvider } from "@/providers/language-provider";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/error-boundary";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : 'https://ats-recruitment.vercel.app');

export const metadata: Metadata = {
  title: {
    default: "ATS Premium - Hệ thống Tuyển dụng 4.0",
    template: "%s | ATS Premium",
  },
  description: "Hệ thống quản lý tuyển dụng và ứng viên hiện đại, tinh gọn và hiệu quả. CV tự động, AI đánh giá và quy trình Hiring chuyên nghiệp.",
  keywords: ["tuyển dụng", "ATS", "quản lý nhân sự", "HR Tech", "tìm việc làm", "hiring system"],
  authors: [{ name: "ATS Team" }],
  creator: "ATS Premium",
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: siteUrl,
    siteName: 'ATS Recruitment Premium',
    title: 'Hệ Thống Tuyển Dụng Thông Minh - ATS Premium',
    description: 'Nền tảng quản lý tuyển dụng (ATS) tích hợp AI dành cho doanh nghiệp chuyên nghiệp.',
  },
  twitter: {
    card: 'summary',
    title: 'Hệ Thống Tuyển Dụng Thông Minh - ATS Premium',
    description: 'Tối ưu hóa quy trình tuyển dụng với công nghệ AI hàng đầu.',
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ErrorBoundary>
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem
            disableTransitionOnChange
          >
            <LanguageProvider>
              <QueryProvider>
                {children}
                <Toaster />
              </QueryProvider>
            </LanguageProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
