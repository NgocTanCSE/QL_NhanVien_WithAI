import { Test, TestingModule } from '@nestjs/testing';
import { ApplicationsService } from './applications.service';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { StorageService } from '../storage/storage.service';
import { MailerService } from '../mailer/mailer.service';
import { AuditService } from '../audit/audit.service';
import { JobsService } from '../jobs/jobs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotFoundException } from '@nestjs/common';

describe('ApplicationsService', () => {
  let service: ApplicationsService;
  let prisma: any;
  let ai: any;
  let storage: any;
  let mailer: any;
  let audit: any;
  let jobs: any;
  let notifications: any;

  beforeEach(async () => {
    prisma = {
      application: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
      candidate: { findUnique: jest.fn(), create: jest.fn() },
      jobPosting: { findUnique: jest.fn() },
    };
    ai = {
      parseCv: jest.fn(),
      scoreMatch: jest.fn(),
      summarizeCvForHR: jest.fn(),
    };
    storage = { uploadCv: jest.fn() };
    mailer = { sendMail: jest.fn() };
    audit = { log: jest.fn() };
    jobs = { findOne: jest.fn() };
    notifications = { create: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AiService, useValue: ai },
        { provide: StorageService, useValue: storage },
        { provide: MailerService, useValue: mailer },
        { provide: AuditService, useValue: audit },
        { provide: JobsService, useValue: jobs },
        { provide: NotificationsService, useValue: notifications },
      ],
    }).compile();

    service = module.get<ApplicationsService>(ApplicationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return applications with optional filters', async () => {
      prisma.application.findMany.mockResolvedValue([
        { id: '1', candidateId: 'c1', jobId: 'j1', status: 'NEW' },
      ]);

      const result = await service.findAll('j1', 'NEW', {
        id: 'user1',
        role: 'HR',
      });
      expect(result).toHaveLength(1);
      expect(prisma.application.findMany).toHaveBeenCalled();
    });

    it('should filter by interviewer assignments when role is INTERVIEWER', async () => {
      prisma.application.findMany.mockResolvedValue([]);

      await service.findAll(undefined, undefined, {
        id: 'int1',
        role: 'INTERVIEWER',
      });
      expect(prisma.application.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            interviews: { some: { assignments: { some: { userId: 'int1' } } } },
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when application not found', async () => {
      prisma.application.findUnique.mockResolvedValue(null);
      await expect(service.findOne('nonexistent', 'HR')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return application when found', async () => {
      prisma.application.findUnique.mockResolvedValue({
        id: '1',
        candidateId: 'c1',
        jobId: 'j1',
        status: 'NEW',
        candidate: { fullName: 'Test' },
        job: { title: 'Engineer' },
      });

      const result = await service.findOne('1', 'HR');
      expect(result.id).toBe('1');
    });
  });

  describe('updateStatus', () => {
    it('should update application status and create audit log', async () => {
      prisma.application.update.mockResolvedValue({
        id: '1',
        status: 'INTERVIEW',
        candidate: { email: 'test@test.com', fullName: 'Test' },
        job: { title: 'Engineer' },
      });

      const result = await service.updateStatus('1', 'INTERVIEW');
      expect(result.status).toBe('INTERVIEW');
      expect(audit.log).toHaveBeenCalled();
    });
  });
});
