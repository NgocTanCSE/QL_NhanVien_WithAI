import { Injectable, NotFoundException } from '@nestjs/common';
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
    return categories.map(c => ({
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
      questionCount: questions.length,
      questions: questions.map(q => ({
        id: q.id,
        text: q.question,
        options: q.options as string[],
        correctAnswer: q.correctAnswer,
      })),
    };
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
      frontend: 'Kiem tra kien thuc React, TypeScript va Frontend fundamentals.',
      backend: 'Kiem tra kien thuc Node.js, NestJS va Database.',
      general: 'Kiem tra kien thuc lap trinh tong quat va tu duy logic.',
    };
    return descriptions[category] || '';
  }
}
