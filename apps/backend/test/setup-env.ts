/**
 * Jest setup CHẠY TRƯỚC khi load test file (jest-e2e.json → setupFiles).
 * AppModule khởi động cần env: JwtStrategy throw nếu thiếu JWT_SECRET,
 * PrismaService.onModuleInit $connect cần DATABASE_URL.
 * KHÔNG set REDIS_URL → BullMQ dùng redis://redis:6379 mặc định (DNS fail
 * chỉ là warning/error event, không chặn test — xem bulk-cv error handlers).
 */
process.env.JWT_SECRET ||= 'e2e-test-secret';
process.env.DATABASE_URL ||=
  'postgresql://blockchain:blockchain_main@127.0.0.1:55434/blockchain_main';
// Prisma schema dùng directUrl = env(DIRECT_URL) — e2e cần 2 env này.
process.env.DIRECT_URL ||= process.env.DATABASE_URL;
