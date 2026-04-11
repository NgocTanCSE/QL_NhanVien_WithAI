import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TestsService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: { applicationId: string; testUrl: string }) {
    return this.prisma.assessmentTest.create({ data });
  }

  findByApplication(applicationId: string) {
    return this.prisma.assessmentTest.findMany({ where: { applicationId } });
  }

  submitResult(id: string, score: number) {
    return this.prisma.assessmentTest.update({
      where: { id },
      data: { score, status: 'COMPLETED', completedAt: new Date() },
    });
  }
}
