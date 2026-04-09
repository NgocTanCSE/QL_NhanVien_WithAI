import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { StorageService } from '../storage/storage.service';
import { MailerService } from '../mailer/mailer.service';
import { ApplicationStatus } from '@repo/db';
import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
import * as streamifier from 'streamifier';

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly storage: StorageService,
    private readonly mailer: MailerService,
  ) {
    // Cloudinary Configuration - SECURE (Using Environment Variables)
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  // Upload file lên Cloudinary và trả về secure_url
  async uploadToCloudinary(file: Express.Multer.File): Promise<string> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'ats-cvs',
          resource_type: 'raw', // Dùng 'raw' để giữ nguyên định dạng PDF
        },
        (error: UploadApiErrorResponse, result: UploadApiResponse) => {
          if (error) return reject(error);
          resolve(result.secure_url);
        },
      );
      streamifier.createReadStream(file.buffer).pipe(uploadStream);
    });
  }

  // Lấy danh sách theo status (dùng cho Kanban Board)
  findAll(jobId?: string, status?: ApplicationStatus) {
    return this.prisma.application.findMany({
      where: {
        ...(jobId && { jobId }),
        ...(status && { status }),
      },
      include: {
        candidate: { select: { id: true, fullName: true, email: true, phone: true, cvUrl: true, skills: true, source: true } },
        job: { select: { id: true, title: true } },
        interviews: { select: { id: true, scheduledAt: true, status: true } },
      },
      orderBy: [{ aiMatchingScore: 'desc' }, { appliedAt: 'desc' }],
    });
  }

  async findOne(id: string, userRole?: string) {
    const app = await this.prisma.application.findUnique({
      where: { id },
      include: {
        candidate: true,
        job: true,
        evaluations: { include: { interviewer: { select: { id: true, email: true } } } },
        interviews: { include: { assignments: { include: { user: { select: { id: true, email: true } } } } } },
        offer: true,
        tests: true,
      },
    });
    if (!app) throw new NotFoundException('Đơn ứng tuyển không tồn tại');

    // Che lương nếu role = INTERVIEWER
    if (userRole === 'INTERVIEWER' && app.candidate) {
      (app.candidate as any).expectedSalary = undefined;
    }
    return app;
  }

  // Nộp đơn (dùng cho Career Site - Guest apply)
  async applyPublic(data: {
    fullName: string; email: string; phone: string;
    jobId: string; cvUrl?: string; source?: string;
  }) {
    if (!data.jobId) throw new BadRequestException('Mã công việc (jobId) không hợp lệ');

    // 1. Tìm hoặc tạo Candidate
    let candidate = await this.prisma.candidate.findUnique({
      where: { email: data.email }
    });

    if (candidate) {
      // Cập nhật thông tin mới nhất nếu có thay đổi (email không đổi)
      candidate = await this.prisma.candidate.update({
        where: { id: candidate.id },
        data: {
          fullName: data.fullName,
          phone: data.phone,
          cvUrl: data.cvUrl || candidate.cvUrl, // Giữ CV cũ nếu lần này không upload
        }
      });
    } else {
      candidate = await this.prisma.candidate.create({
        data: {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          cvUrl: data.cvUrl,
          source: (data.source as any) ?? 'DIRECT',
        },
      });
    }

    // 2. Kiểm tra xem đã nộp đơn cho Job này chưa (Tránh lỗi 500 do Unique constraint)
    const existingApp = await this.prisma.application.findUnique({
      where: {
        candidateId_jobId: {
          candidateId: candidate.id,
          jobId: data.jobId
        }
      }
    });

    if (existingApp) {
      throw new ConflictException('Bạn đã nộp đơn cho vị trí này rồi. Chúng tôi đang xem xét hồ sơ của bạn.');
    }

    // 3. Tạo Application
    const application = await this.prisma.application.create({
      data: { 
        candidateId: candidate.id, 
        jobId: data.jobId, 
        status: 'NEW' 
      },
      include: { job: true },
    });

    // Gửi Auto-reply email
    try {
      if (application.job) {
        await this.mailer.sendApplicationReceivedEmail(data.email, data.fullName, application.job.title);
      }
    } catch (e) {
      console.error('Lỗi gửi email auto-reply:', e);
    }

    return application;
  }

  // Cập nhật trạng thái Pipeline (Kanban kéo thả)
  async updateStatus(id: string, status: ApplicationStatus) {
    const app = await this.prisma.application.update({
      where: { id },
      data: { status },
      include: { candidate: true, job: true },
    });

    // Gửi email từ chối tự động
    if (status === 'REJECTED') {
      try {
        await this.mailer.sendRejectionEmail(app.candidate.email, app.candidate.fullName, app.job.title);
      } catch (e) {
        console.error('Lỗi gửi email từ chối:', e);
      }
    }
    return app;
  }

  // Đánh dấu Talent Pool
  toggleTalentPool(id: string, isTalentPool: boolean) {
    return this.prisma.application.update({ where: { id }, data: { isTalentPool } });
  }
}
