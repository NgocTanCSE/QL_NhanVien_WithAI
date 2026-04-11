import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailerService } from '../mailer/mailer.service';

@Injectable()
export class InterviewsService {
  constructor(private readonly prisma: PrismaService, private readonly mailer: MailerService) {}

  findAll(applicationId?: string) {
    return this.prisma.interview.findMany({
      where: applicationId ? { applicationId } : undefined,
      include: {
        application: { include: { candidate: true, job: true } },
        assignments: { include: { user: { select: { email: true, role: true } } } },
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }

  async create(data: { applicationId: string; title?: string; scheduledAt: string; format?: 'ONLINE' | 'OFFLINE'; meetingLink?: string; interviewerIds?: string[] }) {
    const interview = await this.prisma.interview.create({
      data: {
        applicationId: data.applicationId,
        title: data.title ?? 'Phỏng vấn vòng 1',
        scheduledAt: new Date(data.scheduledAt),
        format: data.format ?? 'ONLINE',
        meetingLink: data.meetingLink,
        assignments: data.interviewerIds
          ? { create: data.interviewerIds.map((uid) => ({ userId: uid })) }
          : undefined,
      },
      include: { application: { include: { candidate: true, job: true } } },
    });

    // Gửi email mời phỏng vấn cho ứng viên - CHẠY NGẦM ĐỂ TRÁNH TIMEOUT 408
    this.mailer.sendInterviewInviteEmail(
      interview.application.candidate.email,
      interview.application.candidate.fullName,
      interview.application.job.title,
      interview.scheduledAt,
      interview.meetingLink,
    ).then(() => {
      console.log(`[Mailer] Gửi thư mời phỏng vấn thành công tới ${interview.application.candidate.email}`);
    }).catch((e) => {
      console.error(`[CRITICAL-MAILER] Lỗi gửi email phỏng vấn tới ${interview.application.candidate.email}:`, e);
    });

    return interview;
  }

  updateStatus(id: string, status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED') {
    return this.prisma.interview.update({ where: { id }, data: { status } });
  }
}
