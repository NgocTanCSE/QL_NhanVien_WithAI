import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { BulkCvQueue } from './../src/modules/ai/queues/bulk-cv.queue';
import { BulkCvWorker } from './../src/modules/ai/workers/bulk-cv.worker';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      // BullMQ (redis://redis:6379 — DNS fail trong CI): queue/worker không có
      // OnModuleDestroy → ioredis retry nền không đóng → Jest PASS nhưng không exit.
      // Mock 2 provider này để không tạo redis client nào trong test.
      .overrideProvider(BulkCvQueue)
      .useValue({ addJob: () => Promise.resolve({ id: 'e2e-stub' }) })
      .overrideProvider(BulkCvWorker)
      .useValue({})
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        // Endpoint trả về object JSON chứa status ('ok' | 'degraded')
        // và checks — assertion lỏng để test ổn định khi DB chưa sẵn sàng.
        expect(res.body).toHaveProperty('status');
        expect(res.body).toHaveProperty('checks');
      });
  });
});
