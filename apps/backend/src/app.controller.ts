import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { PrismaClient, JobStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('seed-data')
  async seedData() {
    const prisma = new PrismaClient();
    try {
      console.log('--- STARTING EMERGENCY WEB-SEED ---');
      const passwordHash = await bcrypt.hash('password123', 10);
      
      // Tạo Admin nếu chưa có
      const admin = await prisma.user.upsert({
        where: { email: 'admin@ats.com' },
        update: {},
        create: { email: 'admin@ats.com', passwordHash, role: UserRole.ADMIN },
      });

      // Tạo 12+ Jobs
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
      ];

      for (let i = 0; i < jobTemplates.length; i++) {
        await prisma.jobPosting.upsert({
          where: { id: `web-seed-job-${i}` },
          update: {},
          create: {
            id: `web-seed-job-${i}`,
            title: jobTemplates[i].title,
            description: `Mô tả cho vị trí **${jobTemplates[i].title}**.`,
            department: jobTemplates[i].dep,
            salaryMin: 1500,
            salaryMax: 3000,
            status: JobStatus.OPEN,
            createdById: admin.id,
          },
        });
      }

      return { status: 'Success', message: 'Hệ thống đã nạp xong 12+ Jobs và dữ liệu Admin!' };
    } catch (e) {
      return { status: 'Error', message: e.message };
    } finally {
      await prisma.$disconnect();
    }
  }
}
