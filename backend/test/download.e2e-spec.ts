import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { FileEntity } from '../src/files/file.entity';
import { cleanUploads, createTestApp, registerAndToken } from './helpers/test-app';

describe('Download (US02)', () => {
  let app: INestApplication;
  let ds: DataSource;

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
  });

  afterAll(async () => {
    await app.close();
    cleanUploads();
  });

  const http = () => request(app.getHttpServer());
  const CONTENT = 'contenu confidentiel';

  const uploadFile = async (
    fields: Record<string, string> = {},
    name = 'doc.txt',
  ): Promise<{ token: string; id: string; ownerToken: string }> => {
    const { token: ownerToken } = await registerAndToken(app);
    const req = http()
      .post('/api/files')
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('file', Buffer.from(CONTENT), { filename: name, contentType: 'text/plain' });
    Object.entries(fields).forEach(([k, v]) => req.field(k, v));
    const res = await req.expect(201);
    return { token: res.body.token, id: res.body.id, ownerToken };
  };

  const expire = async (id: string) => {
    await ds
      .getRepository(FileEntity)
      .update({ id }, { expiresAt: new Date(Date.now() - 1000) });
  };

  it('expose les métadonnées publiques avant téléchargement (200)', async () => {
    const { token } = await uploadFile();
    const res = await http().get(`/api/download/${token}/info`).expect(200);
    expect(res.body).toMatchObject({
      originalName: 'doc.txt',
      mimeType: 'text/plain',
      hasPassword: false,
    });
    expect(res.body.size).toBeGreaterThan(0);
    expect(res.body).toHaveProperty('expiresAt');
  });

  it('renvoie 404 pour un token inconnu', async () => {
    await http().get('/api/download/token-inexistant/info').expect(404);
    await http().post('/api/download/token-inexistant').send({}).expect(404);
  });

  it('renvoie 410 pour un lien expiré', async () => {
    const { token, id } = await uploadFile();
    await expire(id);
    await http().get(`/api/download/${token}/info`).expect(410);
    await http().post(`/api/download/${token}`).send({}).expect(410);
  });

  it('télécharge un fichier non protégé et incrémente le compteur', async () => {
    const { token, ownerToken } = await uploadFile();
    const res = await http().post(`/api/download/${token}`).send({}).expect(200);
    expect(res.text).toBe(CONTENT);
    expect(res.headers['content-disposition']).toContain('attachment');

    await http().post(`/api/download/${token}`).send({}).expect(200);
    const history = await http().get('/api/files').set('Authorization', `Bearer ${ownerToken}`).expect(200);
    expect(history.body[0].downloadCount).toBe(2);
  });

  it('exige le bon mot de passe pour un fichier protégé', async () => {
    const { token } = await uploadFile({ password: 'secret123' });

    // info révèle qu'un mot de passe est requis, sans le divulguer
    const info = await http().get(`/api/download/${token}/info`).expect(200);
    expect(info.body.hasPassword).toBe(true);

    await http().post(`/api/download/${token}`).send({}).expect(401); // manquant
    await http().post(`/api/download/${token}`).send({ password: 'mauvais' }).expect(401); // incorrect
    const ok = await http().post(`/api/download/${token}`).send({ password: 'secret123' }).expect(200);
    expect(ok.text).toBe(CONTENT);
  });
});
