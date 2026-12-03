import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailerService } from '../mailer/mailer.service';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class CandidatesService {
  // ... existing code ...
  createCandidate(data: {
    fullName: string;
    email: string;
    phone?: string;
    source?: string;
  }) {
    return this.prisma.candidate.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone ?? '',
        source: (data.source as any) ?? 'DIRECT', // enum CandidateSource: DIRECT/FACEBOOK/LINKEDIN/OTHER
      },
    });
  }
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
    private readonly storage: StorageService,
  ) {}

  findAll(isBlacklisted?: boolean, page: number = 1, limit: number = 50) {
    const where = isBlacklisted !== undefined ? { isBlacklisted } : undefined;
    return this.prisma.candidate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async countAll(isBlacklisted?: boolean) {
    const where = isBlacklisted !== undefined ? { isBlacklisted } : undefined;
    return this.prisma.candidate.count({ where });
  }

  findAllNoPagination(isBlacklisted?: boolean) {
    return this.prisma.candidate.findMany({
      where: isBlacklisted !== undefined ? { isBlacklisted } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    if (!id || id === 'undefined' || id === 'null') {
      return null;
    }
    return this.prisma.candidate.findUnique({ where: { id } });
  }

  /**
   * Tạo và gửi link xác thực email
   */
  async sendVerification(email: string, fullName?: string) {
    const token = randomUUID();
    const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 phút

    // Tìm hoặc tạo ứng viên
    const candidate = await this.prisma.candidate.upsert({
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
    const webUrl =
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const verifyLink = `${webUrl}/verify-email?token=${token}`;

    // Gửi mail (Background)
    this.mailer
      .sendCandidateVerificationEmail(
        email,
        fullName || candidate.fullName,
        verifyLink,
      )
      .catch((e) => console.error('Lỗi gửi mail xác thực:', e));

    return {
      success: true,
      message: 'Link xác thực đã được gửi tới email của bạn.',
    };
  }

  /**
   * Xác thực token từ link email
   */
  async verifyEmail(token: string) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { emailVerificationToken: token },
    });

    if (!candidate) {
      throw new BadRequestException(
        'Mã xác thực không hợp lệ hoặc đã qua sử dụng.',
      );
    }

    if (
      candidate.emailVerificationExpires &&
      candidate.emailVerificationExpires < new Date()
    ) {
      throw new BadRequestException('Liên kết xác thực đã hết hạn.');
    }

    await this.prisma.candidate.update({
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
    const candidate = await this.prisma.candidate.findUnique({
      where: { email },
      select: { isEmailVerified: true },
    });

    return { isVerified: !!candidate?.isEmailVerified };
  }

  async findApplicationsByEmail(email: string) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!candidate) return [];

    return this.prisma.application.findMany({
      where: { candidateId: candidate.id },
      include: {
        job: {
          select: { id: true, title: true, department: true, status: true },
        },
        candidate: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            cvUrl: true,
            skills: true,
          },
        },
        interviews: { select: { id: true, scheduledAt: true, status: true } },
      },
      orderBy: { appliedAt: 'desc' },
    });
  }

  blacklist(id: string, reason: string) {
    return this.prisma.candidate.update({
      where: { id },
      data: { isBlacklisted: true, blacklistReason: reason },
    });
  }

  unblacklist(id: string) {
    return this.prisma.candidate.update({
      where: { id },
      data: { isBlacklisted: false, blacklistReason: null },
    });
  }

  /**
   * Lấy đường dẫn tải xuống CV (Ép tải về)
   */
  async getDownloadCvUrl(id: string) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id },
      select: { cvUrl: true },
    });

    if (!candidate || !candidate.cvUrl) {
      throw new NotFoundException('Không tìm thấy CV cho ứng viên này.');
    }

    return {
      downloadUrl: this.storage.getDownloadUrl(candidate.cvUrl),
    };
  }

  /**
   * Truyền luồng dữ liệu CV trực tiếp về trình duyệt (Proxy)
   */
  async streamCv(filename: string, res: any) {
    const publicUrl = this.storage.getPublicUrl(filename);
    return this.storage.streamFileFromUrl(publicUrl, res);
  }
}
