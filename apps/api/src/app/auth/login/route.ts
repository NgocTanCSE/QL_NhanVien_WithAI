import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { serialize } from 'cookie';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // 1. Forward login request to NestJS Backend
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:7860';
    const response = await axios.post(`${backendUrl}/auth/login`, body);
    
    const payload = response.data?.data ?? response.data;
    const accessToken = payload?.accessToken;
    const user = payload?.user;
    
    // 2. Create HttpOnly cookie for the access token
    const cookie = serialize('ats_access_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });
    
    // 3. Return user data to frontend, but KEEP token in cookie
    const res = NextResponse.json({ success: true, user });
    res.headers.append('Set-Cookie', cookie);
    
    return res;
  } catch (error: any) {
    console.error('BFF Login Error:', error.response?.data || error.message);
    const res = NextResponse.json(
      { error: 'Login failed', details: error.response?.data },
      { status: error.response?.status || 500 }
    );
    return res;
  }
}
