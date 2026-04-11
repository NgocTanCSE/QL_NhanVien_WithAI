import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EvaluationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { applicationId: string; interviewerId: string; skillsScore: number; attitudeScore: number; englishScore: number; note?: string; isPassed: boolean }) {
    const avg = (data.skillsScore + data.attitudeScore + data.englishScore) / 3;
    return this.prisma.evaluation.create({ data: { ...data, overallScore: parseFloat(avg.toFixed(2)) } });
  }

  findByApplication(applicationId: string) {
    return this.prisma.evaluation.findMany({
      where: { applicationId },
      include: { interviewer: { select: { id: true, email: true } } },
    });
  }

  async getAverageScore(applicationId: string) {
    const evals = await this.prisma.evaluation.findMany({ where: { applicationId } });
    if (!evals.length) return { count: 0, average: 0 };
    const avg = evals.reduce((sum, e) => sum + e.overallScore, 0) / evals.length;
    return { count: evals.length, average: parseFloat(avg.toFixed(2)) };
  }
}
