import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PayslipsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMyPayslips(userId: string) {
    return (this.prisma as any).payslip.findMany({
      where: { userId },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' }
      ],
      include: {
        user: { select: { fullName: true, email: true } }
      }
    });
  }

  async findAll(month?: string, year?: string) {
    const filters: any = {};
    if (month) filters.month = parseInt(month);
    if (year) filters.year = parseInt(year);

    return (this.prisma as any).payslip.findMany({
      where: filters,
      include: {
        user: { select: { fullName: true, email: true } }
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
        { createdAt: 'desc' }
      ]
    });
  }

  async createPayslip(data: any) {
    return (this.prisma as any).payslip.create({ 
      data: {
        ...data,
        baseSalary: data.baseSalary ? parseFloat(data.baseSalary) : 0,
        bonus: data.bonus ? parseFloat(data.bonus) : 0,
        deductions: data.deductions ? parseFloat(data.deductions) : 0,
        netSalary: data.netSalary ? parseFloat(data.netSalary) : 0,
        month: parseInt(data.month),
        year: parseInt(data.year)
      } 
    });
  }

  async markAsViewed(id: string) {
    return (this.prisma as any).payslip.update({
      where: { id },
      data: { isViewed: true }
    });
  }

  /**
   * Payroll Engine: Tự động chốt lương tháng cho toàn bộ nhân viên
   */
  async generateMonthlyPayslips(month: number, year: number, adminId: string) {
    // 1. Lấy tất cả hồ sơ nhân viên có lương cơ bản
    const employees = await (this.prisma as any).employeeProfile.findMany({
      include: { user: true }
    });

    const results = [];

    for (const emp of employees) {
      // 2. Tìm các đơn nghỉ không lương đã duyệt trong tháng này
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      const unpaidLeaves = await (this.prisma as any).leaveRequest.findMany({
        where: {
          userId: emp.userId,
          status: 'APPROVED',
          type: 'UNPAID',
          OR: [
            { startDate: { gte: startDate, lte: endDate } },
            { endDate: { gte: startDate, lte: endDate } }
          ]
        }
      });

      let unpaidDays = 0;
      for (const leave of unpaidLeaves) {
        const start = new Date(Math.max(new Date(leave.startDate).getTime(), startDate.getTime()));
        const end = new Date(Math.min(new Date(leave.endDate).getTime(), endDate.getTime()));
        const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        unpaidDays += diff;
      }

      // 3. Tính toán lương
      const baseSalary = Number(emp.baseSalary || 0); // Assuming we add this to EmployeeProfile or set a default
      // Assuming a default for now if not in profile
      const finalBaseSalary = baseSalary > 0 ? baseSalary : 10000000; // 10tr mặc định nếu chưa set
      
      const dayRate = finalBaseSalary / 26;
      const deductions = unpaidDays * dayRate;
      const netSalary = finalBaseSalary - deductions;

      // 4. Tạo Payslip (tránh duplicate bằng check month/year/userId)
      const existing = await (this.prisma as any).payslip.findFirst({
        where: { userId: emp.userId, month, year }
      });

      if (!existing) {
        const slip = await (this.prisma as any).payslip.create({
          data: {
            userId: emp.userId,
            month,
            year,
            baseSalary: finalBaseSalary,
            bonus: 0,
            deductions,
            netSalary,
            status: 'DRAFT',
            processedBy: adminId
          }
        });
        results.push(slip);
      }
    }

    return {
      message: `Đã khởi tạo ${results.length} phiếu lương cho tháng ${month}/${year}`,
      count: results.length
    };
  }
}
