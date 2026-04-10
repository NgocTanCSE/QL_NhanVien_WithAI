import { Injectable, UnauthorizedException, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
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

    // Upsert Candidate profile
    const candidate = await (this.prisma as any).candidate.upsert({
      where: { email: reqUser.email },
      update: {
        googleId: reqUser.googleId,
        avatarUrl: reqUser.picture,
        fullName: reqUser.fullName || reqUser.firstName || 'Ứng viên',
      },
      create: {
        email: reqUser.email,
        googleId: reqUser.googleId,
        avatarUrl: reqUser.picture,
        fullName: reqUser.fullName || reqUser.firstName || 'Ứng viên',
        phone: '', // Bắt buộc ở schema cũ
      }
    });

    // Log Action for Candidate
    await this.audit.log({
      userId: null, // Bảng AuditLog bắt buộc userId phải thuộc bảng Users. Candidate có bảng riêng nên để null ở đây.
      action: 'SOCIAL_LOGIN_SUCCESS',
      entity: 'Candidate',
      entityId: candidate.id,
      details: { email: candidate.email, provider: 'google', candidateId: candidate.id }
    });

    const payload = { sub: candidate.id, email: candidate.email, role: 'CANDIDATE' };
    return {
      token: this.jwt.sign(payload)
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
