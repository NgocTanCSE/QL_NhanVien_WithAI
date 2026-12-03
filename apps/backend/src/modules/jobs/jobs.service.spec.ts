import { Test, TestingModule } from '@nestjs/testing';
import { JobsService } from './jobs.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';

const mockPrisma = {
  jobPosting: {
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findUnique: jest.fn(),
  },
};

const mockAudit = { log: jest.fn() };

describe('JobsService', () => {
  let service: JobsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobsService,
        { provide: PrismaService, useValue: mockPrisma },
        {
          provide: ConfigService,
          useValue: { get: (key: string, def: any) => def },
        },
        { provide: AuditService, useValue: mockAudit },
      ],
    }).compile();
    service = module.get<JobsService>(JobsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw BadRequestException when salaryMin > salaryMax', async () => {
    await expect(
      service.create({
        title: 'Test',
        salaryMin: 5000,
        salaryMax: 3000,
        department: 'IT',
        createdById: '1',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
