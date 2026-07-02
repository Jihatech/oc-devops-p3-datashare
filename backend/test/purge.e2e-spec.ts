import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { FileEntity } from '../src/files/file.entity';
import { PurgeService } from '../src/tasks/purge.service';
import { cleanUploads, createTestApp, registerAndToken } from './helpers/test-app';

describe('Purge automatique (US10)', () => {
  let app: INestApplication;
  let ds: DataSource;
  let purge: PurgeService;

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    purge = app.get(PurgeService);
  });

  afterAll(async () => {
    await app.close();
    cleanUploads();
  });

  it('supprime les fichiers expirés et conserve les valides', async () => {
    const { token } = await registerAndToken(app);
    const server = app.getHttpServer();

    const expired = await request(server)
      .post('/api/files')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('vieux'), { filename: 'old.txt' })
      .expect(201);

    await request(server)
      .post('/api/files')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('recent'), { filename: 'new.txt' })
      .expect(201);

    // Force l'expiration du premier fichier
    await ds
      .getRepository(FileEntity)
      .update({ id: expired.body.id }, { expiresAt: new Date(Date.now() - 1000) });

    const purged = await purge.purgeExpired();
    expect(purged).toBe(1);

    const remaining = await ds.getRepository(FileEntity).find();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].originalName).toBe('new.txt');
  });
});
