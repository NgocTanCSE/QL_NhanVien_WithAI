import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(status?: string) {
    return (this.prisma as any).post.findMany({
      where: status ? { status } : undefined,
      include: {
        author: { select: { id: true, email: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: string) {
    return (this.prisma as any).post.findUnique({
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
    return (this.prisma as any).post.create({
      data: {
        title: data.title,
        content: data.content,
        excerpt: data.excerpt,
        category: data.category ?? 'announcement',
        status: data.status ?? 'DRAFT',
        authorId: data.authorId,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
      },
    });
  }

  async update(id: string, data: any) {
    const post = await (this.prisma as any).post.findUnique({ where: { id } });
    if (!post) throw new NotFoundException('Bài đăng không tồn tại');
    return (this.prisma as any).post.update({
      where: { id },
      data: {
        ...data,
        publishedAt: data.status === 'PUBLISHED' && !post.publishedAt ? new Date() : undefined,
      },
    });
  }

  async remove(id: string) {
    const post = await (this.prisma as any).post.findUnique({ where: { id } });
    if (!post) throw new NotFoundException('Bài đăng không tồn tại');
    return (this.prisma as any).post.delete({ where: { id } });
  }
}
