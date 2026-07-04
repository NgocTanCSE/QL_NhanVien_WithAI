import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(page: number = 1, limit: number = 50) {
    return this.prisma.offer.findMany({
      include: {
        application: {
          include: { candidate: { select: { id: true, fullName: true, email: true } }, job: { select: { id: true, title: true } } },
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

  create(data: { applicationId: string; salaryOffered: number; benefits?: string }) {
    return this.prisma.offer.create({ data });
  }

  async findOne(applicationId: string) {
    return this.prisma.offer.findUnique({ 
      where: { applicationId },
      include: { application: { include: { candidate: true } } }
    });
  }

  updateStatus(applicationId: string, status: 'PENDING' | 'ACCEPTED' | 'REJECTED') {
    return this.prisma.offer.update({ where: { applicationId }, data: { status } });
  }

  async remove(applicationId: string) {
    const existing = await this.prisma.offer.findUnique({ where: { applicationId } });
    if (!existing) throw new NotFoundException('Thư mời không tồn tại');
    return this.prisma.offer.delete({ where: { applicationId } });
  }
}
