import { Test, TestingModule } from '@nestjs/testing';
import { LeavesService } from './leaves.service';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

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
      providers: [
        LeavesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<LeavesService>(LeavesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findMyLeaves', () => {
    it('should return leave requests for user', async () => {
      const mockLeaves = [
        { id: '1', userId: 'user-1', startDate: new Date(), endDate: new Date(), status: 'PENDING' },
      ];
      prisma.leaveRequest.findMany.mockResolvedValue(mockLeaves);

      const result = await service.findMyLeaves('user-1');
      expect(result).toEqual(mockLeaves);
      expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1' },
        })
      );
    });
  });

  describe('findAll', () => {
    it('should return all leave requests', async () => {
      const mockLeaves = [
        { id: '1', userId: 'user-1', status: 'PENDING' },
        { id: '2', userId: 'user-2', status: 'APPROVED' },
      ];
      prisma.leaveRequest.findMany.mockResolvedValue(mockLeaves);

      const result = await service.findAll();
      expect(result).toEqual(mockLeaves);
    });

    it('should filter by status', async () => {
      prisma.leaveRequest.findMany.mockResolvedValue([]);

      await service.findAll({ status: 'PENDING' });
      expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'PENDING' }),
        })
      );
    });
  });

  describe('create', () => {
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

      const result = await service.create({
        userId: 'user-1',
        startDate: '2024-01-01',
        endDate: '2024-01-02',
        reason: 'Vacation',
        type: 'ANNUAL',
      });
      expect(result.status).toBe('PENDING');
    });
  });

  describe('updateStatus', () => {
    it('should update leave status', async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue({ id: '1', status: 'PENDING' });
      prisma.leaveRequest.update.mockResolvedValue({ id: '1', status: 'APPROVED' });

      const result = await service.updateStatus('1', 'APPROVED');
      expect(result.status).toBe('APPROVED');
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(null);
      await expect(service.updateStatus('nonexistent', 'APPROVED')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getBalance', () => {
    it('should return leave balance', async () => {
      prisma.leaveRequest.count.mockResolvedValue(2);

      const result = await service.getBalance('user-1');
      expect(result).toHaveProperty('totalDays');
      expect(result).toHaveProperty('usedDays');
      expect(result).toHaveProperty('remainingDays');
    });
  });
});
