import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PayslipsService {
  private readonly logger = new Logger(PayslipsService.name);
  constructor(private readonly prisma: PrismaService) {}

  async findMyPayslips(userId: string) {
    return this.prisma.payslip.findMany({
      where: { userId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        user: { select: { fullName: true, email: true } },
      },
    });
  }

  async findAll(month?: string, year?: string) {
    const filters: any = {};
    if (month) filters.month = parseInt(month);
    if (year) filters.year = parseInt(year);

    return this.prisma.payslip.findMany({
      where: filters,
      include: {
        user: { select: { fullName: true, email: true } },
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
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
        year: parseInt(data.year),
      },
    });
  }

  async markAsViewed(id: string) {
    return this.prisma.payslip.update({
      where: { id },
      data: { isViewed: true },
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
    doc.text(`Base Salary: ${payslip.baseSalary.toString()}`);
    doc.text(`Bonus: ${payslip.bonus.toString()}`);
    doc.text(`Deductions: ${payslip.deductions.toString()}`);
    doc.text(`Net Salary: ${payslip.netSalary.toString()}`);
    doc.end();

    // Wait for PDF generation to finish
    await new Promise<void>((resolve) => doc.on('end', resolve));
    return Buffer.concat(chunks);
  }

  /**
   * Payroll Engine: Tự động chốt lương tháng cho toàn bộ nhân viên
   *
   * Quy tắc:
   * - Bỏ qua nhân viên chưa có baseSalary (KHÔNG mặc định 10.000.000).
   * - Chia theo SỐ NGÀY THỰC của tháng: new Date(year, month, 0).getDate().
   * - Trừ ngày nghỉ không lương (unpaid leave) vào deductions.
   * - Trừ BHXH 8% + BHYT 1.5% + BHTN 1% (phần nhân viên, trên gross).
   * - PIT lũy tiến theo biểu 2024 (5 bậc 5/10/15/20/25%, ngưỡng 11/18/32/54 triệu,
   *   giảm trừ gia cảnh 11.000.000/tháng).
   * - netSalary = gross − (BHXH+BHYT+BHTN+PIT+trừ nghỉ không lương).
   * - CHƯA tính OT/ca đêm/phép năm (không có dữ liệu giờ công).
   */
  async generateMonthlyPayslips(month: number, year: number, adminId: string) {
    // 1. Lấy tất cả hồ sơ nhân viên
    const employees = await this.prisma.employeeProfile.findMany({
      include: { user: true },
    });

    const results = [];
    const skipped: string[] = [];

    for (const emp of employees) {
      // 2. Số ngày thực của tháng (vd: 28/29/30/31) thay vì chia cứng /26
      const daysInMonth = new Date(year, month, 0).getDate();
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);

      // 3. Các đơn nghỉ không lương đã duyệt trong tháng này
      const unpaidLeaves = await this.prisma.leaveRequest.findMany({
        where: {
          userId: emp.userId,
          status: 'APPROVED',
          type: 'UNPAID',
          OR: [
            { startDate: { gte: startDate, lte: endDate } },
            { endDate: { gte: startDate, lte: endDate } },
          ],
        },
      });

      let unpaidDays = 0;
      for (const leave of unpaidLeaves) {
        const start = new Date(
          Math.max(new Date(leave.startDate).getTime(), startDate.getTime()),
        );
        const end = new Date(
          Math.min(new Date(leave.endDate).getTime(), endDate.getTime()),
        );
        const diff =
          Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) +
          1;
        unpaidDays += diff;
      }
      // Không cho phép trừ quá số ngày trong tháng
      unpaidDays = Math.min(unpaidDays, daysInMonth);

      // 4. Lương: KHÔNG mặc định 10tr — thiếu lương thì bỏ qua, không tạo phiếu sai
      const gross = Number(emp.baseSalary || 0);
      if (!gross || gross <= 0) {
        this.logger.warn(
          `Bỏ qua ${emp.employeeCode} (${emp.user?.email}): chưa cấu hình baseSalary — không tạo phiếu lương.`,
        );
        skipped.push(emp.employeeCode);
        continue;
      }

      // 5. Trừ nghỉ không lương (theo ngày thực của tháng)
      const dayRate = gross / daysInMonth;
      const unpaidDeduction = unpaidDays * dayRate;

      // 6. Bảo hiểm bắt buộc (phần nhân viên) trên gross
      const bhxh = gross * 0.08; // 8%
      const bhyt = gross * 0.015; // 1.5%
      const bhtn = gross * 0.01; // 1%
      const insuranceTotal = bhxh + bhyt + bhtn;

      // 7. PIT lũy tiến 2024 (5 bậc) — giảm trừ 11tr/tháng
      const taxableIncome = Math.max(0, gross - insuranceTotal - 11_000_000);
      const pit = this.calculateProgressiveTax(taxableIncome);

      const totalDeductions = insuranceTotal + pit + unpaidDeduction;
      const netSalary = gross - totalDeductions;

      // 8. Tạo Payslip (tránh duplicate bằng check month/year/userId)
      const existing = await this.prisma.payslip.findFirst({
        where: { userId: emp.userId, month, year },
      });

      if (!existing) {
        const slip = await this.prisma.payslip.create({
          data: {
            userId: emp.userId,
            month,
            year,
            baseSalary: gross,
            bonus: 0,
            deductions: totalDeductions,
            netSalary,
            status: 'DRAFT',
            processedBy: adminId,
          },
        });
        results.push(slip);
      }
    }

    return {
      message:
        `Đã khởi tạo ${results.length} phiếu lương cho tháng ${month}/${year}` +
        (skipped.length ? ` (bỏ qua ${skipped.length} NV chưa có lương)` : ''),
      count: results.length,
      skipped,
    };
  }

  /**
   * Thuế TNCN lũy tiến 2024 — 5 bậc theo yêu cầu nghiệp vụ:
   *   ≤ 11 triệu: 5% | 11–18: 10% | 18–32: 15% | 32–54: 20% | > 54: 25%
   * (thu nhập tính thuế = gross − bảo hiểm − giảm trừ 11.000.000)
   * GHI CHÚ: biểu chính thức cũ (trước 2026) là 7 bậc 5/10/15/20/25/30/35%
   * với ngưỡng 5/10/18/32/52/80 triệu — nếu cần chuẩn pháp lý chỉ cần đổi
   * mảng brackets dưới đây.
   */
  private calculateProgressiveTax(taxableIncome: number): number {
    if (taxableIncome <= 0) return 0;
    const brackets: Array<{ limit: number; rate: number }> = [
      { limit: 11_000_000, rate: 0.05 },
      { limit: 18_000_000, rate: 0.1 },
      { limit: 32_000_000, rate: 0.15 },
      { limit: 54_000_000, rate: 0.2 },
    ];
    const topRate = 0.25;

    let tax = 0;
    let lower = 0;
    for (const bracket of brackets) {
      if (taxableIncome <= lower) break;
      const upper = Math.min(taxableIncome, bracket.limit);
      tax += (upper - lower) * bracket.rate;
      lower = bracket.limit;
    }
    if (taxableIncome > lower) {
      tax += (taxableIncome - lower) * topRate;
    }
    return tax;
  }
}
