import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  return handleProxy(req, resolvedParams.path);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  return handleProxy(req, resolvedParams.path);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  return handleProxy(req, resolvedParams.path);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  return handleProxy(req, resolvedParams.path);
}

async function handleProxy(req: NextRequest, path: string[] = []) {
  const urlPath = path.join('/');
  const backendUrl = (process.env.BACKEND_URL || 'http://localhost:4000').replace(/\/$/, '');
  const targetUrl = `${backendUrl}/${urlPath}${req.nextUrl.search}`;
  
  console.log(`[BFF Proxy] ${req.method} /${urlPath} -> ${targetUrl}`);
  
  const token = req.cookies.get('ats_access_token')?.value;

  const headers = new Headers(req.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: headers,
      body: req.method !== 'GET' && req.method !== 'HEAD' ? await req.blob() : null,
      redirect: 'manual',
    });

    const data = await response.blob();
    const resHeaders = new Headers(response.headers);
    
    // Remove headers that might cause issues with proxying
    resHeaders.delete('content-length');
    resHeaders.delete('content-encoding');

    return new NextResponse(data, {
      status: response.status,
      headers: resHeaders,
    });
  } catch (error: any) {
    console.error(`BFF Proxy Error [${req.method}] ${urlPath}:`, error.message);
    const res = NextResponse.json({ error: 'BFF Proxy Error' }, { status: 502 });
    return res;
  }
}
