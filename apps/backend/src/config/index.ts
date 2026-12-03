import { join } from 'path';

/**
 * Cấu hình Backend tập trung — "file giống env về phần chức năng, KHÔNG phải .env".
 *
 * Nguyên tắc: mọi giá trị ENV chỉ được đọc ở ĐÂY một lần (tại thời điểm startup);
 * mọi module khác chỉ `import { config } from './config'` rồi dùng config.* —
 * không gọi process.env.X lặp lại ở từng file. Đổi URL / PORT / FRONTEND_URL
 * (redirect OAuth thật) / CORS chỉ sửa ở đây.
 *
 * Secret thật (GOOGLE_CLIENT_ID, JWT_SECRET, DATABASE_URL, SMTP_*, AI_SERVICE_URL …)
 * vẫn ở .env và được @nestjs/config (ConfigService) tiêm vào strategy/service —
 * không bao giờ bỏ secret vào file code này.
 */
export const config = {
  // --- nền tảng ---
  port: Number(process.env.PORT) || 7860,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',

  // --- OAuth flow (Google) — redirect target thật, không mock ---
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  // --- CORS ---
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  hfSpaceUrl: process.env.HF_SPACE_URL,

  // --- storage (upload local) ---
  storage: {
    localPath:
      process.env.STORAGE_LOCAL_PATH ||
      join(process.cwd(), 'storage', 'uploads'),
  },

  // --- ngoài vi (Redis cho rate-limit) ---
  redis: {
    url: process.env.REDIS_URL,
  },

  // --- meta dùng bởi /health ---
  version: process.env.npm_package_version || '1.0.0',
} as const;

export type BackendConfig = typeof config;
export default config;
