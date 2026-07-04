import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { CandidatesModule } from './modules/candidates/candidates.module';
import { ApplicationsModule } from './modules/applications/applications.module';
import { InterviewsModule } from './modules/interviews/interviews.module';
import { EvaluationsModule } from './modules/evaluations/evaluations.module';
import { OffersModule } from './modules/offers/offers.module';
import { TestsModule } from './modules/tests/tests.module';
import { AiModule } from './modules/ai/ai.module';
import { AiQueueModule } from './modules/ai/ai-queue.module';
import { MailerModule } from './modules/mailer/mailer.module';
import { StorageModule } from './modules/storage/storage.module';
import { ReportsModule } from './modules/reports/reports.module';
import { PostsModule } from './modules/posts/posts.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { LeavesModule } from './modules/leaves/leaves.module';
import { PayslipsModule } from './modules/payslips/payslips.module';
import { AuditModule } from './modules/audit/audit.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { CommentsModule } from './modules/comments/comments.module';
import { HealthModule } from './modules/health/health.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';

import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    // Load biến môi trường toàn cục từ .env
    ConfigModule.forRoot({ isGlobal: true }),
    
    // Core
    PrismaModule,
    AuthModule,
    UsersModule,
    
    // Business Logic
    JobsModule,
    CandidatesModule,
    ApplicationsModule,
    InterviewsModule,
    EvaluationsModule,
    OffersModule,
    TestsModule,
    ReportsModule,
    PostsModule,
    EmployeesModule,
    LeavesModule,
    PayslipsModule,
    AuditModule,
    NotificationsModule,
    CommentsModule,
    // Tích hợp bên ngoài
    AiModule,
    AiQueueModule,
    MailerModule,
    StorageModule,
    HealthModule,
    MonitoringModule,
   ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
