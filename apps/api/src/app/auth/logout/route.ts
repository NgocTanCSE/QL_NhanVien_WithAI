import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get('ats_access_token')?.value;

  if (token) {
    try {
      const backendUrl = process.env.BACKEND_URL || 'http://localhost:7860';
      await fetch(`${backendUrl}/auth/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
    } catch {
      // Backend unreachable - still clear cookie
    }
  }

  const res = NextResponse.json({ success: true, message: 'Đăng xuất thành công' });

  res.cookies.set({
    name: 'ats_access_token',
    value: '',
    httpOnly: true,
    maxAge: 0,
    path: '/',
  });

  return res;
}
