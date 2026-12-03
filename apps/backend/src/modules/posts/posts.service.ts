import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(status?: string, page: number = 1, limit: number = 20) {
    return this.prisma.post.findMany({
      where: status ? { status: status as any } : undefined,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        author: { select: { id: true, email: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: string) {
    return this.prisma.post.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, email: true, fullName: true } },
      },
    });
  }

  create(data: {
    title: string;
    content: string;
    excerpt?: string;
    category?: string;
    status?: string;
    authorId: string;
  }) {
    return this.prisma.post.create({
      data: {
        title: data.title,
        content: data.content,
        excerpt: data.excerpt,
        category: data.category ?? 'announcement',
        status: (data.status ?? 'DRAFT') as any,
        authorId: data.authorId,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
      },
    });
  }

  async update(id: string, data: any) {
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post) throw new NotFoundException('Bài đăng không tồn tại');
    return this.prisma.post.update({
      where: { id },
      data: {
        ...data,
        publishedAt:
          data.status === 'PUBLISHED' && !post.publishedAt
            ? new Date()
            : undefined,
      },
    });
  }

  async remove(id: string) {
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post) throw new NotFoundException('Bài đăng không tồn tại');
    return this.prisma.post.delete({ where: { id } });
  }
}
