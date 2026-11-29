import {Test, TestingModule} from '@nestjs/testing';
import {INestApplication} from '@nestjs/common';
import request from 'supertest';
import {App} from 'supertest/types.js';
import {AppModule} from './../src/app.module.js';
import {setupSwagger} from './../src/swagger.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    process.env.RESEND_API_URL = 'https://email.example.test';
    process.env.RESEND_API_TOKEN = 'e2e-test-key';
    process.env.EMAIL_FROM = 'e2e@example.test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupSwagger(app);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/swagger (GET)', async () => {
    const response = await request(app.getHttpServer())
      .get('/swagger')
      .expect(200);

    expect(response.text).toContain('Swagger UI');
  });

  afterEach(async () => {
    await app?.close();
  });
});
