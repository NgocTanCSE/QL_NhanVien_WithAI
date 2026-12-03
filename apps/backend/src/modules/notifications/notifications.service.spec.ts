import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: {
    notification: {
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    notificationPreference: {
      findUnique: jest.Mock;
      upsert: jest.Mock;
    };
    user: {
      findMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      notification: {
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      notificationPreference: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
      },
      user: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return notifications for user', async () => {
      const mockNotifications = [
        {
          id: '1',
          userId: 'user-1',
          title: 'Test',
          message: 'Message',
          isRead: false,
        },
      ];
      prisma.notification.findMany.mockResolvedValue(mockNotifications);

      const result = await service.findAll('user-1');
      expect(result).toEqual(mockNotifications);
    });
  });

  describe('getUnreadCount', () => {
    it('should return unread count', async () => {
      prisma.notification.count.mockResolvedValue(5);

      const result = await service.getUnreadCount('user-1');
      expect(result).toBe(5);
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all notifications as read', async () => {
      prisma.notification.updateMany.mockResolvedValue({ count: 3 });

      const result = await service.markAllAsRead('user-1');
      expect(result).toHaveProperty('count');
    });
  });

  describe('markAsRead', () => {
    it('should mark single notification as read', async () => {
      prisma.notification.update.mockResolvedValue({ id: '1', isRead: true });

      const result = await service.markAsRead('1', 'user-1');
      expect(result.isRead).toBe(true);
    });
  });

  describe('remove', () => {
    it('should delete notification', async () => {
      prisma.notification.delete.mockResolvedValue({ id: '1' });

      await service.remove('1', 'user-1');
      expect(prisma.notification.delete).toHaveBeenCalledWith({
        where: { id: '1', userId: 'user-1' },
      });
    });
  });

  describe('getPreferences', () => {
    it('should return user preferences', async () => {
      const mockPrefs = {
        id: '1',
        userId: 'user-1',
        emailEnabled: true,
        pushEnabled: false,
      };
      prisma.notificationPreference.findUnique.mockResolvedValue(mockPrefs);

      const result = await service.getPreferences('user-1');
      expect(result).toEqual(mockPrefs);
    });
  });

  describe('updatePreferences', () => {
    it('should upsert preferences', async () => {
      const mockPrefs = {
        id: '1',
        userId: 'user-1',
        emailEnabled: false,
        pushEnabled: true,
      };
      prisma.notificationPreference.upsert.mockResolvedValue(mockPrefs);

      const result = await service.updatePreferences('user-1', {
        emailEnabled: false,
        pushEnabled: true,
      });
      expect(result.emailEnabled).toBe(false);
    });
  });

  describe('notifyAdmins', () => {
    it('should create notifications for all admins', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'admin-1' },
        { id: 'hr-1' },
      ]);
      prisma.notification.create.mockResolvedValue({});

      await service.notifyAdmins({
        title: 'Test',
        message: 'Message',
        link: '/test',
      });
      expect(prisma.notification.create).toHaveBeenCalledTimes(2);
    });
  });
});
