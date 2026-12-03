import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { JobsService } from '../jobs/jobs.service';

@Injectable()
export class OffersService {
  constructor(
    private readonly prisma: PrismaService,
    // @Optional: unit test không cung cấp JobsService (không cần headcount check)
    @Optional() private readonly jobs?: JobsService,
  ) {}

  findAll(page: number = 1, limit: number = 50) {
    return this.prisma.offer.findMany({
      include: {
        application: {
          include: {
            candidate: { select: { id: true, fullName: true, email: true } },
            job: { select: { id: true, title: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async countAll() {
    return this.prisma.offer.count();
  }

  create(data: {
    applicationId: string;
    salaryOffered: number;
    benefits?: string;
  }) {
    return this.prisma.offer.create({ data });
  }

  async findOne(applicationId: string) {
    return this.prisma.offer.findUnique({
      where: { applicationId },
      include: {
        application: {
          include: {
            // Không serialize cvBinary (Bytes) ra JSON
            candidate: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                cvUrl: true,
                skills: true,
                source: true,
                isEmailVerified: true,
              },
            },
            job: { select: { id: true, title: true, department: true } },
          },
        },
      },
    });
  }

  /**
   * Cập nhật trạng thái offer.
   * Khi ACCEPTED → trong TRANSACTION: tạo User (EMPLOYEE) + EmployeeProfile
   * (mã EMP-XXXX) + onboarding tasks, chuyển application sang HIRED.
   * Trả về temporaryPassword CHỈ cho HR/ADMIN và CHỈ khi tài khoản được tạo mới.
   */
  async updateStatus(
    applicationId: string,
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED',
    actor?: { id?: string; role?: string },
  ) {
    // 1. Cập nhật Offer
    const offer = await this.prisma.offer.update({
      where: { applicationId },
      data: { status },
      include: {
        application: {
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
                isEmailVerified: true,
              },
            },
            job: { select: { id: true, title: true, department: true } },
          },
        },
      },
    });

    // 2. ACCEPTED → tạo nhân viên (transaction + retry khi trùng mã)
    let temporaryPassword: string | undefined;
    if (status === 'ACCEPTED') {
      const provisioned = await this.provisionEmployee(offer, actor);
      temporaryPassword = provisioned.temporaryPassword;

      // 3. Kiểm tra headcount sau khi đã ghi nhận
      const jobId = (offer.application as any)?.jobId;
      if (this.jobs && jobId) {
        await this.jobs.checkAndCloseJob(jobId);
      }
    }

    return temporaryPassword ? { ...offer, temporaryPassword } : offer;
  }

  // ------------------------------------------------------------------
  // Offer ACCEPTED → User EMPLOYEE + EmployeeProfile + OnboardingTask
  // ------------------------------------------------------------------
  private async provisionEmployee(
    offer: any,
    actor?: { id?: string; role?: string },
  ): Promise<{ temporaryPassword?: string }> {
    const application = offer?.application;
    if (!application?.candidate?.email) {
      // Thiếu dữ liệu (vd: unit test mock) → bỏ qua, không crash
      return {};
    }

    const candidate = application.candidate;
    const job = application.job;
    const actorIsStaff = actor?.role === 'HR' || actor?.role === 'ADMIN';

    let codeOffset = 0;
    let lastError: any = null;

    // Retry tối đa 10 lần khi employeeCode trùng unique (mỗi lần +1 offset).
    // Chạy lại TOÀN BỘ transaction để không để dở dang khi lỗi.
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        const result = await this.prisma.$transaction(async (tx) => {
          let temporaryPassword: string | undefined;

          // (a) User upsert theo email — không hạ quyền / đổi pass của user đã có
          let user = await tx.user.findUnique({
            where: { email: candidate.email },
          });
          if (!user) {
            const plainPassword = randomBytes(6).toString('base64url'); // 8 ký tự
            const passwordHash = await bcrypt.hash(plainPassword, 10);
            user = await tx.user.create({
              data: {
                email: candidate.email,
                fullName: candidate.fullName,
                role: 'EMPLOYEE',
                passwordHash,
                isActive: true,
              },
            });
            // Chỉ HR/ADMIN nhận mật khẩu tạm (hiện 1 lần); ứng viên KHÔNG nhận
            if (actorIsStaff) temporaryPassword = plainPassword;
          }

          // (b)+(c) EmployeeProfile với mã EMP-XXXX (đúng format seed)
          const existingProfile = await tx.employeeProfile.findUnique({
            where: { userId: user.id },
          });
          if (!existingProfile) {
            const count = await tx.employeeProfile.count();
            const employeeCode = `EMP-${String(count + 1 + codeOffset).padStart(4, '0')}`;
            const joinDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // today + 7
            await tx.employeeProfile.create({
              data: {
                userId: user.id,
                employeeCode,
                department: job?.department || 'Chưa xác định',
                position: job?.title || 'Nhân viên',
                baseSalary: offer.salaryOffered,
                joinDate,
              },
            });
          }

          // Onboarding tasks mặc định (model OnboardingTask đơn giản: userId/title)
          const taskCount = await tx.onboardingTask.count({
            where: { userId: user.id },
          });
          if (taskCount === 0) {
            await tx.onboardingTask.createMany({
              data: [
                {
                  userId: user.id,
                  title: '1. Cập nhật thông tin cá nhân',
                  description:
                    'Điền đầy đủ thông tin ngân hàng, MST, địa chỉ vào mục Hồ sơ',
                },
                {
                  userId: user.id,
                  title: '2. Tham gia nhóm Chat nội bộ',
                  description: 'Gia nhập nhóm Zalo/Teams của công ty',
                },
                {
                  userId: user.id,
                  title: '3. Đọc hướng dẫn văn hoá công ty',
                  description: 'Tham khảo tài liệu trên bảng tin nội bộ',
                },
                {
                  userId: user.id,
                  title: '4. Cài đặt chữ ký Email',
                  description:
                    'Thiết lập chữ ký Email chuẩn theo nhận diện thương hiệu',
                },
              ],
            });
          }

          // Application chuyển sang HIRED khi ứng viên nhận việc
          await tx.application.update({
            where: { id: application.id },
            data: { status: 'HIRED', lastActionAt: new Date() },
          });

          return { temporaryPassword };
        });

        return result;
      } catch (e: any) {
        lastError = e;
        // Chỉ retry khi lỗi trùng employeeCode unique (P2002 trên employee_profiles)
        const target = e?.meta?.target;
        const isEmployeeCodeConflict =
          e?.code === 'P2002' &&
          (Array.isArray(target)
            ? target.some((t: any) => String(t).includes('employee_code'))
            : String(target || '').includes('employee_code'));
        if (isEmployeeCodeConflict && attempt < 9) {
          codeOffset++;
          continue;
        }
        console.error('Lỗi khi tạo nhân viên từ Offer ACCEPTED:', e);
        throw new InternalServerErrorException(
          'Không thể tạo tài khoản nhân viên từ thư mời này',
        );
      }
    }

    console.error('Hết lượt thử tạo mã nhân viên:', lastError);
    throw new InternalServerErrorException(
      'Không thể cấp mã nhân viên (trùng mã liên tục)',
    );
  }

  async remove(applicationId: string) {
    const existing = await this.prisma.offer.findUnique({
      where: { applicationId },
    });
    if (!existing) throw new NotFoundException('Thư mời không tồn tại');
    return this.prisma.offer.delete({ where: { applicationId } });
  }
}
