import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EvaluationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    applicationId: string;
    interviewerId: string;
    skillsScore: number;
    attitudeScore: number;
    englishScore: number;
    note?: string;
    isPassed: boolean;
  }) {
    const avg = (data.skillsScore + data.attitudeScore + data.englishScore) / 3;
    return this.prisma.evaluation.create({
      data: { ...data, overallScore: parseFloat(avg.toFixed(2)) },
    });
  }

  findByApplication(applicationId: string) {
    return this.prisma.evaluation.findMany({
      where: { applicationId },
      include: { interviewer: { select: { id: true, email: true } } },
    });
  }

  async getAverageScore(applicationId: string) {
    const evals = await this.prisma.evaluation.findMany({
      where: { applicationId },
    });
    if (!evals.length) return { count: 0, average: 0 };
    const avg =
      evals.reduce((sum, e) => sum + e.overallScore, 0) / evals.length;
    return { count: evals.length, average: parseFloat(avg.toFixed(2)) };
  }

  async update(
    id: string,
    data: {
      skillsScore?: number;
      attitudeScore?: number;
      englishScore?: number;
      note?: string;
      isPassed?: boolean;
    },
  ) {
    const existing = await this.prisma.evaluation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Đánh giá không tồn tại');

    const updatedData: any = { ...data };
    if (
      data.skillsScore !== undefined ||
      data.attitudeScore !== undefined ||
      data.englishScore !== undefined
    ) {
      const skills = data.skillsScore ?? existing.skillsScore;
      const attitude = data.attitudeScore ?? existing.attitudeScore;
      const english = data.englishScore ?? existing.englishScore;
      updatedData.overallScore = parseFloat(
        ((skills + attitude + english) / 3).toFixed(2),
      );
    }

    return this.prisma.evaluation.update({ where: { id }, data: updatedData });
  }

  async remove(id: string) {
    const existing = await this.prisma.evaluation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Đánh giá không tồn tại');
    return this.prisma.evaluation.delete({ where: { id } });
  }
}
