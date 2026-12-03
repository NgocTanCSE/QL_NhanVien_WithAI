import { Test, TestingModule } from '@nestjs/testing';
import { OffersService } from './offers.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

const mockPrisma = {
  offer: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
};

describe('OffersService', () => {
  let service: OffersService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OffersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<OffersService>(OffersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated offers', async () => {
      mockPrisma.offer.findMany.mockResolvedValue([
        { id: '1', salaryOffered: 5000 },
      ]);
      const result = await service.findAll(1, 10);
      expect(result).toHaveLength(1);
      expect(mockPrisma.offer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 10 }),
      );
    });
  });

  describe('countAll', () => {
    it('should return total count', async () => {
      mockPrisma.offer.count.mockResolvedValue(3);
      const result = await service.countAll();
      expect(result).toBe(3);
    });
  });

  describe('findOne', () => {
    it('should return offer by applicationId', async () => {
      mockPrisma.offer.findUnique.mockResolvedValue({
        id: '1',
        applicationId: 'app1',
      });
      const result = await service.findOne('app1');
      expect(result.applicationId).toBe('app1');
    });
  });

  describe('create', () => {
    it('should create a new offer', async () => {
      mockPrisma.offer.create.mockResolvedValue({
        id: '1',
        applicationId: 'app1',
        salaryOffered: 5000,
      });
      const result = await service.create({
        applicationId: 'app1',
        salaryOffered: 5000,
      });
      expect(result.salaryOffered).toBe(5000);
    });
  });

  describe('updateStatus', () => {
    it('should update offer status', async () => {
      mockPrisma.offer.update.mockResolvedValue({
        id: '1',
        status: 'ACCEPTED',
      });
      const result = await service.updateStatus('app1', 'ACCEPTED');
      expect(result.status).toBe('ACCEPTED');
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when offer does not exist', async () => {
      mockPrisma.offer.findUnique.mockResolvedValue(null);
      await expect(service.remove('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should delete offer successfully', async () => {
      mockPrisma.offer.findUnique.mockResolvedValue({ id: '1' });
      mockPrisma.offer.delete.mockResolvedValue({ id: '1' });
      await expect(service.remove('app1')).resolves.toBeDefined();
    });
  });
});
