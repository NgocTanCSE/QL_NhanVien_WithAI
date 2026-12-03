import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class LeavesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Lấy danh sách phép theo user (dành cho Employee) */
  async findAllByUser(userId: string) {
    return this.prisma.leaveRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Lấy tất cả đơn xin nghỉ để HR/Admin xét duyệt */
  async findAllForAdmin(status?: string, pagination?: PaginationDto) {
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    return this.prisma.leaveRequest.findMany({
      where: status ? { status: status as any } : undefined,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: { fullName: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Lấy số ngày phép còn lại (Giải lập đơn giản: 12 ngày/năm - số ngày đã nghỉ) */
  async getLeaveBalance(userId: string) {
    const approvedLeaves = await this.prisma.leaveRequest.findMany({
      where: {
        userId,
        status: 'APPROVED' as any,
        type: 'ANNUAL' as any,
      },
    });

    let usedDays = 0;
    for (const leave of approvedLeaves) {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end days
      usedDays += diffDays;
    }

    // currentYear không dùng (allowance cố định 12 ngày) — bỏ biến
    const annualAllowance = 12; // Cố định 12 ngày phép 1 năm

    return {
      total: annualAllowance,
      used: usedDays,
      remaining: Math.max(annualAllowance - usedDays, 0),
    };
  }

  /** Employee: Nộp đơn xin phép mới */
  async createLeaveRequest(
    userId: string,
    data: { startDate: string; endDate: string; reason: string; type: string },
  ) {
    if (new Date(data.startDate) > new Date(data.endDate)) {
      throw new BadRequestException(
        'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu',
      );
    }

    return this.prisma.leaveRequest.create({
      data: {
        userId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        reason: data.reason,
        type: (data.type || 'ANNUAL') as any,
        status: 'PENDING' as any,
      },
    });
  }

  /** HR/Admin: Thay đổi trạng thái duyệt phép */
  async updateLeaveStatus(id: string, status: string, approvedById?: string) {
    const leave = await this.prisma.leaveRequest.findUnique({ where: { id } });
    if (!leave) throw new NotFoundException('Yêu cầu không tồn tại');

    return this.prisma.leaveRequest.update({
      where: { id },
      data: {
        status: status as any,
        ...(approvedById && { approvedById }),
      },
    });
  }
}
