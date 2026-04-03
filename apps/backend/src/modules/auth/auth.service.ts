import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) { }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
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
    return this.prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        role,
      },
      select: { id: true, email: true, role: true, createdAt: true },
    });
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async seedAdminUser() {
    // ... (existing admin seed logic)
  }

  async seedApplications() {
    const job = await this.prisma.jobPosting.findFirst();
    if (!job) return;

    const candidates = [
      { fullName: 'Nguyễn Văn A', email: 'vana@example.com', score: 92 },
      { fullName: 'Trần Thị B', email: 'thib@example.com', score: 75 },
      { fullName: 'Lê Văn C', email: 'vanc@example.com', score: 88 }
    ];

    for (const c of candidates) {
      const candidate = await this.prisma.candidate.upsert({
        where: { email: c.email },
        update: {},
        create: {
          fullName: c.fullName,
          email: c.email,
          phone: '0901234567',
          cvUrl: 'https://example.com/cv.pdf',
        }
      });

      await this.prisma.application.upsert({
        where: {
          candidateId_jobId: { candidateId: candidate.id, jobId: job.id }
        },
        update: { aiMatchingScore: c.score },
        create: {
          candidateId: candidate.id,
          jobId: job.id,
          status: 'NEW',
          aiMatchingScore: c.score,
        }
      });
    }
    console.log('✅ Đã tạo hồ sơ ứng viên mẫu');
  }
}
