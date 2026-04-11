import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Phễu tuyển dụng - count theo status từng job */
  async getRecruitmentFunnel(jobId?: string) {
    const jobs = await (this.prisma as any).jobPosting.findMany({
      where: jobId ? { id: jobId } : undefined,
      include: {
        applications: { select: { status: true } },
      },
    });

    return jobs.map((job) => ({
      jobId: job.id,
      jobTitle: job.title,
      newCount: job.applications.filter((a) => a.status === 'NEW').length,
      screeningCount: job.applications.filter((a) => a.status === 'SCREENING' || a.status === 'REVIEWING').length,
      interviewCount: job.applications.filter((a) => a.status === 'INTERVIEW').length,
      offerCount: job.applications.filter((a) => a.status === 'OFFER').length,
      hiredCount: job.applications.filter((a) => a.status === 'HIRED').length,
      rejectedCount: job.applications.filter((a) => a.status === 'REJECTED').length,
      total: job.applications.length,
    }));
  }

  /** Thống kê nguồn ứng viên */
  async getSourceStats() {
    const candidates = await (this.prisma as any).candidate.groupBy({
      by: ['source'],
      _count: { source: true },
    });
    return candidates.map((c: any) => ({ source: c.source, count: c._count.source }));
  }

  /** Dashboard tổng quan */
  async getDashboard() {
    const [
      totalJobs, 
      totalCandidates, 
      totalApplications, 
      pendingInterviews,
      totalUsers,
      sourceStats,
      statusStats
    ] = await Promise.all([
      (this.prisma as any).jobPosting.count({ where: { status: 'OPEN' } }),
      (this.prisma as any).candidate.count(),
      (this.prisma as any).application.count(),
      (this.prisma as any).interview.count({ where: { status: 'SCHEDULED', scheduledAt: { gte: new Date() } } }),
      (this.prisma as any).user.count(),
      (this.prisma as any).candidate.groupBy({
        by: ['source'],
        _count: { source: true },
      }),
      (this.prisma as any).application.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    // Calculate real trend data for last 6 months
    const trendData = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const monthName = d.toLocaleString('en-US', { month: 'short' });

      const [monthApps, monthInterviews] = await Promise.all([
        (this.prisma as any).application.count({
          where: { appliedAt: { gte: d, lt: nextMonth } }
        }),
        (this.prisma as any).interview.count({
          where: { scheduledAt: { gte: d, lt: nextMonth } }
        })
      ]);

      trendData.push({
        name: monthName,
        applications: monthApps,
        interviews: monthInterviews
      });
    }

    return { 
      totalJobs, 
      totalCandidates, 
      totalApplications, 
      pendingInterviews, 
      totalUsers,
      sourceDist: sourceStats.map((s: any) => ({ name: s.source, value: s._count.source })),
      statusDist: statusStats.map((s: any) => ({ name: s.status, value: s._count.status })),
      trendData
    };
  }

  /** Lấy thông số hệ thống dành cho Admin */
  async getSystemStats() {
    const [
      roleDistribution,
      totalJobs,
      totalApplications,
      totalCandidates,
      totalInterviews,
      latestUsers
    ] = await Promise.all([
      (this.prisma as any).user.groupBy({
        by: ['role'],
        _count: { role: true },
      }),
      (this.prisma as any).jobPosting.count(),
      (this.prisma as any).application.count(),
      (this.prisma as any).candidate.count(),
      (this.prisma as any).interview.count(),
      (this.prisma as any).user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, email: true, role: true, createdAt: true }
      })
    ]);

    return {
      roleDistribution: roleDistribution.map((r: any) => ({ role: r.role, count: r._count.role })),
      counts: {
        jobs: totalJobs,
        applications: totalApplications,
        candidates: totalCandidates,
        interviews: totalInterviews
      },
      latestUsers,
      systemHealth: {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage().heapUsed,
        dbStatus: 'CONNECTED'
      }
    };
  }
}
