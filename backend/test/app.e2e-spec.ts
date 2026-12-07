import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

describe('NetStream Backend (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const testEmail = `e2e-${Date.now()}@netstream.local`;
  const testPassword = 'Password123!';
  let accessToken = '';
  let primaryProfileId = '';
  let kidsProfileId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({
        where: { email: testEmail },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('GET / returns health check', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('registers a user, logs in, and records lastLoginAt in /auth/activity', async () => {
    await request(app.getHttpServer())
      .post('/users')
      .send({ email: testEmail, password: testPassword })
      .expect(201);

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: testEmail, password: testPassword })
      .expect(201);

    accessToken = loginRes.body.access_token as string;
    expect(typeof accessToken).toBe('string');

    const activityRes = await request(app.getHttpServer())
      .get('/auth/activity')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(activityRes.body.email).toBe(testEmail);
    expect(activityRes.body.lastLoginAt).toBeTruthy();
    expect(activityRes.body.profileCount).toBe(0);
  });

  it('auto-creates Primary profile and creates a Kids profile', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/profiles')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(listRes.body.profiles).toHaveLength(1);
    primaryProfileId = listRes.body.profiles[0].id as string;

    const createRes = await request(app.getHttpServer())
      .post('/profiles')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Kids',
        avatarColor: 'kids',
        isKids: true,
        maturityRating: 'kids',
      })
      .expect(201);

    kidsProfileId = createRes.body.id as string;
    expect(createRes.body.isKids).toBe(true);
  });

  it('sets, verifies, and removes Parental Control PIN', async () => {
    await request(app.getHttpServer())
      .post('/profiles/pin')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ pin: '1234' })
      .expect(201);

    const validRes = await request(app.getHttpServer())
      .post('/profiles/verify-pin')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ pin: '1234' })
      .expect(201);
    expect(validRes.body.valid).toBe(true);

    await request(app.getHttpServer())
      .post('/profiles/verify-pin')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ pin: '9999' })
      .expect(401);

    await request(app.getHttpServer())
      .delete('/profiles/pin')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ pin: '1234' })
      .expect(200);
  });

  it('isolates MyList and WatchHistory per profileId', async () => {
    await request(app.getHttpServer())
      .post('/my-list/add')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ movieId: 550, profileId: primaryProfileId })
      .expect(201);

    const primaryList = await request(app.getHttpServer())
      .get(`/my-list?profileId=${primaryProfileId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(primaryList.body).toHaveLength(1);
    expect(primaryList.body[0].movieId).toBe(550);

    const kidsList = await request(app.getHttpServer())
      .get(`/my-list?profileId=${kidsProfileId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(kidsList.body).toHaveLength(0);

    await request(app.getHttpServer())
      .post('/watch-history/save')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ movieId: 550, progress: 120, profileId: primaryProfileId })
      .expect(201);

    const primaryHistory = await request(app.getHttpServer())
      .get(`/watch-history/list?profileId=${primaryProfileId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(primaryHistory.body).toHaveLength(1);

    const kidsHistory = await request(app.getHttpServer())
      .get(`/watch-history/list?profileId=${kidsProfileId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(kidsHistory.body).toHaveLength(0);
  });
});
