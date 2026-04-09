import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JobStatus } from '@repo/db';

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) { }

  private getPublicJobCondition() {
    return {
      status: 'OPEN' as const,
      OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
    };
  }

  findAll(status?: JobStatus) {
    return (this.prisma as any).jobPosting.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: { createdBy: { select: { id: true, email: true } }, _count: { select: { applications: true } } },
    });
  }

  findPublic() {
    return (this.prisma as any).jobPosting.findMany({
      where: this.getPublicJobCondition(),
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, title: true, salaryMin: true, salaryMax: true, department: true, deadline: true, isFeatured: true },
    });
  }

  async findPublicOne(id: string) {
    const job = await (this.prisma as any).jobPosting.findFirst({
      where: {
        id,
        ...this.getPublicJobCondition(),
      },
      select: {
        id: true,
        title: true,
        description: true,
        department: true,
        salaryMin: true,
        salaryMax: true,
        deadline: true,
        createdAt: true,
        isFeatured: true,
      },
    });

    if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại');
    return job;
  }

  async findOne(id: string) {
    const job = await (this.prisma as any).jobPosting.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('Tin tuyển dụng không tồn tại');
    return job;
  }

  create(data: { title: string; description: string; department: string; salaryMin?: number; salaryMax?: number; deadline?: string; createdById: string; isFeatured?: boolean }) {
    return (this.prisma as any).jobPosting.create({ 
      data: { 
        ...data, 
        salaryMin: data.salaryMin, 
        salaryMax: data.salaryMax, 
        deadline: data.deadline ? new Date(data.deadline) : null,
        isFeatured: data.isFeatured ?? false
      } 
    });
  }

  async update(id: string, data: Partial<{ title: string; description: string; status: JobStatus; deadline: string; isFeatured: boolean }>) {
    await this.findOne(id);
    return (this.prisma as any).jobPosting.update({ 
      where: { id }, 
      data: { 
        ...data, 
        deadline: data.deadline ? new Date(data.deadline) : undefined 
      } 
    });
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
        status: 'DRAFT',
        isFeatured: false,
        createdById,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return (this.prisma as any).jobPosting.delete({ where: { id } });
  }
}
