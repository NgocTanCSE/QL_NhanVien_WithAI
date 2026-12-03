import { Test, TestingModule } from '@nestjs/testing';
import { PayslipsService } from './payslips.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('PayslipsService', () => {
  let service: PayslipsService;
  let prisma: {
    payslip: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    employeeProfile: {
      findUnique: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      payslip: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      employeeProfile: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PayslipsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<PayslipsService>(PayslipsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findMyPayslips', () => {
    it('should return payslips for user', async () => {
      const mockPayslips = [
        { id: '1', userId: 'user-1', month: 1, year: 2024, netSalary: 5000 },
      ];
      prisma.payslip.findMany.mockResolvedValue(mockPayslips);

      const result = await service.findMyPayslips('user-1');
      expect(result).toEqual(mockPayslips);
    });
  });

  describe('findAll', () => {
    it('should return all payslips', async () => {
      const mockPayslips = [
        { id: '1', userId: 'user-1', month: 1, year: 2024 },
        { id: '2', userId: 'user-2', month: 2, year: 2024 },
      ];
      prisma.payslip.findMany.mockResolvedValue(mockPayslips);

      const result = await service.findAll();
      expect(result).toEqual(mockPayslips);
    });

    it('should filter by month and year', async () => {
      prisma.payslip.findMany.mockResolvedValue([]);

      await service.findAll('1', '2024');
      expect(prisma.payslip.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ month: 1, year: 2024 }) as object,
        }),
      );
    });
  });

  describe('create', () => {
    it('should create payslip', async () => {
      const mockPayslip = {
        id: '1',
        userId: 'user-1',
        month: 1,
        year: 2024,
        baseSalary: 5000,
        netSalary: 4500,
        status: 'DRAFT',
      };
      prisma.payslip.create.mockResolvedValue(mockPayslip);

      const result = await service.createPayslip({
        userId: 'user-1',
        month: 1,
        year: 2024,
        baseSalary: 5000,
      });
      expect(result.status).toBe('DRAFT');
    });
  });

  describe('markAsViewed', () => {
    it('should mark payslip as viewed', async () => {
      prisma.payslip.update.mockResolvedValue({ id: '1', isViewed: true });

      const result = await service.markAsViewed('1');
      expect(result.isViewed).toBe(true);
      expect(prisma.payslip.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { isViewed: true },
      });
    });

    it('should propagate Prisma error when payslip not found', async () => {
      prisma.payslip.update.mockRejectedValue(
        new NotFoundException('Payslip not found'),
      );
      await expect(service.markAsViewed('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
