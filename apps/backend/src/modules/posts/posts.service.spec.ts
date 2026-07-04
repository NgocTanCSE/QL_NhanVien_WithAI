import { Test, TestingModule } from '@nestjs/testing';
import { PostsService } from './posts.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('PostsService', () => {
  let service: PostsService;
  let prisma: {
    post: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      post: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return posts with pagination', async () => {
      const mockPosts = [
        { id: '1', title: 'Post 1', status: 'PUBLISHED' },
        { id: '2', title: 'Post 2', status: 'DRAFT' },
      ];
      prisma.post.findMany.mockResolvedValue(mockPosts);
      prisma.post.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result.data).toEqual(mockPosts);
      expect(result.total).toBe(2);
    });

    it('should filter by status', async () => {
      prisma.post.findMany.mockResolvedValue([]);
      prisma.post.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10, status: 'PUBLISHED' });
      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'PUBLISHED' }),
        })
      );
    });
  });

  describe('findOne', () => {
    it('should return post by id', async () => {
      const mockPost = { id: '1', title: 'Post 1' };
      prisma.post.findUnique.mockResolvedValue(mockPost);

      const result = await service.findOne('1');
      expect(result).toEqual(mockPost);
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.post.findUnique.mockResolvedValue(null);
      await expect(service.findOne('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create new post', async () => {
      const mockPost = { id: '1', title: 'New Post', status: 'DRAFT' };
      prisma.post.create.mockResolvedValue(mockPost);

      const result = await service.create({
        title: 'New Post',
        content: 'Content',
        authorId: 'user-1',
      });
      expect(result.title).toBe('New Post');
    });
  });

  describe('update', () => {
    it('should update post', async () => {
      prisma.post.findUnique.mockResolvedValue({ id: '1' });
      prisma.post.update.mockResolvedValue({ id: '1', title: 'Updated' });

      const result = await service.update('1', { title: 'Updated' });
      expect(result.title).toBe('Updated');
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.post.findUnique.mockResolvedValue(null);
      await expect(service.update('nonexistent', {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete post', async () => {
      prisma.post.findUnique.mockResolvedValue({ id: '1' });
      prisma.post.delete.mockResolvedValue({ id: '1' });

      await service.remove('1');
      expect(prisma.post.delete).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.post.findUnique.mockResolvedValue(null);
      await expect(service.remove('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });
});
