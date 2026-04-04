import { NextRequest, NextResponse } from 'next/server';

export async function middleware(req: NextRequest) {
  // Check for the access token in HttpOnly cookies
  const token = req.cookies.get('ats_access_token')?.value;

  // Add the Authorization header if the token exists
  if (token) {
    req.headers.set('Authorization', `Bearer ${token}`);
  }

  return NextResponse.next({
    request: {
      headers: req.headers,
    },
  });
}

// Apply middleware to all /api requests except login
export const config = {
  matcher: ['/api/:path*'],
};
