import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest, { params }: { params: { path: string[] } }) {
  return handleProxy(req, params.path);
}

export async function POST(req: NextRequest, { params }: { params: { path: string[] } }) {
  return handleProxy(req, params.path);
}

export async function PUT(req: NextRequest, { params }: { params: { path: string[] } }) {
  return handleProxy(req, params.path);
}

export async function DELETE(req: NextRequest, { params }: { params: { path: string[] } }) {
  return handleProxy(req, params.path);
}

async function handleProxy(req: NextRequest, path: string[] = []) {
  const urlPath = path.join('/');
  const targetUrl = `http://localhost:4000/${urlPath}${req.nextUrl.search}`;
  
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
    return NextResponse.json({ error: 'BFF Proxy Error' }, { status: 502 });
  }
}
