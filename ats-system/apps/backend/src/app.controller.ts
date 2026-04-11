import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { PrismaService } from './modules/prisma/prisma.service';
import { JobStatus, UserRole } from '@repo/db';
import * as bcrypt from 'bcrypt';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('seed-data')
  async seedData() {
    try {
      console.log('--- STARTING EMERGENCY WEB-SEED (REFACTORED) ---');
      const passwordHash = await bcrypt.hash('password123', 10);
      
      // Tạo Admin nếu chưa có
      const admin = await (this.prisma as any).user.upsert({
        where: { email: 'admin@ats.com' },
        update: {},
        create: { 
          email: 'admin@ats.com', 
          passwordHash, 
          role: UserRole.ADMIN,
          fullName: 'Hệ Thống Admin'
        },
      });

      // Tạo 15+ Jobs đa dạng
      const jobTemplates = [
        { title: 'AI Engineering Specialist', dep: 'AI Hub' },
        { title: 'Senior Backend (NestJS)', dep: 'Engineering' },
        { title: 'Mobile Flutter Dev', dep: 'Mobile' },
        { title: 'Product Manager', dep: 'Product' },
        { title: 'Marketing Growth', dep: 'Marketing' },
        { title: 'UI/UX Designer', dep: 'Design' },
        { title: 'DevOps Cloud', dep: 'Infrastructure' },
        { title: 'QA Automation', dep: 'Engineering' },
        { title: 'HR Business Partner', dep: 'HR' },
        { title: 'Data Scientist', dep: 'Data' },
        { title: 'Security Consultant', dep: 'Security' },
        { title: 'Frontend Lead', dep: 'Engineering' },
        { title: 'Business Analyst', dep: 'Product' },
        { title: 'Sales Executive', dep: 'Sales' },
        { title: 'Content Specialist', dep: 'Marketing' },
      ];

      for (let i = 0; i < jobTemplates.length; i++) {
        await (this.prisma as any).jobPosting.upsert({
          where: { id: `web-seed-job-${i}` },
          update: {
             status: JobStatus.OPEN,
          },
          create: {
            id: `web-seed-job-${i}`,
            title: jobTemplates[i].title,
            description: `Chúng tôi đang tìm kiếm **${jobTemplates[i].title}** tài năng gia nhập đội ngũ. Yêu cầu 3+ năm kinh nghiệm, am hiểu quy trình agile.`,
            department: jobTemplates[i].dep,
            salaryMin: 1500 + (i * 100),
            salaryMax: 3000 + (i * 100),
            status: JobStatus.OPEN,
            createdById: admin.id,
          },
        });
      }

      console.log('--- SEED COMPLETED SUCCESSFULLY ---');
      return { 
        status: 'Success', 
        message: 'Hệ thống đã nạp xong 15+ Jobs và tài khoản Admin mặc định!',
        hint: 'Sử dụng admin@ats.com / password123 để đăng nhập.'
      };
    } catch (e) {
      console.error('[SEED ERROR]', e);
      return { status: 'Error', message: e.message };
    }
  }
}
