import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('ats_token')?.value;
  const { pathname } = request.nextUrl;

  // 1. Nếu truy cập trang chủ (/), điều hướng vào Dashboard nếu có token, hoặc vào Login nếu không có.
  if (pathname === '/') {
    if (token) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 2. Bảo vệ các route dashboard bắt đầu bằng /dashboard
  // (Ngoại trừ trang login nếu nó ở trong /dashboard, nhưng hiện tại nó ở /login)
  if (pathname.startsWith('/dashboard')) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - jobs (public job board)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|jobs).*)',
  ],
};
