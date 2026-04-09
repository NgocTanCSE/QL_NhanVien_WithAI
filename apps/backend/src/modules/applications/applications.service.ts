import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { StorageService } from '../storage/storage.service';
import { MailerService } from '../mailer/mailer.service';


@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly storage: StorageService,
    private readonly mailer: MailerService,
  ) {}

  // Lấy danh sách theo status
  findAll(jobId?: string, status?: string) {
    return (this.prisma as any).application.findMany({
      where: {
        ...(jobId && { jobId }),
        ...(status && { status }),
      },
      include: {
        candidate: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            cvUrl: true,
            skills: true,
            source: true,
          },
        },
        job: { select: { id: true, title: true } },
        interviews: { select: { id: true, scheduledAt: true, status: true } },
      },
      orderBy: [{ aiMatchingScore: 'desc' }, { appliedAt: 'desc' }],
    });
  }

  async findOne(id: string, userRole?: string) {
    const app = await (this.prisma as any).application.findUnique({
      where: { id },
      include: {
        candidate: true,
        job: true,
        evaluations: {
          include: {
            interviewer: { select: { id: true, email: true } },
          },
        },
        interviews: {
          include: {
            assignments: {
              include: { user: { select: { id: true, email: true } } },
            },
          },
        },
        offer: true,
        tests: true,
      },
    });
    if (!app) throw new NotFoundException('Đơn ứng tuyển không tồn tại');
    if (userRole === 'INTERVIEWER' && app.candidate) {
      (app.candidate as any).expectedSalary = undefined;
    }
    return app;
  }

  /**
   * Nộp đơn từ Career Site
   * Hỗ trợ cả file upload (memoryStorage buffer) và URL fallback
   */
  async applyPublic(data: {
    fullName: string;
    email: string;
    phone: string;
    jobId: string;
    cvFile?: any; // multer file from memoryStorage
    cvUrl?: string;
    source?: string;
  }) {
    if (!data.jobId) throw new BadRequestException('Mã công việc (jobId) không hợp lệ');

    // Kiểm tra job tồn tại
    const job = await (this.prisma as any).jobPosting.findUnique({
      where: { id: data.jobId },
    });
    if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại');

    // Upload CV lên Supabase Storage hoặc lưu URL
    let cvUrl: string | null = data.cvUrl ?? null;
    if (data.cvFile?.buffer) {
      try {
        cvUrl = await this.storage.uploadBuffer(
          data.cvFile.buffer,
          data.cvFile.originalname,
          data.cvFile.mimetype,
        );
      } catch (uploadError) {
        console.error('Upload CV thất bại, tiếp tục nộp đơn không có CV:', uploadError);
        // Không throw - cho phép nộp đơn dù không upload được CV
        cvUrl = null;
      }
    }

    // 1. Tìm hoặc tạo Candidate
    let candidate = await (this.prisma as any).candidate.findUnique({
      where: { email: data.email },
    });

    if (candidate) {
      candidate = await (this.prisma as any).candidate.update({
        where: { id: candidate.id },
        data: {
          fullName: data.fullName,
          phone: data.phone,
          cvUrl: cvUrl ?? candidate.cvUrl,
        },
      });
    } else {
      candidate = await (this.prisma as any).candidate.create({
        data: {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          cvUrl,
          source: (data.source as any) ?? 'DIRECT',
        },
      });
    }

    // 2. Kiểm tra trùng đơn
    const existingApp = await (this.prisma as any).application.findUnique({
      where: {
        candidateId_jobId: {
          candidateId: candidate.id,
          jobId: data.jobId,
        },
      },
    });
    if (existingApp) {
      throw new ConflictException(
        'Bạn đã nộp đơn cho vị trí này rồi. Chúng tôi đang xem xét hồ sơ của bạn.',
      );
    }

    // 3. Tạo Application
    const application = await (this.prisma as any).application.create({
      data: {
        candidateId: candidate.id,
        jobId: data.jobId,
        status: 'NEW',
      },
      include: { job: true },
    });

    // 4. Gửi email xác nhận
    try {
      if (application.job) {
        await this.mailer.sendApplicationReceivedEmail(
          data.email,
          data.fullName,
          application.job.title,
        );
      }
    } catch (mailError) {
      console.error('Lỗi gửi email xác nhận:', mailError);
    }

    return {
      success: true,
      message: 'Đơn ứng tuyển đã được ghi nhận!',
      applicationId: application.id,
      hasCv: !!cvUrl,
    };
  }

  async updateStatus(id: string, status: string) {
    const app = await (this.prisma as any).application.update({
      where: { id },
      data: { status },
      include: { candidate: true, job: true },
    });

    if (status === 'REJECTED') {
      try {
        await this.mailer.sendRejectionEmail(
          app.candidate.email,
          app.candidate.fullName,
          app.job.title,
        );
      } catch (e) {
        console.error('Lỗi gửi email từ chối:', e);
      }
    }
    return app;
  }

  toggleTalentPool(id: string, isTalentPool: boolean) {
    return (this.prisma as any).application.update({
      where: { id },
      data: { isTalentPool },
    });
  }
}
