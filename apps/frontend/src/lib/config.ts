/**
 * Cấu hình ứng dụng tập trung (giống `env` về chức năng, nhưng là file CODE — không phải .env).
 *
 * ✅ "value gắn ở 1 file, các file khác chỉ gọi biến" -> nguyên tắc của file này:
 *   Giá trị (URL, feature flag, môi trường) được ĐỊNH NGHĩa ở ĐÂY một lần.
 *   Mọi nơi khác chỉ cần:  import { config } from '@/lib/config'  rồi dùng config.apiUrl ...
 *   -> sửa URL / bật tắt tính năng chỉ sửa ở đây, không lục từng file.
 *
 * Các secret thật (GOOGLE_CLIENT_ID, JWT_SECRET, DATABASE_URL, SMTP_*, ...) vẫn ở .env
 * (vì không bao giờ commit secret) — file này chỉ tập trung CẤU HÌNH & LOGIC ứng dụng.
 */

const isBrowser = typeof window !== 'undefined';

// ---- giá trị môi trường: 1 lần env-read, fallback chuẩn 1 nơi ----
const NEXT_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || '';
const NEXT_PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

const resolveApiUrl = (): string => {
  if (NEXT_PUBLIC_API_URL) return NEXT_PUBLIC_API_URL;
  // dev client: dùng origin hiện tại; server fallback: BFF localhost:3001
  if (isBrowser) return window.location.origin;
  return 'http://localhost:3001';
};

const resolveSiteUrl = (): string => {
  if (NEXT_PUBLIC_SITE_URL) return NEXT_PUBLIC_SITE_URL;
  if (isBrowser) return window.location.origin;
  return 'https://ats-recruitment.vercel.app';
};

export const API_URL = resolveApiUrl();
export const SITE_URL = resolveSiteUrl();
export const isDev = process.env.NODE_ENV === 'development';
export const isProd = process.env.NODE_ENV === 'production';

export const config = {
  /** URL gốc của BFF (apps/api, :3001) — Next.js public env */
  apiUrl: API_URL,
  /** Origin/site dùng cho sitemap/metadata */
  siteUrl: SITE_URL,
  /** Môi trường */
  env: { dev: isDev, prod: isProd },
  /** Feature flags — bật/tắt tại đây, code nơi khác không cần sửa */
  features: {
    googleLogin: true,
    portalApply: true,
    quizTest: true,
    cvUpload: true,
    reports: true } as const } as const;

export type AppConfig = typeof config;
export default config;
