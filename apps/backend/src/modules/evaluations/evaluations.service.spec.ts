import { Test, TestingModule } from '@nestjs/testing';
import { EvaluationsService } from './evaluations.service';
import { PrismaService } from '../prisma/prisma.service';

describe('EvaluationsService', () => {
  let service: EvaluationsService;
  let prisma: {
    evaluation: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      evaluation: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<EvaluationsService>(EvaluationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findByApplication', () => {
    it('should return list of evaluations', async () => {
      const mockEvals = [{ id: '1', skillsScore: 4 }];
      prisma.evaluation.findMany.mockResolvedValue(mockEvals);

      const result = await service.findByApplication('app1');
      expect(result).toEqual(mockEvals);
      expect(prisma.evaluation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { applicationId: 'app1' },
        }),
      );
    });
  });

  describe('create', () => {
    it('should create a new evaluation', async () => {
      const dto = {
        applicationId: 'app1',
        interviewerId: 'user1',
        skillsScore: 4,
        attitudeScore: 5,
        englishScore: 3,
        isPassed: true,
      };
      const mockCreated = { id: '1', ...dto, overallScore: 4 };
      prisma.evaluation.create.mockResolvedValue(mockCreated);

      const result = await service.create(dto);
      expect(result).toEqual(mockCreated);
    });
  });
});
