import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailerService } from '../mailer/mailer.service';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';

@Injectable()
export class CandidatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  findAll(isBlacklisted?: boolean) {
    return this.prisma.candidate.findMany({
      where: isBlacklisted !== undefined ? { isBlacklisted } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: string) {
    return this.prisma.candidate.findUniqueOrThrow({ where: { id } });
  }

  /**
   * Tạo và gửi link xác thực email
   */
  async sendVerification(email: string, fullName?: string) {
    const token = randomUUID();
    const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 phút

    // Tìm hoặc tạo ứng viên
    const candidate = await (this.prisma as any).candidate.upsert({
      where: { email },
      update: {
        emailVerificationToken: token,
        emailVerificationExpires: expires,
      },
      create: {
        email: email,
        fullName: fullName || 'Ứng viên',
        phone: '', // Placeholder
        emailVerificationToken: token,
        emailVerificationExpires: expires,
      },
    });

    // Tạo link xác thực trỏ về frontend
    const webUrl = this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const verifyLink = `${webUrl}/verify-email?token=${token}`;

    // Gửi mail (Background)
    this.mailer.sendCandidateVerificationEmail(email, fullName || candidate.fullName, verifyLink)
      .catch(e => console.error('Lỗi gửi mail xác thực:', e));

    return { success: true, message: 'Link xác thực đã được gửi tới email của bạn.' };
  }

  /**
   * Xác thực token từ link email
   */
  async verifyEmail(token: string) {
    const candidate = await (this.prisma as any).candidate.findUnique({
      where: { emailVerificationToken: token },
    });

    if (!candidate) {
      throw new BadRequestException('Mã xác thực không hợp lệ hoặc đã qua sử dụng.');
    }

    if (candidate.emailVerificationExpires && candidate.emailVerificationExpires < new Date()) {
      throw new BadRequestException('Liên kết xác thực đã hết hạn.');
    }

    await (this.prisma as any).candidate.update({
      where: { id: candidate.id },
      data: {
        isEmailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });

    return { success: true, message: 'Xác thực email thành công!' };
  }

  /**
   * Kiểm tra trạng thái xác thực (dùng cho frontend Polling)
   */
  async checkVerificationStatus(email: string) {
    const candidate = await (this.prisma as any).candidate.findUnique({
      where: { email },
      select: { isEmailVerified: true }
    });

    return { isVerified: !!candidate?.isEmailVerified };
  }

  blacklist(id: string, reason: string) {
    return this.prisma.candidate.update({ where: { id }, data: { isBlacklisted: true, blacklistReason: reason } });
  }

  unblacklist(id: string) {
    return this.prisma.candidate.update({ where: { id }, data: { isBlacklisted: false, blacklistReason: null } });
  }
}
