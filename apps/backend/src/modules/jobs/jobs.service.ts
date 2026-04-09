import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  private getPublicJobCondition() {
    return {
      status: 'OPEN' as const,
      OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
    };
  }

  async findAll(status?: string) {
    try {
      return await (this.prisma as any).jobPosting.findMany({
        where: status ? { status } : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
          createdBy: { select: { id: true, email: true } },
          _count: { select: { applications: true } },
          applications: {
            where: { offer: { status: 'ACCEPTED' } },
            select: { id: true }
          }
        },
      }).then((jobs: any[]) => jobs.map(job => ({
        ...job,
        hiredCount: job.applications?.length || 0,
        applications: undefined // Remove the array after counting to keep response small
      })));
    } catch (error) {
      console.error('Error fetching jobs:', error);
      throw new InternalServerErrorException('Không thể tải danh sách tin tuyển dụng');
    }
  }

  async findPublic() {
    try {
      return await (this.prisma as any).jobPosting.findMany({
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
        },
      });
    } catch (error) {
      console.error('Error fetching public jobs:', error);
      throw new InternalServerErrorException('Không thể tải danh sách vị trí tuyển dụng');
    }
  }

  async findPublicOne(id: string) {
    try {
      const job = await (this.prisma as any).jobPosting.findFirst({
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
        },
      });
      if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại hoặc đã đóng');
      return job;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Không thể tải chi tiết tin tuyển dụng');
    }
  }

  async findOne(id: string) {
    const job = await (this.prisma as any).jobPosting.findUnique({
      where: { id },
      include: { _count: { select: { applications: true } } },
    });
    if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại');
    return job;
  }

  async create(data: {
    title: string;
    description: string;
    department: string;
    salaryMin?: number;
    salaryMax?: number;
    headcount?: number;
    deadline?: string;
    status?: string;
    createdById: string;
  }) {
    try {
      const { isFeatured, ...cleanData } = data as any; // Strip isFeatured if passed
      return await (this.prisma as any).jobPosting.create({
        data: {
          ...cleanData,
          salaryMin: data.salaryMin ? Number(data.salaryMin) : null,
          salaryMax: data.salaryMax ? Number(data.salaryMax) : null,
          headcount: data.headcount ? Number(data.headcount) : 1,
          deadline: data.deadline ? new Date(data.deadline) : null,
          status: data.status ?? 'OPEN',
        },
      });
    } catch (error) {
      console.error('Error creating job:', error);
      throw new InternalServerErrorException(`Không thể tạo tin tuyển dụng: ${(error as any)?.message}`);
    }
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    try {
      const { isFeatured, ...cleanData } = data; // Strip isFeatured
      return await (this.prisma as any).jobPosting.update({
        where: { id },
        data: {
          ...cleanData,
          salaryMin: cleanData.salaryMin ? Number(cleanData.salaryMin) : undefined,
          salaryMax: cleanData.salaryMax ? Number(cleanData.salaryMax) : undefined,
          headcount: cleanData.headcount ? Number(cleanData.headcount) : undefined,
          deadline: cleanData.deadline ? new Date(cleanData.deadline) : undefined,
        },
      });
    } catch (error) {
      console.error('Error updating job:', error);
      throw new InternalServerErrorException(`Không thể cập nhật tin tuyển dụng: ${(error as any)?.message}`);
    }
  }

  async clone(id: string, createdById: string) {
    const original = await this.findOne(id);
    return (this.prisma as any).jobPosting.create({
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
    return (this.prisma as any).jobPosting.delete({ where: { id } });
  }
}
