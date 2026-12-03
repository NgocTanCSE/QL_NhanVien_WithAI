import { NextRequest, NextResponse } from 'next/server';

const CACHEABLE_PATHS = ['jobs/public'];
const NO_CACHE_PATHS = ['reports', 'auth', 'applications'];
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 500;

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60000;
const RATE_LIMIT_MAX_REQUESTS = 200;

function getCacheControl(path: string): string {
  if (NO_CACHE_PATHS.some(p => path.startsWith(p))) {
    return 'no-cache, no-store, must-revalidate';
  }
  if (CACHEABLE_PATHS.some(p => path.startsWith(p))) {
    return 'public, max-age=300, stale-while-revalidate=60';
  }
  return 'private, no-cache';
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  record.count++;
  return true;
}

function validateRequest(req: NextRequest): string | null {
  const contentLength = req.headers.get('content-length');
  if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) {
    return 'Request body too large (max 10MB)';
  }

  const contentType = req.headers.get('content-type');
  if (req.method !== 'GET' && req.method !== 'HEAD' && !contentType) {
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      return 'Content-Type header is required for this request';
    }
  }

  return null;
}

async function fetchWithRetry(url: string, options: RequestInit, retries: number = MAX_RETRIES): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);

      if (response.ok || response.status < 500) {
        return response;
      }

      lastError = new Error(`Backend returned status ${response.status}`);

      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * attempt));
      }
    } catch (error) {
      lastError = error as Error;

      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * attempt));
      }
    }
  }

  throw lastError;
}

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

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const resolvedParams = await params;
  return handleProxy(req, resolvedParams.path);
}

async function handleProxy(req: NextRequest, path: string[] = []) {
  const urlPath = path.join('/');
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      {
        success: false,
        error: {
          statusCode: 429,
          message: 'Too many requests. Please try again later.',
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 429 }
    );
  }

  if (urlPath === 'health') {
    return NextResponse.json({
      success: true,
      data: { status: 'ok', service: 'bff', requestId },
      timestamp: new Date().toISOString(),
    });
  }

  const validationError = validateRequest(req);
  if (validationError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          statusCode: 400,
          message: validationError,
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 400 }
    );
  }

  const backendUrl = (process.env.BACKEND_URL || 'http://localhost:7860').replace(/\/$/, '');
  const targetUrl = `${backendUrl}/${urlPath}${req.nextUrl.search}`;

  const token = req.cookies.get('ats_access_token')?.value;

  const headers = new Headers();
  headers.set('X-Request-Id', requestId);
  headers.set('Content-Type', req.headers.get('content-type') || 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // --- CSRF: forward các header browser gửi (KHÔNG tự đặt giá origin frontend) ---
  // a) Header x-xsrf-token do FE đọc từ cookie XSRF-TOKEN và gắn cho mọi request.
  const xsrfHeader = req.headers.get('x-xsrf-token');
  if (xsrfHeader) {
    headers.set('x-xsrf-token', xsrfHeader);
  }

  // b) origin/referer do browser tạo — backend dùng để check allowlist + sec-fetch-site.
  const originHeader = req.headers.get('origin');
  if (originHeader) {
    headers.set('origin', originHeader);
  }
  const refererHeader = req.headers.get('referer');
  if (refererHeader) {
    headers.set('referer', refererHeader);
  }

  // c) Forward CHỈ cookie XSRF-TOKEN (cookie đọc được ở mức page context).
  // KHÔNG forward ats_access_token — backend xác thực bằng Bearer phía trên.
  const xsrfCookie = req.cookies.get('XSRF-TOKEN')?.value;
  if (xsrfCookie) {
    headers.set('cookie', `XSRF-TOKEN=${xsrfCookie}`);
  }

  // d) KHÔNG xóa Set-Cookie từ response backend trả về (resHeaders.copy giữ nguyên)
  //    → browser vẫn nhận được cookie XSRF-TOKEN cho lần request sau.

  try {
    let body: Blob | null = null;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      body = await req.blob();
    }

    const response = await fetchWithRetry(targetUrl, {
      method: req.method,
      headers: headers,
      body: body,
      redirect: 'manual',
    });

    const data = await response.blob();
    const resHeaders = new Headers(response.headers);

    resHeaders.delete('content-length');
    resHeaders.delete('content-encoding');
    resHeaders.set('X-Request-Id', requestId);
    resHeaders.set('X-Response-Time', `${Date.now() - startTime}ms`);
    resHeaders.set('Cache-Control', getCacheControl(urlPath));

    return new NextResponse(data, {
      status: response.status,
      headers: resHeaders,
    });
  } catch (error: any) {
    console.error(`[BFF] Request ${requestId} failed after ${MAX_RETRIES} retries: ${error.message}`);
    return NextResponse.json(
      {
        success: false,
        error: {
          statusCode: 502,
          message: 'Backend service unavailable',
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 502 }
    );
  }
}
