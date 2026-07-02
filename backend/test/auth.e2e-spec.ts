import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, uniqueEmail } from './helpers/test-app';

describe('Auth (US03, US04)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('inscrit un utilisateur et renvoie un JWT (201)', async () => {
    const res = await http()
      .post('/api/auth/register')
      .send({ email: uniqueEmail(), password: 'Password123' })
      .expect(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user.email).toContain('@datashare.test');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('refuse un e-mail déjà utilisé (409)', async () => {
    const email = uniqueEmail();
    await http().post('/api/auth/register').send({ email, password: 'Password123' }).expect(201);
    await http().post('/api/auth/register').send({ email, password: 'Password123' }).expect(409);
  });

  it('valide le format e-mail (400)', async () => {
    await http()
      .post('/api/auth/register')
      .send({ email: 'pas-un-email', password: 'Password123' })
      .expect(400);
  });

  it('exige un mot de passe d’au moins 8 caractères (400)', async () => {
    await http()
      .post('/api/auth/register')
      .send({ email: uniqueEmail(), password: 'court' })
      .expect(400);
  });

  it('connecte avec des identifiants valides (200)', async () => {
    const email = uniqueEmail();
    await http().post('/api/auth/register').send({ email, password: 'Password123' }).expect(201);
    const res = await http().post('/api/auth/login').send({ email, password: 'Password123' }).expect(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
  });

  it('renvoie le même message pour e-mail inconnu et mot de passe erroné (anti-énumération)', async () => {
    const email = uniqueEmail();
    await http().post('/api/auth/register').send({ email, password: 'Password123' }).expect(201);

    const wrongPassword = await http()
      .post('/api/auth/login')
      .send({ email, password: 'MauvaisMotDePasse' })
      .expect(401);
    const unknownEmail = await http()
      .post('/api/auth/login')
      .send({ email: uniqueEmail(), password: 'Password123' })
      .expect(401);

    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    expect(wrongPassword.body.message).toBe('Identifiants invalides.');
  });

  it('rejette l’accès à une route protégée sans token (401)', async () => {
    await http().get('/api/files').expect(401);
  });

  it('rejette un JWT invalide (401)', async () => {
    await http().get('/api/files').set('Authorization', 'Bearer not.a.valid.jwt').expect(401);
  });
});
