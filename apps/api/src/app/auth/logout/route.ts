import { NextResponse } from 'next/server';

export async function POST() {
  const res = NextResponse.json({ success: true, message: 'Đăng xuất thành công' });
  
  // Xóa cookie token để đăng xuất hoàn toàn
  res.cookies.set({
    name: 'ats_access_token',
    value: '',
    httpOnly: true,
    maxAge: 0,
    path: '/',
  });
  
  return res;
}
