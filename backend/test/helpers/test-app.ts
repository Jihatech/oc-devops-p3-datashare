// Configuration d'environnement AVANT tout import applicatif.
process.env.NODE_ENV = 'test';
process.env.DB_DRIVER = 'sqljs';
process.env.JWT_SECRET = 'test-secret-key-for-jest';
process.env.JWT_EXPIRES_IN = '24h';
process.env.FRONTEND_ORIGIN = 'http://localhost:5173';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { tmpdir } from 'os';
import { join } from 'path';
import { rmSync } from 'fs';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app-setup';

const TEST_UPLOAD_DIR = join(tmpdir(), 'datashare-test-uploads');
process.env.UPLOAD_DIR = TEST_UPLOAD_DIR;

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  configureApp(app, 'http://localhost:5173');
  await app.init();
  return app;
}

export function cleanUploads(): void {
  try {
    rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}

let counter = 0;
export function uniqueEmail(): string {
  counter += 1;
  return `user${counter}.${Date.now()}@datashare.test`;
}

/** Inscrit un utilisateur et renvoie son JWT. */
export async function registerAndToken(
  app: INestApplication,
  email = uniqueEmail(),
  password = 'Password123',
): Promise<{ token: string; email: string }> {
  const res = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({ email, password })
    .expect(201);
  return { token: res.body.accessToken, email };
}
