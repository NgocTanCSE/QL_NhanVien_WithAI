import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LeavesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Lấy danh sách phép theo user (dành cho Employee) */
  async findAllByUser(userId: string) {
    return (this.prisma as any).leaveRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
  }

  /** Lấy tất cả đơn xin nghỉ để HR/Admin xét duyệt */
  async findAllForAdmin(status?: string) {
    return (this.prisma as any).leaveRequest.findMany({
      where: status ? { status } : undefined,
      include: {
        user: {
          select: { fullName: true, email: true },
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  /** Lấy số ngày phép còn lại (Giải lập đơn giản: 12 ngày/năm - số ngày đã nghỉ) */
  async getLeaveBalance(userId: string) {
    const approvedLeaves = await (this.prisma as any).leaveRequest.findMany({
      where: { 
        userId, 
        status: 'APPROVED',
        type: 'ANNUAL'
      }
    });

    let usedDays = 0;
    for (const leave of approvedLeaves) {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end days
      usedDays += diffDays;
    }

    const currentYear = new Date().getFullYear();
    const annualAllowance = 12; // Cố định 12 ngày phép 1 năm
    
    return {
      total: annualAllowance,
      used: usedDays,
      remaining: Math.max(annualAllowance - usedDays, 0)
    };
  }

  /** Employee: Nộp đơn xin phép mới */
  async createLeaveRequest(userId: string, data: { startDate: string, endDate: string, reason: string, type: string }) {
    if (new Date(data.startDate) > new Date(data.endDate)) {
      throw new BadRequestException('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    }

    return (this.prisma as any).leaveRequest.create({
      data: {
        userId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        reason: data.reason,
        type: data.type || 'ANNUAL',
        status: 'PENDING'
      }
    });
  }

  /** HR/Admin: Thay đổi trạng thái duyệt phép */
  async updateLeaveStatus(id: string, status: string) {
    const leave = await (this.prisma as any).leaveRequest.findUnique({ where: { id } });
    if (!leave) throw new NotFoundException('Yêu cầu không tồn tại');

    return (this.prisma as any).leaveRequest.update({
      where: { id },
      data: { status }
    });
  }
}
