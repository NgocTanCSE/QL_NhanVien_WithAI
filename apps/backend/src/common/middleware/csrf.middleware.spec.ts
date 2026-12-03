import { CsrfMiddleware } from './csrf.middleware';
import { config } from '../../config';

/**
 * Regression test cho CSRF fail-closed (thiết kế CSỐT):
 *  A. SAFE_METHOD → next() + set cookie
 *  B. POST origin hợp lệ + cookie/header khớp → next()
 *  C. POST origin evil → 403 (kể cả cookie/header đúng)
 *  D. POST origin hợp lệ + có cookie nhưng header sai/thiếu → 403
 *  E. POST origin hợp lệ + không cookie (lần đầu) + không header → next()
 *  F. POST không origin/referer/sfs (BFF server-side) → next()
 *  G. POST sec-fetch-site=cross-site → 403 (ưu tiên trước rule origin)
 */

describe('CsrfMiddleware', () => {
  let middleware: CsrfMiddleware;
  let res: {
    cookie: jest.Mock;
    status: jest.Mock;
    json: jest.Mock;
  };
  let next: jest.Mock;

  const makeReq = (overrides: Record<string, any> = {}) => ({
    method: 'POST',
    url: '/tests/submit',
    headers: {} as Record<string, string | string[] | undefined>,
    protocol: 'http',
    get: jest.fn().mockReturnValue('localhost:7860'),
    ...overrides,
  });

  beforeEach(() => {
    middleware = new CsrfMiddleware();
    res = {
      cookie: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
  });

  const validOrigin = config.frontendUrl; // 'http://localhost:3000' (hoặc FRONTEND_URL env)

  it('Case A: GET → next() + res.cookie(XSRF-TOKEN)', () => {
    const req = makeReq({ method: 'GET' });
    middleware.use(req as any, res as any, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.cookie).toHaveBeenCalledTimes(1);
    expect(res.cookie.mock.calls[0][0]).toBe('XSRF-TOKEN');
    expect(res.status).not.toHaveBeenCalled();
  });

  it('Case B: POST + origin hợp lệ + cookie/header khớp → next(), không 403', () => {
    const req = makeReq({
      headers: {
        origin: validOrigin,
        cookie: 'XSRF-TOKEN=abc; other=1',
        'x-xsrf-token': 'abc',
      },
    });
    middleware.use(req as any, res as any, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('Case C: POST + origin evil.com (kể cả cookie/header đúng) → 403', () => {
    const req = makeReq({
      headers: {
        origin: 'https://evil.com',
        cookie: 'XSRF-TOKEN=abc',
        'x-xsrf-token': 'abc',
      },
    });
    middleware.use(req as any, res as any, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalled();
  });

  it('Case D1: POST + origin hợp lệ + có cookie nhưng header SAI → 403', () => {
    const req = makeReq({
      headers: {
        origin: validOrigin,
        cookie: 'XSRF-TOKEN=abc',
        'x-xsrf-token': 'khac',
      },
    });
    middleware.use(req as any, res as any, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('Case D2: POST + origin hợp lệ + có cookie nhưng KHÔNG header → 403', () => {
    const req = makeReq({
      headers: {
        origin: validOrigin,
        cookie: 'XSRF-TOKEN=abc',
      },
    });
    middleware.use(req as any, res as any, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('Case E: POST + origin hợp lệ + không cookie (lần đầu) + không header → next()', () => {
    const req = makeReq({
      headers: {
        origin: validOrigin,
      },
    });
    middleware.use(req as any, res as any, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('Case F: POST không origin/referer/sfs (BFF server-side) → next()', () => {
    const req = makeReq({ headers: {} });
    middleware.use(req as any, res as any, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('Case G: POST + sec-fetch-site=cross-site → 403 (trước rule origin)', () => {
    const req = makeReq({
      headers: {
        origin: validOrigin, // origin hợp lệ nhưng vẫn chặn vì cross-site đứng trước
        'sec-fetch-site': 'cross-site',
      },
    });
    middleware.use(req as any, res as any, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('Case I: POST + origin = BFF proxy origin (browser nói chuyện với apps/api) → next()', () => {
    const req = makeReq({
      headers: { origin: 'http://localhost:3001' },
      // không cookie (lần đầu login qua BFF) → bỏ qua so cookie/header
    });
    middleware.use(req as any, res as any, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('Case H (hồi quy thứ tự rule): cookie XSRF-TOKEN CÓ nhưng KHÔNG origin/sfs (BFF forward cookie, client không gửi origin) → next()', () => {
    // Chống trường hợp rule 3 bị đặt trước rule 4 → mọi request server-to-server bị 403.
    const req = makeReq({
      headers: { cookie: 'XSRF-TOKEN=abc' },
    });
    middleware.use(req as any, res as any, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('Bonus: origin lấy từ Referer (không có Origin header) cũng phải qua allowlist', () => {
    const bad = makeReq({
      headers: { referer: 'https://evil.com/x' },
    });
    middleware.use(bad as any, res as any, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);

    res.status.mockClear();
    res.json.mockClear();
    const good = makeReq({
      headers: { referer: `${validOrigin}/portal/test` },
      // không cookie (lần đầu) → bỏ qua so cookie/header
    });
    middleware.use(good as any, res as any, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});
