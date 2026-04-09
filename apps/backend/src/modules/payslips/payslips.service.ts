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
}
