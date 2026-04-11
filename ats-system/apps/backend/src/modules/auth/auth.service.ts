import { Injectable, UnauthorizedException, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import { MailerService } from '../mailer/mailer.service';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    private readonly mailer: MailerService,
  ) { }
  
  async onModuleInit() {
    // Seeding cleaned up as per request
  }

  async login(email: string, password: string) {
    const user = await (this.prisma as any).user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Email hoặc mật khẩu không đúng');

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Email hoặc mật khẩu không đúng');

    // Log Action
    await this.audit.log({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entity: 'User',
      entityId: user.id,
      details: { email: user.email, role: user.role }
    });

    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async googleLoginCallback(reqUser: any) {
    if (!reqUser) {
      throw new UnauthorizedException('No user from google');
    }

    const email = reqUser.email;
    
    // Kiểm tra xem ứng viên đã tồn tại chưa
    let candidate = await (this.prisma as any).candidate.findUnique({
      where: { email }
    });

    const isNew = !candidate;

    if (isNew) {
      // 1. TẠO TÀI KHOẢN MỚI LẦN ĐẦU (CHƯA XÁC THỰC)
      const verificationToken = require('crypto').randomBytes(32).toString('hex');
      const expires = new Date();
      expires.setHours(expires.getHours() + 24); // Hết hạn sau 24h

      candidate = await (this.prisma as any).candidate.create({
        data: {
          email,
          fullName: reqUser.fullName || reqUser.firstName || 'Ứng viên',
          googleId: reqUser.googleId,
          avatarUrl: reqUser.picture,
          phone: '', 
          isEmailVerified: false,
          emailVerificationToken: verificationToken,
          emailVerificationExpires: expires
        }
      });

      // 2. GỬI EMAIL XÁC THỰC
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const verifyLink = `${frontendUrl}/auth/verify?token=${verificationToken}`;
      
      await this.mailer.sendCandidateVerificationEmail(
        email,
        candidate.fullName,
        verifyLink
      );

      return {
        isNew: true,
        email: email
      };
    } else {
      // 3. CẬP NHẬT THÔNG TIN NẾU LÀ NGƯỜI DÙNG CŨ
      candidate = await (this.prisma as any).candidate.update({
        where: { email },
        data: {
          googleId: reqUser.googleId,
          avatarUrl: reqUser.picture,
          fullName: reqUser.fullName || reqUser.firstName || candidate.fullName,
        }
      });
    }

    // Log Action for Candidate
    await this.audit.log({
      userId: null,
      action: 'SOCIAL_LOGIN_SUCCESS',
      entity: 'Candidate',
      entityId: candidate.id,
      details: { email: candidate.email, provider: 'google', candidateId: candidate.id, isNew }
    });

    const payload = { sub: candidate.id, email: candidate.email, role: 'CANDIDATE' };
    return {
      token: this.jwt.sign(payload),
      isNew: false,
      isVerified: candidate.isEmailVerified
    };
  }

  async verifyCandidateEmail(token: string) {
    const candidate = await (this.prisma as any).candidate.findUnique({
      where: { emailVerificationToken: token }
    });

    if (!candidate) {
      throw new UnauthorizedException('Mã xác thực không hợp lệ');
    }

    if (candidate.emailVerificationExpires < new Date()) {
      throw new UnauthorizedException('Mã xác thực đã hết hạn');
    }

    // Kích hoạt tài khoản
    await (this.prisma as any).candidate.update({
      where: { id: candidate.id },
      data: {
        isEmailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null
      }
    });

    const payload = { sub: candidate.id, email: candidate.email, role: 'CANDIDATE' };
    return {
      token: this.jwt.sign(payload),
      email: candidate.email
    };
  }

  async register(email: string, password: string, role: any) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await (this.prisma as any).user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        role,
      },
      select: { id: true, email: true, role: true, createdAt: true },
    });

    // Log Action
    await this.audit.log({
      userId: user.id,
      action: 'USER_REGISTERED',
      entity: 'User',
      entityId: user.id,
      details: { email: user.email, role: role }
    });

    return user;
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

  async findAllCandidates() {
    return (this.prisma as any).candidate.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        googleId: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
