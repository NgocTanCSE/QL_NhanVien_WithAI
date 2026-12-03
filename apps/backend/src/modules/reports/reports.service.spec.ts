import { Test, TestingModule } from '@nestjs/testing';
import { ReportsService } from './reports.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ReportsService', () => {
  let service: ReportsService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      application: {
        count: jest.fn(),
        groupBy: jest.fn(),
        findMany: jest.fn(),
      },
      candidate: {
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      jobPosting: {
        count: jest.fn(),
      },
      interview: {
        count: jest.fn(),
      },
      user: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ReportsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDashboard', () => {
    it('should return dashboard stats', async () => {
      prisma.application.count.mockResolvedValue(10);
      prisma.candidate.count.mockResolvedValue(20);
      prisma.jobPosting.count.mockResolvedValue(5);
      prisma.interview.count.mockResolvedValue(3);
      prisma.user.count.mockResolvedValue(8);
      prisma.application.groupBy.mockResolvedValue([]);
      prisma.candidate.groupBy.mockResolvedValue([]); // sourceStats -> []

      const result = await service.getDashboard();
      expect(result).toHaveProperty('totalApplications');
      expect(result).toHaveProperty('totalCandidates');
    });
  });

  describe('getSourceStats', () => {
    it('should return source statistics', async () => {
      prisma.candidate.groupBy.mockResolvedValue([
        { source: 'DIRECT', _count: { id: 5 } },
        { source: 'LINKEDIN', _count: { id: 3 } },
      ]);

      const result = await service.getSourceStats();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
