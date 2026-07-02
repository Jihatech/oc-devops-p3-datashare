import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { cleanUploads, createTestApp, registerAndToken } from './helpers/test-app';

describe('Files (US01, US05, US06)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    cleanUploads();
  });

  const http = () => request(app.getHttpServer());

  const upload = (token: string, name = 'rapport.txt', fields: Record<string, string> = {}) => {
    const req = http()
      .post('/api/files')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('contenu de test'), {
        filename: name,
        contentType: 'text/plain',
      });
    Object.entries(fields).forEach(([k, v]) => req.field(k, v));
    return req;
  };

  it('dépose un fichier et génère un lien unique (201)', async () => {
    const { token } = await registerAndToken(app);
    const res = await upload(token).expect(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.token.length).toBeGreaterThanOrEqual(22); // ≥128 bits en base64url
    expect(res.body.link).toContain(`/d/${res.body.token}`);
    expect(res.body.originalName).toBe('rapport.txt');
    expect(res.body.expired).toBe(false);
    expect(res.body.hasPassword).toBe(false);
  });

  it('applique une expiration configurable et un mot de passe', async () => {
    const { token } = await registerAndToken(app);
    const res = await upload(token, 'secret.txt', { expiryDays: '2', password: 'motdepasse' }).expect(201);
    expect(res.body.hasPassword).toBe(true);
    const created = new Date(res.body.createdAt).getTime();
    const expires = new Date(res.body.expiresAt).getTime();
    const days = Math.round((expires - created) / (24 * 3600 * 1000));
    expect(days).toBe(2);
  });

  it('refuse un upload sans authentification (401)', async () => {
    await http()
      .post('/api/files')
      .attach('file', Buffer.from('x'), { filename: 'a.txt' })
      .expect(401);
  });

  it('refuse une extension interdite (400)', async () => {
    const { token } = await registerAndToken(app);
    await upload(token, 'virus.exe').expect(400);
  });

  it('refuse une expiration hors bornes 1–7 jours (400)', async () => {
    const { token } = await registerAndToken(app);
    await upload(token, 'a.txt', { expiryDays: '30' }).expect(400);
  });

  it('refuse un mot de passe trop court (400)', async () => {
    const { token } = await registerAndToken(app);
    await upload(token, 'a.txt', { password: '123' }).expect(400);
  });

  it('liste l’historique de l’utilisateur avec l’état du lien (US05)', async () => {
    const { token } = await registerAndToken(app);
    await upload(token, 'h1.txt').expect(201);
    const res = await http().get('/api/files').set('Authorization', `Bearer ${token}`).expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ originalName: 'h1.txt', expired: false });
    expect(res.body[0].link).toContain('/d/');
  });

  it('isole les fichiers par utilisateur (US06 — pas d’accès aux fichiers d’autrui)', async () => {
    const userA = await registerAndToken(app);
    const userB = await registerAndToken(app);
    const created = await upload(userA.token, 'privateA.txt').expect(201);

    // B ne voit pas le fichier de A
    const listB = await http().get('/api/files').set('Authorization', `Bearer ${userB.token}`).expect(200);
    expect(listB.body.find((f: { id: string }) => f.id === created.body.id)).toBeUndefined();

    // B ne peut pas supprimer le fichier de A (404)
    await http()
      .delete(`/api/files/${created.body.id}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .expect(404);
  });

  it('supprime un de ses fichiers (204) puis renvoie 404', async () => {
    const { token } = await registerAndToken(app);
    const created = await upload(token, 'todelete.txt').expect(201);
    await http().delete(`/api/files/${created.body.id}`).set('Authorization', `Bearer ${token}`).expect(204);
    await http().delete(`/api/files/${created.body.id}`).set('Authorization', `Bearer ${token}`).expect(404);
  });
});
