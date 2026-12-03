import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

const MAX_SALARY_VALUE = 999999999999.99; // Giới hạn 12 chữ số phần nguyên để an toàn cho Decimal(15, 2)

@Injectable()
export class JobsService {
  private readonly frontendUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {
    this.frontendUrl =
      this.config
        .get<string>('FRONTEND_URL', 'http://localhost:3000')
        ?.trim() || 'http://localhost:3000';
  }

  private validateSalaries(salaryMin?: number, salaryMax?: number) {
    if (
      salaryMin !== undefined &&
      salaryMin !== null &&
      salaryMin > MAX_SALARY_VALUE
    ) {
      throw new BadRequestException(
        `Lương tối thiểu không được vượt quá ${MAX_SALARY_VALUE.toLocaleString('vi-VN')} VNĐ`,
      );
    }
    if (
      salaryMax !== undefined &&
      salaryMax !== null &&
      salaryMax > MAX_SALARY_VALUE
    ) {
      throw new BadRequestException(
        `Lương tối đa không được vượt quá ${MAX_SALARY_VALUE.toLocaleString('vi-VN')} VNĐ`,
      );
    }
    if (salaryMin && salaryMax && salaryMin > salaryMax) {
      throw new BadRequestException(
        'Lương tối thiểu không được lớn hơn lương tối đa',
      );
    }
  }

  private getPublicJobCondition() {
    return {
      status: 'OPEN' as const,
      OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
    };
  }

  async findAll(status?: string, pagination?: PaginationDto) {
    try {
      const page = pagination?.page ?? 1;
      const limit = pagination?.limit ?? 20;
      const whereClause = status ? { status: status as any } : undefined;
      const jobs = await this.prisma.jobPosting.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          createdBy: { select: { id: true, email: true } },
          _count: { select: { applications: true } },
          applications: {
            where: { offer: { status: 'ACCEPTED' } },
            select: { id: true },
          },
        },
      });
      return jobs.map((job: any) => ({
        ...job,
        hiredCount: job.applications?.length || 0,
        applications: undefined, // Remove the array after counting to keep response small
      }));
    } catch (error) {
      console.error('Error fetching jobs:', error);
      throw new InternalServerErrorException(
        'Không thể tải danh sách tin tuyển dụng',
      );
    }
  }

  async findPublic() {
    try {
      return await this.prisma.jobPosting.findMany({
        where: this.getPublicJobCondition(),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          salaryMin: true,
          salaryMax: true,
          department: true,
          deadline: true,
          headcount: true,
          createdAt: true,
          _count: {
            select: { applications: true },
          },
        },
      });
    } catch (error) {
      console.error('Error fetching public jobs:', error);
      throw new InternalServerErrorException(
        'Không thể tải danh sách vị trí tuyển dụng',
      );
    }
  }

  async findPublicOne(id: string) {
    try {
      const job = await this.prisma.jobPosting.findFirst({
        where: { id, ...this.getPublicJobCondition() },
        select: {
          id: true,
          title: true,
          description: true,
          department: true,
          salaryMin: true,
          salaryMax: true,
          deadline: true,
          headcount: true,
          createdAt: true,
          _count: {
            select: { applications: true },
          },
        },
      });
      if (!job)
        throw new NotFoundException(
          'Tin tuyển dụng không tồn tại hoặc đã đóng',
        );
      return job;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Không thể tải chi tiết tin tuyển dụng',
      );
    }
  }

  async findOne(id: string) {
    const job = await this.prisma.jobPosting.findUnique({
      where: { id },
      include: { _count: { select: { applications: true } } },
    });
    if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại');
    return job;
  }

  async create(data: any) {
    const salaryMin = data.salaryMin ? Number(data.salaryMin) : null;
    const salaryMax = data.salaryMax ? Number(data.salaryMax) : null;

    this.validateSalaries(salaryMin, salaryMax);

    try {
      const job = await this.prisma.jobPosting.create({
        data: {
          ...data,
          salaryMin,
          salaryMax,
          headcount: data.headcount ? Number(data.headcount) : 1,
          deadline: data.deadline ? new Date(data.deadline) : null,
          status: data.status ?? 'OPEN',
          isFeatured: data.isFeatured ?? false,
        },
      });

      // Sinh public link ngay sau khi tạo
      const publicLink = `${this.frontendUrl}/jobs/${job.id}`;
      const updatedJob = await this.prisma.jobPosting.update({
        where: { id: job.id },
        data: { publicLink },
      });

      // Log Action
      await this.audit.log({
        userId: data.createdById || null,
        action: 'JOB_CREATED',
        entity: 'JobPosting',
        entityId: job.id,
        details: { title: job.title, department: job.department },
      });

      return updatedJob;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      console.error('Error creating job:', error);
      throw new InternalServerErrorException(
        `Không thể tạo tin tuyển dụng: ${error?.message}`,
      );
    }
  }

  async update(id: string, data: any) {
    await this.findOne(id);

    const salaryMin =
      data.salaryMin !== undefined
        ? data.salaryMin
          ? Number(data.salaryMin)
          : null
        : undefined;
    const salaryMax =
      data.salaryMax !== undefined
        ? data.salaryMax
          ? Number(data.salaryMax)
          : null
        : undefined;

    if (salaryMin !== undefined || salaryMax !== undefined) {
      this.validateSalaries(salaryMin as any, salaryMax as any);
    }

    try {
      const updatedJob = await this.prisma.jobPosting.update({
        where: { id },
        data: {
          ...data,
          salaryMin,
          salaryMax,
          headcount:
            data.headcount !== undefined
              ? data.headcount
                ? Number(data.headcount)
                : 1
              : undefined,
          deadline:
            data.deadline !== undefined
              ? data.deadline
                ? new Date(data.deadline)
                : null
              : undefined,
        },
      });

      // Log Action
      await this.audit.log({
        userId: null,
        action: 'JOB_UPDATED',
        entity: 'JobPosting',
        entityId: id,
        details: data,
      });

      return updatedJob;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      console.error('Error updating job:', error);
      throw new InternalServerErrorException(
        `Không thể cập nhật tin tuyển dụng: ${error?.message}`,
      );
    }
  }

  /**
   * Kiểm tra và đóng job nếu đã đủ người hoặc hết hạn
   */
  async checkAndCloseJob(id: string) {
    const job = await this.prisma.jobPosting.findUnique({
      where: { id },
      include: {
        applications: {
          where: { offer: { status: 'ACCEPTED' } },
        },
      },
    });

    if (!job) return;

    const hiredCount = job.applications?.length || 0;
    const isExpired = job.deadline && new Date(job.deadline) < new Date();

    if (hiredCount >= job.headcount || isExpired) {
      await this.prisma.jobPosting.update({
        where: { id },
        data: { status: 'CLOSED' },
      });
    }
  }

  async clone(id: string, createdById: string) {
    const original = await this.findOne(id);
    return this.prisma.jobPosting.create({
      data: {
        title: `[Bản sao] ${original.title}`,
        description: original.description,
        department: original.department,
        salaryMin: original.salaryMin,
        salaryMax: original.salaryMax,
        headcount: original.headcount ?? 1,
        status: 'DRAFT',
        createdById,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.jobPosting.delete({ where: { id } });
  }
}
