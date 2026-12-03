import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailerService } from '../mailer/mailer.service';

@Injectable()
export class InterviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
  ) {}

  findAll(applicationId?: string) {
    return this.prisma.interview.findMany({
      where: applicationId ? { applicationId } : undefined,
      include: {
        application: { include: { candidate: true, job: true } },
        assignments: {
          include: { user: { select: { email: true, role: true } } },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }

  async findOne(id: string) {
    return this.prisma.interview.findUnique({
      where: { id },
      include: {
        application: { include: { candidate: true, job: true } },
        assignments: {
          include: { user: { select: { id: true, email: true, role: true } } },
        },
      },
    });
  }

  async create(data: {
    applicationId: string;
    title?: string;
    scheduledAt: string;
    format?: 'ONLINE' | 'OFFLINE';
    meetingLink?: string;
    interviewerIds?: string[];
  }) {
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

    this.mailer
      .sendInterviewInviteEmail(
        interview.application.candidate.email,
        interview.application.candidate.fullName,
        interview.application.job.title,
        interview.scheduledAt,
        interview.meetingLink,
      )
      .catch((e) => {
        console.error(
          `[CRITICAL-MAILER] Lỗi gửi email phỏng vấn tới ${interview.application.candidate.email}:`,
          e,
        );
      });

    return interview;
  }

  async update(
    id: string,
    data: {
      title?: string;
      scheduledAt?: string;
      format?: string;
      meetingLink?: string;
      notes?: string;
    },
  ) {
    const existing = await this.prisma.interview.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lịch phỏng vấn không tồn tại');

    return this.prisma.interview.update({
      where: { id },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.scheduledAt && { scheduledAt: new Date(data.scheduledAt) }),
        ...(data.format && { format: data.format as any }),
        ...(data.meetingLink !== undefined && {
          meetingLink: data.meetingLink,
        }),
        ...(data.notes !== undefined && { notes: data.notes }),
      },
      include: {
        application: { include: { candidate: true, job: true } },
        assignments: {
          include: { user: { select: { email: true, role: true } } },
        },
      },
    });
  }

  updateStatus(id: string, status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED') {
    return this.prisma.interview.update({ where: { id }, data: { status } });
  }

  async remove(id: string) {
    const existing = await this.prisma.interview.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lịch phỏng vấn không tồn tại');

    await this.prisma.interviewerAssignment.deleteMany({
      where: { interviewId: id },
    });
    return this.prisma.interview.delete({ where: { id } });
  }
}
