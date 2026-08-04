import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AppService } from './app.service';
import { PrismaService } from './modules/prisma/prisma.service';
import { RolesGuard } from './modules/auth/guards/roles.guard';
import { Roles } from './modules/auth/decorators/roles.decorator';
import { JobStatus, UserRole } from '@prisma/client';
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

  @Post('seed-data')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  async seedData() {
    try {
      const passwordHash = await bcrypt.hash('password123', 10);

      const admin = await this.prisma.user.upsert({
        where: { email: 'admin@ats.com' },
        update: {},
        create: {
          email: 'admin@ats.com',
          passwordHash,
          role: UserRole.ADMIN,
          fullName: 'Hệ Thống Admin'
        },
      });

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
        await this.prisma.jobPosting.upsert({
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

      return {
        status: 'Success',
        message: 'Hệ thống đã nạp xong 15+ Jobs và tài khoản Admin mặc định!',
        hint: 'Sử dụng admin@ats.com / password123 để đăng nhập.'
      };
    } catch (e) {
      return { status: 'Error', message: e.message };
    }
  }
}
