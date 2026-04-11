import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Trust proxy (Required for Hugging Face / Render to get correct protocol in OAuth)
  app.set('trust proxy', 1);

  // Serve static files (uploaded CV, Offer PDF)
  const storagePath = process.env.STORAGE_LOCAL_PATH || join(process.cwd(), 'storage', 'uploads');
  app.useStaticAssets(storagePath, {
    prefix: '/uploads',
  });

  // Auto-validate DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Global Timeout Interceptor (chống treo server)
  app.useGlobalInterceptors(new TimeoutInterceptor());

  // CORS - Cho phép Frontend gọi API
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL ?? 'http://localhost:3000',
      'https://visionary-nst4.onrender.com',
      /\.hf\.space$/, // Match any Hugging Face Space subdomain
    ],
    credentials: true,
  });

  // Security Headers for framing (Fix CV Preview & Hugging Face embedding)
  app.use((req, res, next) => {
    // Allow 'self', Render frontend, and all Hugging Face domains (space and hub)
    const csp = "frame-ancestors 'self' https://visionary-nst4.onrender.com https://*.hf.space https://huggingface.co";
    res.setHeader('Content-Security-Policy', csp);
    // Remove X-Frame-Options as it conflicts with frame-ancestors and is less robust
    res.removeHeader('X-Frame-Options');
    next();
  });

  const port = process.env.PORT || 7860;
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 ATS Backend is running with production CORS policy on port ${port}`);
}
bootstrap();
