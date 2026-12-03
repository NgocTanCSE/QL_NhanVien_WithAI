import { Test, TestingModule } from '@nestjs/testing';
import { InterviewsService } from './interviews.service';
import { PrismaService } from '../prisma/prisma.service';
import { MailerService } from '../mailer/mailer.service';
import { NotFoundException } from '@nestjs/common';

describe('InterviewsService', () => {
  let service: InterviewsService;
  let prisma: {
    interview: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    interviewerAssignment: {
      deleteMany: jest.Mock;
    };
  };
  let mailer: { sendInterviewInviteEmail: jest.Mock };

  beforeEach(async () => {
    prisma = {
      interview: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      interviewerAssignment: {
        deleteMany: jest.fn(),
      },
    };
    mailer = {
      // service gọi .send(...).catch(...) — mock phải trả object có catch
      sendInterviewInviteEmail: jest.fn().mockReturnValue({ catch: jest.fn() }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InterviewsService,
        { provide: PrismaService, useValue: prisma },
        { provide: MailerService, useValue: mailer },
      ],
    }).compile();

    service = module.get<InterviewsService>(InterviewsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return interviews with includes', async () => {
      const mockInterviews = [
        {
          id: '1',
          title: 'Phỏng vấn vòng 1',
          scheduledAt: new Date(),
          status: 'SCHEDULED',
          application: {
            candidate: { fullName: 'Nguyen Van A' },
            job: { title: 'Developer' },
          },
          assignments: [{ user: { email: 'hr@test.com' } }],
        },
      ];
      prisma.interview.findMany.mockResolvedValue(mockInterviews);

      const result = await service.findAll();
      expect(result).toEqual(mockInterviews);
      expect(prisma.interview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            application: expect.any(Object),
            assignments: expect.any(Object),
          }),
        }),
      );
    });

    it('should filter by applicationId', async () => {
      prisma.interview.findMany.mockResolvedValue([]);
      await service.findAll('app-123');
      expect(prisma.interview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { applicationId: 'app-123' },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return interview by id', async () => {
      const mockInterview = { id: '1', title: 'Phỏng vấn' };
      prisma.interview.findUnique.mockResolvedValue(mockInterview);

      const result = await service.findOne('1');
      expect(result).toEqual(mockInterview);
    });

    it('should return null when not found (service không throw ở findOne)', async () => {
      prisma.interview.findUnique.mockResolvedValue(null);
      const result = await service.findOne('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create interview and send email', async () => {
      const mockInterview = {
        id: '1',
        title: 'Phỏng vấn vòng 1',
        scheduledAt: new Date(),
        application: {
          candidate: { email: 'c@test.com', fullName: 'Candidate' },
          job: { title: 'Developer' },
        },
      };
      prisma.interview.create.mockResolvedValue(mockInterview);

      const result = await service.create({
        applicationId: 'app-123',
        scheduledAt: '2024-01-01T10:00:00Z',
      });

      expect(result).toEqual(mockInterview);
      expect(mailer.sendInterviewInviteEmail).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update interview', async () => {
      prisma.interview.findUnique.mockResolvedValue({ id: '1' });
      prisma.interview.update.mockResolvedValue({ id: '1', title: 'Updated' });

      const result = await service.update('1', { title: 'Updated' });
      expect(result.title).toBe('Updated');
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.interview.findUnique.mockResolvedValue(null);
      await expect(service.update('nonexistent', {})).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete interview and assignments', async () => {
      prisma.interview.findUnique.mockResolvedValue({ id: '1' });
      prisma.interviewerAssignment.deleteMany.mockResolvedValue({ count: 1 });
      prisma.interview.delete.mockResolvedValue({ id: '1' });

      await service.remove('1');
      expect(prisma.interviewerAssignment.deleteMany).toHaveBeenCalledWith({
        where: { interviewId: '1' },
      });
      expect(prisma.interview.delete).toHaveBeenCalledWith({
        where: { id: '1' },
      });
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.interview.findUnique.mockResolvedValue(null);
      await expect(service.remove('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
