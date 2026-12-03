import { Test, TestingModule } from '@nestjs/testing';
import { CandidatesService } from './candidates.service';
import { PrismaService } from '../prisma/prisma.service';
import { MailerService } from '../mailer/mailer.service';
import { ConfigService } from '@nestjs/config';
import { StorageService } from '../storage/storage.service';
import { BadRequestException } from '@nestjs/common';

describe('CandidatesService', () => {
  let service: CandidatesService;
  let prisma: {
    candidate: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      upsert: jest.Mock;
      count: jest.Mock;
    };
  };
  let mailer: { sendCandidateVerificationEmail: jest.Mock };
  let config: { get: jest.Mock };
  let storage: {
    getDownloadUrl: jest.Mock;
    getPublicUrl: jest.Mock;
    streamFileFromUrl: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      candidate: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        upsert: jest.fn(),
        count: jest.fn(),
      },
    };
    mailer = {
      // service gọi .send(...).catch(...) — mock phải trả object có catch
      sendCandidateVerificationEmail: jest
        .fn()
        .mockReturnValue({ catch: jest.fn() }),
    };
    config = { get: jest.fn().mockReturnValue('http://localhost:3000') };
    storage = {
      getDownloadUrl: jest.fn(),
      getPublicUrl: jest.fn(),
      streamFileFromUrl: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CandidatesService,
        { provide: PrismaService, useValue: prisma },
        { provide: MailerService, useValue: mailer },
        { provide: ConfigService, useValue: config },
        { provide: StorageService, useValue: storage },
      ],
    }).compile();

    service = module.get<CandidatesService>(CandidatesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should return candidate by id', async () => {
      const mockCandidate = {
        id: '1',
        fullName: 'Test',
        email: 'test@test.com',
      };
      prisma.candidate.findUnique.mockResolvedValue(mockCandidate);

      const result = await service.findOne('1');
      expect(result).toEqual(mockCandidate);
    });

    it('should return null for invalid id', async () => {
      const result = await service.findOne('undefined');
      expect(result).toBeNull();
    });
  });

  describe('sendVerification', () => {
    it('should create verification token and send email', async () => {
      prisma.candidate.upsert.mockResolvedValue({
        id: '1',
        email: 'c@test.com',
        fullName: 'Candidate',
      });

      const result = await service.sendVerification('c@test.com', 'Candidate');
      expect(result.success).toBe(true);
      expect(mailer.sendCandidateVerificationEmail).toHaveBeenCalled();
    });
  });

  describe('verifyEmail', () => {
    it('should throw BadRequestException for invalid token', async () => {
      prisma.candidate.findUnique.mockResolvedValue(null);
      await expect(service.verifyEmail('invalid')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for expired token', async () => {
      prisma.candidate.findUnique.mockResolvedValue({
        id: '1',
        emailVerificationExpires: new Date(Date.now() - 86400000),
      });
      await expect(service.verifyEmail('expired')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should verify email successfully', async () => {
      prisma.candidate.findUnique.mockResolvedValue({
        id: '1',
        email: 'c@test.com',
        emailVerificationExpires: new Date(Date.now() + 86400000),
      });
      prisma.candidate.update.mockResolvedValue({});

      const result = await service.verifyEmail('valid-token');
      expect(result.success).toBe(true);
    });
  });

  describe('checkVerificationStatus', () => {
    it('should return verification status', async () => {
      prisma.candidate.findUnique.mockResolvedValue({ isEmailVerified: true });

      const result = await service.checkVerificationStatus('c@test.com');
      expect(result.isVerified).toBe(true);
    });
  });

  describe('createCandidate', () => {
    it('should create new candidate', async () => {
      prisma.candidate.create.mockResolvedValue({
        id: '1',
        fullName: 'New',
        email: 'new@test.com',
      });

      const result = await service.createCandidate({
        fullName: 'New',
        email: 'new@test.com',
      });
      expect(result.fullName).toBe('New');
    });
  });

  describe('blacklist', () => {
    it('should blacklist candidate', async () => {
      prisma.candidate.update.mockResolvedValue({
        id: '1',
        isBlacklisted: true,
        blacklistReason: 'Spam',
      });

      const result = await service.blacklist('1', 'Spam');
      expect(result.isBlacklisted).toBe(true);
    });
  });

  describe('unblacklist', () => {
    it('should unblacklist candidate', async () => {
      prisma.candidate.update.mockResolvedValue({
        id: '1',
        isBlacklisted: false,
      });

      const result = await service.unblacklist('1');
      expect(result.isBlacklisted).toBe(false);
    });
  });
});
