import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { AiService } from '../ai/ai.service';
import { StorageService } from '../storage/storage.service';
import { MailerService } from '../mailer/mailer.service';
import { AuditService } from '../audit/audit.service';
import { JobsService } from '../jobs/jobs.service';
import { NotificationsService } from '../notifications/notifications.service';


@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly storage: StorageService,
    private readonly mailer: MailerService,
    private readonly audit: AuditService,
    private readonly jobs: JobsService,
    private readonly notifications: NotificationsService,
  ) {}

  // Lấy danh sách theo status + RBAC
  findAll(jobId?: string, status?: string, user?: { id: string, role: string }, pagination?: PaginationDto) {
    const where: any = {};
    if (jobId) where.jobId = jobId;
    if (status) where.status = status;

    // RBAC: Interviewer chỉ thấy ứng viên họ tham gia phỏng vấn
    if (user?.role === 'INTERVIEWER') {
      where.interviews = {
        some: {
          assignments: {
            some: { userId: user.id }
          }
        }
      };
    }

    // RBAC: Candidate chỉ thấy hồ sơ của chính mình
    if (user?.role === 'CANDIDATE') {
      where.candidateId = user.id;
    }

const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    return this.prisma.application.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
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
        interviews: { select: { id: true, scheduledAt: true, status: true } }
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

    // Kiểm tra job tồn tại và trạng thái
    const job = await this.prisma.jobPosting.findUnique({
      where: { id: data.jobId },
    });
    if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại');
    if (job.status === 'CLOSED') {
      throw new BadRequestException('Vị trí này đã tuyển đủ hoặc đã dừng nhận hồ sơ.');
    }

    // Upload CV lên Supabase Storage hoặc lưu URL
    let cvUrl: string | null = data.cvUrl ?? null;
    if (data.cvFile && data.cvFile.path) {
      try {
        cvUrl = await this.storage.uploadDiskFile(
          data.cvFile.path,
          data.cvFile.originalname,
          data.cvFile.mimetype,
        );
      } catch (uploadError) {
        console.error('Upload CV thất bại, tiếp tục nộp đơn không có CV:', uploadError);
        // Không throw - cho phép nộp đơn dù không upload được CV
        cvUrl = null;
      }
    } else if (data.cvFile && data.cvFile.buffer) {
       // Fallback for legacy memory storage
       try {
         cvUrl = await this.storage.uploadBuffer(
           data.cvFile.buffer,
           data.cvFile.originalname,
           data.cvFile.mimetype,
         );
       } catch (e) {
          cvUrl = null;
       }
    }

    // 1. Tìm hoặc tạo Candidate
    let candidate = await this.prisma.candidate.findUnique({
      where: { email: data.email },
    });

    // Email verification check: 
    // - If candidate exists and is NOT Google OAuth (no googleId), must be verified
    // - Google OAuth candidates are auto-verified by Google
    // - New candidates (not exists) are allowed to apply and will be created
    if (candidate && !candidate.googleId && !candidate.isEmailVerified) {
       throw new BadRequestException('Email của bạn chưa được xác thực. Vui lòng xác thực email trước khi nộp đơn.');
    }

    // Đọc dữ liệu nhị phân nếu cần lưu vào DB (CÁCH 2)
    let cvBinary: Buffer | null = null;
    if (cvUrl?.startsWith('database://')) {
      try {
        if (data.cvFile && data.cvFile.path) {
          cvBinary = fs.readFileSync(data.cvFile.path);
        } else if (data.cvFile && data.cvFile.buffer) {
          cvBinary = data.cvFile.buffer;
        }
      } catch (err) {
        console.error('Lỗi khi đọc file nhị phân để lưu DB:', err);
      }
    }

    if (candidate) {
      candidate = await this.prisma.candidate.update({
        where: { id: candidate.id },
        data: {
          fullName: data.fullName,
          phone: data.phone,
          cvUrl: cvUrl ?? candidate.cvUrl,
          cvBinary: cvBinary ?? undefined,
        },
      });
    } else {
      candidate = await this.prisma.candidate.create({
        data: {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          cvUrl,
          cvBinary,
          source: (data.source as any) ?? 'DIRECT',
        },
      });
    }

    // 2. Kiểm tra trùng đơn
    const existingApp = await this.prisma.application.findUnique({
      where: {
        candidateId_jobId: {
          candidateId: candidate.id,
          jobId: data.jobId,
        },
      },
    });
    if (existingApp) {
      // Thay vì throw 409, chúng ta cập nhật timestamp và báo thành công
      await this.prisma.application.update({
        where: { id: existingApp.id },
        data: { lastActionAt: new Date() }
      });

      return {
        success: true,
        message: 'Thông tin hồ sơ ứng tuyển của bạn đã được cập nhật thành công!',
        applicationId: existingApp.id,
        hasCv: !!cvUrl,
        isUpdate: true,
      };
    }

    // 3. Tạo Application
    const application = await this.prisma.application.create({
      data: {
        candidateId: candidate.id,
        jobId: data.jobId,
        status: 'NEW',
      },
      include: { job: true },
    });

    // Log Action
    await this.audit.log({
      userId: null,
      action: 'APPLICATION_APPLIED',
      entity: 'Application',
      entityId: application.id,
      details: { candidateEmail: data.email, jobTitle: application.job?.title }
    });

    // 4. Gửi email xác nhận (Background)
    if (application.job) {
      this.mailer.sendApplicationReceivedEmail(
        data.email,
        data.fullName,
        application.job.title,
      ).catch(e => console.error('Lỗi gửi email xác nhận (BG):', e));
    }

    // 5. Thông báo cho Admin/HR (Background)
    this.notifications.notifyAdmins({
      title: 'Hồ sơ ứng tuyển mới',
      message: `${data.fullName} vừa ứng tuyển vị trí ${application.job.title}`,
      link: `/dashboard/pipeline?jobId=${data.jobId}`
    }).catch(e => console.error('Lỗi gửi thông báo hệ thống (BG):', e));

    return {
      success: true,
      message: 'Đơn ứng tuyển đã được ghi nhận!',
      applicationId: application.id,
      hasCv: !!cvUrl,
    };
  }

/**
    * 1-Click Apply dành cho ứng viên đã đăng nhập (Google/Social)
    * Note: Email is considered verified for Google OAuth users since Google already verified it.
    */
  async applyWithProfile(candidateId: string, jobId: string) {
    const job = await this.prisma.jobPosting.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại');
    if (job.status === 'CLOSED') {
      throw new BadRequestException('Vị trí này đã tuyển đủ hoặc đã dừng nhận hồ sơ.');
    }

    const candidate = await this.prisma.candidate.findUnique({ where: { id: candidateId } });
    if (!candidate) throw new NotFoundException('Thông tin ứng viên không tồn tại');

    // Kiểm tra trùng đơn
    const existingApp = await this.prisma.application.findUnique({
      where: {
        candidateId_jobId: {
          candidateId,
          jobId,
        },
      },
    });
    if (existingApp) {
      // Cập nhật timestamp cho đơn hiện có
      await this.prisma.application.update({
        where: { id: existingApp.id },
        data: { lastActionAt: new Date() }
      });

      return {
        success: true,
        message: 'Hồ sơ của bạn đã được cập nhật thành công bằng tài khoản Profile!',
        applicationId: existingApp.id,
        isUpdate: true,
      };
    }

    const application = await this.prisma.application.create({
      data: {
        candidateId,
        jobId,
        status: 'NEW',
      },
      include: { job: true },
    });

    // Log Action
    await this.audit.log({
      userId: candidateId,
      action: 'APPLICATION_PROFILE_APPLIED',
      entity: 'Application',
      entityId: application.id,
      details: { jobTitle: job.title }
    });

    // Gửi email (Background)
    this.mailer.sendApplicationReceivedEmail(
      candidate.email,
      candidate.fullName,
      job.title,
    ).catch(e => console.error('Lỗi gửi email apply with profile (BG):', e));

    return {
      success: true,
      message: 'Nộp đơn thành công bằng tài khoản Profile!',
      applicationId: application.id,
    };
  }

  async update(id: string, data: { status?: string; notes?: string; isTalentPool?: boolean }, userId?: string) {
    const app = await this.prisma.application.update({
      where: { id },
      data: {
        ...data,
        lastActionAt: new Date(),
      },
      include: { candidate: true, job: true },
    });

    if (data.status === 'REJECTED') {
      this.mailer.sendRejectionEmail(
        app.candidate.email,
        app.candidate.fullName,
        app.job.title,
      ).catch(e => console.error('Lỗi gửi email từ chối (BG):', e));
    }

    await this.audit.log({
      userId: userId || null,
      action: data.status ? `UPDATE_STATUS_${data.status}` : 'UPDATE_NOTES',
      entity: 'Application',
      entityId: id,
      details: data
    });

    return app;
  }

  async updateStatus(id: string, status: string) {
    return this.update(id, { status });
  }

  toggleTalentPool(id: string, isTalentPool: boolean) {
    return this.prisma.application.update({
      where: { id },
      data: { isTalentPool },
    });
  }

  /**
   * Kích hoạt AI để phân tích hồ sơ
   */
   async analyzeWithAi(id: string, userId?: string) {
    const app = await this.findOne(id);
    
    const aiResult = await this.ai.summarizeCvForHR({
      cvUrl: app.candidate.cvUrl,
      cvBuffer: (app.candidate.cvUrl?.startsWith('database://') || app.candidate.cvBinary) 
        ? app.candidate.cvBinary 
        : undefined,
      candidateName: app.candidate.fullName,
      jobTitle: app.job.title,
      rawText: (app.candidate.cvUrl || app.candidate.cvBinary) ? undefined : 'No CV content, please analyze based on metadata only'
    });

    const updatedApp = await this.prisma.application.update({
      where: { id },
      data: {
        aiMatchingScore: (Number(aiResult.overallRating) || 3) * 20,
        aiAnalysis: aiResult as any
      }
    });

    await this.audit.log({
      userId: userId || null,
      action: 'AI_ANALYSIS_COMPLETED',
      entity: 'Application',
      entityId: id,
      details: { score: (Number(aiResult.overallRating) || 3) * 20 }
    });

    return updatedApp;
  }

  /**
   * Cập nhật trạng thái Offer và kiểm tra headcount
   */
  async updateOfferStatus(applicationId: string, status: string) {
    // 1. Cập nhật Offer
    const offer = await this.prisma.offer.update({
      where: { applicationId },
      data: { status },
      include: { application: { include: { job: true } } }
    });

    // 2. Nếu Offer được ACCEPTED, kiểm tra headcount
    if (status === 'ACCEPTED') {
      const jobId = offer.application.jobId;
      await this.jobs.checkAndCloseJob(jobId);
    }

    return offer;
  }

  /**
   * Lấy danh sách hồ sơ của chính người dùng hiện tại (Candidate)
   */
  async findMyApplications(candidateId: string) {
    if (!candidateId) {
       throw new BadRequestException('ID ứng viên không hợp lệ hoặc bị thiếu.');
    }

    return this.prisma.application.findMany({
      where: { candidateId },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            department: true,
            status: true,
          }
        },
        interviews: {
          select: {
            id: true,
            status: true,
            scheduledAt: true,
          }
        }
      },
      orderBy: { appliedAt: 'desc' },
    });
  }
}
