import { Injectable, UnauthorizedException, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) { }
  
  async onModuleInit() {
    await this.seedAdminUser();
    await this.seedHRUser();
    await this.seedDummySystem();
  }

  async login(email: string, password: string) {
    const user = await (this.prisma as any).user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Email hoặc mật khẩu không đúng');

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Email hoặc mật khẩu không đúng');

    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async register(email: string, password: string, role: any) {
    const hashedPassword = await bcrypt.hash(password, 10);
    return (this.prisma as any).user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        role,
      },
      select: { id: true, email: true, role: true, createdAt: true },
    });
  }

  async findAll() {
    return (this.prisma as any).user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateUser(id: string, role: any) {
    return (this.prisma as any).user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, role: true },
    });
  }

  async deleteUser(id: string) {
    return (this.prisma as any).user.delete({
      where: { id },
    });
  }

  async seedAdminUser() {
    const adminEmail = 'admin@ats.com';
    const exists = await (this.prisma as any).user.findUnique({ where: { email: adminEmail } });
    
    if (!exists) {
      const hashedPassword = await bcrypt.hash('password123', 10);
      await (this.prisma as any).user.create({
        data: {
          email: adminEmail,
          passwordHash: hashedPassword,
          role: 'ADMIN',
        }
      });
      console.log('✅ Đã tạo tài khoản Admin mặc định: admin@ats.com / password123');
    }
  }

  async seedHRUser() {
    const hrEmail = 'hr@ats.com';
    const exists = await (this.prisma as any).user.findUnique({ where: { email: hrEmail } });
    
    if (!exists) {
      const hashedPassword = await bcrypt.hash('password123', 10);
      await (this.prisma as any).user.create({
        data: {
          email: hrEmail,
          passwordHash: hashedPassword,
          role: 'HR',
        }
      });
      console.log('✅ Đã tạo tài khoản HR mặc định: hr@ats.com / password123');
    }
  }

  async seedInterviewerUser() {
    const intEmail = 'interviewer@ats.com';
    const exists = await (this.prisma as any).user.findUnique({ where: { email: intEmail } });
    
    if (!exists) {
      const hashedPassword = await bcrypt.hash('password123', 10);
      await (this.prisma as any).user.create({
        data: {
          email: intEmail,
          passwordHash: hashedPassword,
          role: 'INTERVIEWER',
        }
      });
      console.log('✅ Đã tạo tài khoản Interviewer mặc định: interviewer@ats.com / password123');
    }
  }

  async seedDummySystem() {
    // 1. Ensure Default users exist
    await this.seedAdminUser();
    await this.seedHRUser();
    await this.seedInterviewerUser();
    
    const admin = await (this.prisma as any).user.findFirst({ where: { role: 'ADMIN' } });
    const interviewer = await (this.prisma as any).user.findFirst({ where: { role: 'INTERVIEWER' } });
    if (!admin || !interviewer) return;

    // ... (Job seeding remains same) ...
    // Maps applications and interviews (Simplified for this edit)
    // I'll re-seed everything for safety
    const job1 = await (this.prisma as any).jobPosting.upsert({
      where: { id: 'job-1-frontend' },
      update: {},
      create: {
        id: 'job-1-frontend',
        title: 'Senior Frontend Developer (Next.js)',
        description: 'Chúng tôi tìm kiếm lập trình viên Next.js tài năng có kinh nghiệm về TypeScript và TailwindCSS.',
        salaryMin: 2000,
        salaryMax: 4000,
        department: 'Engineering',
        status: 'OPEN',
        deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
        createdById: admin.id,
      }
    });

    const candidate = await (this.prisma as any).candidate.upsert({
      where: { email: 'manh.pd@example.com' },
      update: {},
      create: {
        fullName: 'Phạm Đức Mạnh',
        email: 'manh.pd@example.com',
        phone: '0901234567',
        cvUrl: 'https://example.com/demo-cv.pdf',
        skills: ['JavaScript', 'React', 'TypeScript', 'Node.js'],
      }
    });

    const application = await (this.prisma as any).application.upsert({
      where: { candidateId_jobId: { candidateId: candidate.id, jobId: job1.id } },
      update: { status: 'INTERVIEW', aiMatchingScore: 85 },
      create: {
        candidateId: candidate.id,
        jobId: job1.id,
        status: 'INTERVIEW',
        aiMatchingScore: 85,
      }
    });

    const interview = await (this.prisma as any).interview.upsert({
      where: { id: `interview-${application.id}` },
      update: {},
      create: {
        id: `interview-${application.id}`,
        applicationId: application.id,
        title: 'Phỏng vấn kỹ thuật vòng 1',
        scheduledAt: new Date(Date.now() + 1000 * 60 * 60 * 48),
        format: 'ONLINE',
        status: 'SCHEDULED'
      }
    });

    // Assign the seeded interviewer to this interview
    await (this.prisma as any).interviewerAssignment.upsert({
      where: { interviewId_userId: { interviewId: interview.id, userId: interviewer.id } },
      update: {},
      create: {
        interviewId: interview.id,
        userId: interviewer.id,
        isPrimaryInterviewer: true
      }
    });

    console.log('✅ Đã đổ dữ liệu mẫu vào DATABASE (Jobs, Candidates, Applications, Interviews, Assignments)');
  }

}
