import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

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
}
