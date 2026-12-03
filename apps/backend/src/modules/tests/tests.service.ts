import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { applicationId: string; testUrl?: string }) {
    // testUrl optional (FE HR sinh URL kèm category) — Prisma field non-null nên fallback ''
    // (submitQuiz sẽ 400 "Bài test chưa cấu hình category" nếu URL trống/thiếu category).
    return this.prisma.assessmentTest.create({
      data: {
        applicationId: data.applicationId,
        testUrl: data.testUrl ?? '',
      },
    });
  }

  findByApplication(applicationId: string) {
    return this.prisma.assessmentTest.findMany({ where: { applicationId } });
  }

  findOne(id: string) {
    return this.prisma.assessmentTest.findUnique({ where: { id } });
  }

  submitResult(id: string, score: number) {
    return this.prisma.assessmentTest.update({
      where: { id },
      data: { score, status: 'COMPLETED', completedAt: new Date() },
    });
  }

  async getQuizCategories() {
    const categories = await this.prisma.quizQuestion.groupBy({
      by: ['category'],
      _count: { id: true },
    });
    return categories.map((c) => ({
      id: c.category,
      title: this.getCategoryTitle(c.category),
      description: this.getCategoryDescription(c.category),
      questionCount: c._count.id,
    }));
  }

  async getQuizQuestions(category: string) {
    const questions = await this.prisma.quizQuestion.findMany({
      where: { category },
      orderBy: { createdAt: 'asc' },
    });

    if (questions.length === 0) {
      throw new NotFoundException(`Danh muc quiz '${category}' khong ton tai`);
    }

    return {
      id: category,
      title: this.getCategoryTitle(category),
      description: this.getCategoryDescription(category),
      duration: 30, // phút — FE đọc res.data.duration × 60
      questionCount: questions.length,
      questions: questions.map((q) => ({
        id: q.id,
        text: q.question,
        options: q.options as string[],
        // KHÔNG trả correctAnswer — server tự chấm trong submitQuiz()
      })),
    };
  }

  /**
   * Server chấm điểm quiz: so đáp án với DB rồi ghi score vào AssessmentTest.
   * `testId` là uuid khó đoán (capability token) — ứng viên portal không đăng nhập.
   */
  async submitQuiz(
    testId: string,
    answers: Array<{ questionId: string; answer: number }>,
  ) {
    const test = await this.prisma.assessmentTest.findUnique({
      where: { id: testId },
    });
    if (!test) {
      throw new NotFoundException('Bai test khong ton tai');
    }

    // Lấy category từ URL testUrl (VD: /portal/test?test=<id>&category=frontend)
    let category: string | null = null;
    try {
      category = new URL(test.testUrl, 'http://localhost').searchParams.get(
        'category',
      );
    } catch {
      category = null;
    }
    if (!category) {
      throw new BadRequestException('Bài test chưa cấu hình category');
    }

    const questions = await this.prisma.quizQuestion.findMany({
      where: { category },
    });
    if (questions.length === 0) {
      throw new NotFoundException(`Danh muc quiz '${category}' khong ton tai`);
    }

    const correct = answers.filter((a) => {
      const question = questions.find((q) => q.id === a.questionId);
      return question && question.correctAnswer === a.answer;
    }).length;

    const total = questions.length;
    const score = Math.round((correct / total) * 100);

    await this.submitResult(testId, score);

    return { score, correct, total };
  }

  private getCategoryTitle(category: string): string {
    const titles: Record<string, string> = {
      frontend: 'Ky nang Frontend (React/TypeScript)',
      backend: 'Ky nang Backend (Node.js/NestJS)',
      general: 'Kien thuc Tong quat',
    };
    return titles[category] || category;
  }

  private getCategoryDescription(category: string): string {
    const descriptions: Record<string, string> = {
      frontend:
        'Kiem tra kien thuc React, TypeScript va Frontend fundamentals.',
      backend: 'Kiem tra kien thuc Node.js, NestJS va Database.',
      general: 'Kiem tra kien thuc lap trinh tong quat va tu duy logic.',
    };
    return descriptions[category] || '';
  }
}
