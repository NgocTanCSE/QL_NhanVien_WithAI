import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { AuditService } from '../audit/audit.service';
import { MailerService } from '../mailer/mailer.service';
import { BruteForceService } from './brute-force.service';
import { UnauthorizedException } from '@nestjs/common';
// bcrypt là native module: jest.spyOn phải nhắm module GỐC (requireActual) —
// `import * as` bị TS __importStar copy getter non-configurable → spyOn ném
// 'Cannot redefine property'. requireActual ≠ require() → vẫn satisfy lint rule.
const bcryptNative = jest.requireActual('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      findMany: jest.Mock;
    };
    candidate: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
    };
  };
  let jwt: { sign: jest.Mock };
  let audit: { log: jest.Mock };
  let mailer: { sendCandidateVerificationEmail: jest.Mock };
  let bruteForce: {
    check: jest.Mock;
    recordFailure: jest.Mock;
    reset: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
      },
      candidate: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
    };
    jwt = { sign: jest.fn().mockReturnValue('mock-token') };
    audit = { log: jest.fn() };
    mailer = { sendCandidateVerificationEmail: jest.fn() };
    bruteForce = {
      check: jest.fn(),
      recordFailure: jest.fn(),
      reset: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: AuditService, useValue: audit },
        { provide: MailerService, useValue: mailer },
        { provide: BruteForceService, useValue: bruteForce },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should throw UnauthorizedException when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.login('wrong@test.com', 'pass')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when password does not match', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        passwordHash: '$2b$10$hashedpassword',
        role: 'HR',
      });
      jest.spyOn(bcryptNative, 'compare').mockResolvedValue(false as any);
      await expect(service.login('test@test.com', 'wrongpass')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should return accessToken and user on successful login', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        passwordHash: '$2b$10$hashedpassword',
        role: 'HR',
      });
      jest.spyOn(bcryptNative, 'compare').mockResolvedValue(true as any);

      const result = await service.login('test@test.com', 'correctpass');
      expect(result.accessToken).toBe('mock-token');
      expect(result.user.email).toBe('test@test.com');
      expect(audit.log).toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('should create a new user and log the action', async () => {
      prisma.user.create.mockResolvedValue({
        id: '2',
        email: 'new@test.com',
        role: 'HR',
        createdAt: new Date(),
      });

      const result = await service.register(
        'new@test.com',
        'password123',
        'HR',
      );
      expect(result.email).toBe('new@test.com');
      expect(prisma.user.create).toHaveBeenCalled();
      expect(audit.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'USER_REGISTERED' }),
      );
    });
  });

  describe('verifyCandidateEmail', () => {
    it('should throw UnauthorizedException for invalid token', async () => {
      prisma.candidate.findUnique.mockResolvedValue(null);
      await expect(
        service.verifyCandidateEmail('invalid-token'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for expired token', async () => {
      const pastDate = new Date(Date.now() - 86400000);
      prisma.candidate.findUnique.mockResolvedValue({
        id: '1',
        email: 'c@test.com',
        emailVerificationExpires: pastDate,
      });
      await expect(
        service.verifyCandidateEmail('expired-token'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should verify email and return token for valid token', async () => {
      const futureDate = new Date(Date.now() + 86400000);
      prisma.candidate.findUnique.mockResolvedValue({
        id: '1',
        email: 'c@test.com',
        emailVerificationExpires: futureDate,
      });
      prisma.candidate.update.mockResolvedValue({});

      const result = await service.verifyCandidateEmail('valid-token');
      expect(result.token).toBe('mock-token');
      expect(result.email).toBe('c@test.com');
    });
  });

  describe('changePassword', () => {
    it('should throw UnauthorizedException when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.changePassword('nonexistent', 'old', 'new'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when old password does not match', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        passwordHash: '$2b$10$hashedpassword',
      });
      jest.spyOn(bcryptNative, 'compare').mockResolvedValue(false as any);
      await expect(
        service.changePassword('1', 'wrongold', 'newpass123'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should update password successfully when old password matches', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        passwordHash: '$2b$10$oldhash',
      });
      jest.spyOn(bcryptNative, 'compare').mockResolvedValue(true as any);
      jest
        .spyOn(bcryptNative, 'hash')
        .mockResolvedValue('$2b$10$newhash' as any);
      prisma.user.update.mockResolvedValue({});

      const result = await service.changePassword('1', 'oldpass', 'newpass123');
      expect(result.message).toBe('Doi mat khau thanh cong');
      expect(prisma.user.update).toHaveBeenCalled();
      expect(audit.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'PASSWORD_CHANGED' }),
      );
    });
  });
});
