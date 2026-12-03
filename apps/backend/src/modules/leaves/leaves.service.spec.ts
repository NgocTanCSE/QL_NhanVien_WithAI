import { Test, TestingModule } from '@nestjs/testing';
import { LeavesService } from './leaves.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('LeavesService', () => {
  let service: LeavesService;
  let prisma: {
    leaveRequest: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      count: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      leaveRequest: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [LeavesService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<LeavesService>(LeavesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllByUser', () => {
    it('should return leave requests for user', async () => {
      const mockLeaves = [
        {
          id: '1',
          userId: 'user-1',
          startDate: new Date(),
          endDate: new Date(),
          status: 'PENDING',
        },
      ];
      prisma.leaveRequest.findMany.mockResolvedValue(mockLeaves);

      const result = await service.findAllByUser('user-1');
      expect(result).toEqual(mockLeaves);
      expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1' },
        }),
      );
    });
  });

  describe('findAllForAdmin', () => {
    it('should return all leave requests', async () => {
      const mockLeaves = [
        { id: '1', userId: 'user-1', status: 'PENDING' },
        { id: '2', userId: 'user-2', status: 'APPROVED' },
      ];
      prisma.leaveRequest.findMany.mockResolvedValue(mockLeaves);

      const result = await service.findAllForAdmin();
      expect(result).toEqual(mockLeaves);
    });

    it('should filter by status', async () => {
      prisma.leaveRequest.findMany.mockResolvedValue([]);

      await service.findAllForAdmin('PENDING');
      expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'PENDING' }) as object,
        }),
      );
    });
  });

  describe('createLeaveRequest', () => {
    it('should create leave request', async () => {
      const mockLeave = {
        id: '1',
        userId: 'user-1',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-02'),
        reason: 'Vacation',
        type: 'ANNUAL',
        status: 'PENDING',
      };
      prisma.leaveRequest.create.mockResolvedValue(mockLeave);

      const result = await service.createLeaveRequest('user-1', {
        startDate: '2024-01-01',
        endDate: '2024-01-02',
        reason: 'Vacation',
        type: 'ANNUAL',
      });
      expect(result.status).toBe('PENDING');
    });
  });

  describe('updateLeaveStatus', () => {
    it('should update leave status', async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue({
        id: '1',
        status: 'PENDING',
      });
      prisma.leaveRequest.update.mockResolvedValue({
        id: '1',
        status: 'APPROVED',
      });

      const result = await service.updateLeaveStatus('1', 'APPROVED');
      expect(result.status).toBe('APPROVED');
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(null);
      await expect(
        service.updateLeaveStatus('nonexistent', 'APPROVED'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getLeaveBalance', () => {
    it('should return leave balance', async () => {
      prisma.leaveRequest.findMany.mockResolvedValue([]);

      const result = await service.getLeaveBalance('user-1');
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('used');
      expect(result).toHaveProperty('remaining');
    });
  });
});
