import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor';
import { ErrorInterceptor } from './common/interceptors/error.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { RateLimitMiddleware } from './common/middleware/rate-limit.middleware';
import { CsrfMiddleware } from './common/middleware/csrf.middleware';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.set('trust proxy', 1);

  const storagePath = process.env.STORAGE_LOCAL_PATH || join(process.cwd(), 'storage', 'uploads');
  app.useStaticAssets(storagePath, {
    prefix: '/uploads',
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));

  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalInterceptors(new TimeoutInterceptor());
  app.useGlobalInterceptors(new ErrorInterceptor());
  app.useGlobalInterceptors(new TransformInterceptor());

  app.useGlobalFilters(new HttpExceptionFilter());

  app.enableCors({
    origin: (() => {
      const envOrigins = process.env.CORS_ORIGINS?.split(',').map(o => o.trim()).filter(Boolean) || [];
      envOrigins.push(process.env.FRONTEND_URL ?? 'http://localhost:3000');
      const hfSpace = process.env.HF_SPACE_URL;
      if (hfSpace) {
        envOrigins.push(hfSpace);
      }
      return envOrigins;
    })(),
    credentials: true,
  });

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "https:"],
          fontSrc: ["'self'", "https:"],
          connectSrc: ["'self'"],
          frameSrc: ["'none'"],
          objectSrc: ["'none'"],
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
      hsts: { maxAge: 31536000, includeSubDomains: true },
    }),
  );

  app.use((req, res, next) => new CsrfMiddleware().use(req, res, next));
  app.use((req, res, next) => new RateLimitMiddleware().use(req, res, next));

  const swaggerOptions = new DocumentBuilder()
    .setTitle('ATS Premium - Backend API')
    .setDescription('API cho hệ thống tuyển dụng và quản lý nhân sự ATS Premium')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Nhập JWT token từ response của /auth/login',
      },
      'access-token',
    )
    .addTag('auth', 'Xác thực và phân quyền')
    .addTag('users', 'Quản lý người dùng')
    .addTag('jobs', 'Quản lý tin tuyển dụng')
    .addTag('candidates', 'Quản lý ứng viên')
    .addTag('applications', 'Quản lý đơn ứng tuyển')
    .addTag('interviews', 'Lịch phỏng vấn')
    .addTag('evaluations', 'Đánh giá phỏng vấn')
    .addTag('offers', 'Thư mời nhận việc')
    .addTag('tests', 'Bài kiểm tra năng lực')
    .addTag('ai', 'Phân tích AI')
    .addTag('posts', 'Bài đăng nội bộ')
    .addTag('employees', 'Hồ sơ nhân viên')
    .addTag('leaves', 'Đơn xin nghỉ phép')
    .addTag('payslips', 'Phiếu lương')
    .addTag('notifications', 'Thông báo')
    .addTag('reports', 'Báo cáo thống kê')
    .addTag('audit', 'Nhật ký hoạt động')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerOptions);
  SwaggerModule.setup('api-docs', app, swaggerDocument, {
    customSiteTitle: 'ATS Premium API Docs',
    customfavIcon: 'https://nestjs.com/img/logo_text.svg',
    customCss: '.swagger-ui .topbar { display: none }',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = process.env.PORT || 7860;
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 ATS Backend is running on port ${port}`);
}
bootstrap();
