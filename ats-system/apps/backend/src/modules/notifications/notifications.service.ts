import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string) {
    return (this.prisma as any).notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50
    });
  }

  async getUnreadCount(userId: string) {
    return (this.prisma as any).notification.count({
      where: { userId, isRead: false }
    });
  }

  async markAsRead(id: string, userId: string) {
    return (this.prisma as any).notification.update({
      where: { id, userId },
      data: { isRead: true }
    });
  }

  async markAllAsRead(userId: string) {
    return (this.prisma as any).notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true }
    });
  }

  /**
   * Helper trợ giùm để tạo thông báo từ các service khác
   */
  async create(userId: string, data: { title: string; message: string; link?: string }) {
    return (this.prisma as any).notification.create({
      data: {
        userId,
        title: data.title,
        message: data.message,
        link: data.link
      }
    });
  }

  /**
   * Thông báo cho toàn bộ Admin và HR
   */
  async notifyAdmins(data: { title: string; message: string; link?: string }) {
    const admins = await (this.prisma as any).user.findMany({
      where: { role: { in: ['ADMIN', 'HR'] } },
      select: { id: true }
    });

    return Promise.all(
      admins.map((admin: any) => this.create(admin.id, data))
    );
  }

  async remove(id: string, userId: string) {
    return (this.prisma as any).notification.delete({
      where: { id, userId }
    });
  }
}
