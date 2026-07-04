import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PayslipsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMyPayslips(userId: string) {
    return this.prisma.payslip.findMany({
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

    return this.prisma.payslip.findMany({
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
    return this.prisma.payslip.create({ 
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
    return this.prisma.payslip.update({
      where: { id },
      data: { isViewed: true }
    });
  }

  /**
   * Generate a PDF representation of a payslip.
   * Returns a Buffer that can be streamed to the client.
   */
  async exportPayslip(id: string) {
    const payslip = await this.prisma.payslip.findUnique({
      where: { id },
      include: { user: { select: { fullName: true, email: true } } },
    });
    if (!payslip) throw new NotFoundException('Payslip not found');

    // Lazy import PDFKit to avoid unnecessary dependency if not used
    const PDFDocument = (await import('pdfkit')).default;
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => {});

    doc.fontSize(20).text('Payslip', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Employee: ${payslip.user.fullName}`);
    doc.text(`Email: ${payslip.user.email}`);
    doc.text(`Month / Year: ${payslip.month}/${payslip.year}`);
    doc.moveDown();
    doc.text(`Base Salary: ${payslip.baseSalary}`);
    doc.text(`Bonus: ${payslip.bonus}`);
    doc.text(`Deductions: ${payslip.deductions}`);
    doc.text(`Net Salary: ${payslip.netSalary}`);
    doc.end();

    // Wait for PDF generation to finish
    await new Promise<void>((resolve) => doc.on('end', resolve));
    return Buffer.concat(chunks);
  }

  /**
   * Payroll Engine: Tự động chốt lương tháng cho toàn bộ nhân viên
   */
  async generateMonthlyPayslips(month: number, year: number, adminId: string) {
    // 1. Lấy tất cả hồ sơ nhân viên có lương cơ bản
    const employees = await this.prisma.employeeProfile.findMany({
      include: { user: true }
    });

    const results = [];

    for (const emp of employees) {
      // 2. Tìm các đơn nghỉ không lương đã duyệt trong tháng này
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      const unpaidLeaves = await this.prisma.leaveRequest.findMany({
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
      const existing = await this.prisma.payslip.findFirst({
        where: { userId: emp.userId, month, year }
      });

      if (!existing) {
        const slip = await this.prisma.payslip.create({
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
