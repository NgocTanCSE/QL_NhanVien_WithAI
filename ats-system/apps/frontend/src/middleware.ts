import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('ats_access_token')?.value;
  const { pathname, searchParams } = request.nextUrl;

  // 1. Chỉ bảo vệ các route dashboard bắt đầu bằng /dashboard
  if (pathname.startsWith('/dashboard') || pathname === '/dashboard') {
    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. Nếu đã đăng nhập, không cho phép quay lại trang login, TRỪ KHI đang bị logout/unauthorized
  if (pathname === '/login') {
    const isForcedLogin = searchParams.has('logout') || searchParams.has('unauthorized');
    if (token && !isForcedLogin) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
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
