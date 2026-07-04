import { Test, TestingModule } from '@nestjs/testing';
import { AiService } from './ai.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('AiService', () => {
  let service: AiService;
  let config: { get: jest.Mock };

  beforeEach(async () => {
    config = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          GEMINI_API_KEY: 'test-key',
          GEMINI_MODEL: 'gemini-2.0-flash-lite',
          HF_TOKEN: 'test-hf-token',
          HF_MODEL: 'Qwen/Qwen2.5-7B-Instruct',
          AI_SERVICE_URL: 'http://localhost:5000',
        };
        return values[key];
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('parseCv', () => {
    it('should return parsed CV data from AI microservice', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          fullName: 'John Doe',
          email: 'john@test.com',
          phone: '0901234567',
          skills: ['JavaScript', 'TypeScript'],
        },
      });

      const result = await service.parseCv('Sample CV text');
      expect(result.fullName).toBe('John Doe');
      expect(result.skills).toContain('JavaScript');
    });

    it('should return fallback when AI microservice fails', async () => {
      mockedAxios.post.mockRejectedValue(new Error('Connection refused'));

      const result = await service.parseCv('Sample CV text');
      expect(result).toHaveProperty('fullName');
      expect(result).toHaveProperty('skills');
    });
  });

  describe('scoreMatch', () => {
    it('should return score data from AI microservice', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          score: 85,
          analysis: 'Good match',
          strengths: ['Backend skills'],
          gaps: [],
        },
      });

      const result = await service.scoreMatch('Job description', 'CV text');
      expect(result.score).toBe(85);
      expect(result.analysis).toBe('Good match');
    });

    it('should return fallback score when AI microservice fails', async () => {
      mockedAxios.post.mockRejectedValue(new Error('Timeout'));

      const result = await service.scoreMatch('Job description', 'CV text');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('analysis');
    });
  });
});
