import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';

/** Crée le compte de démonstration (idempotent). Appelé par les scripts de déploiement. */
async function run(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const config = app.get(ConfigService);
    const users = app.get(UsersService);
    const email = config.get<string>('DEMO_EMAIL', 'demo@datashare.io');
    const password = config.get<string>('DEMO_PASSWORD', 'Demo1234');

    const existing = await users.findByEmail(email);
    if (existing) {
      // eslint-disable-next-line no-console
      console.log(`Compte de démonstration déjà présent : ${email}`);
    } else {
      const passwordHash = await bcrypt.hash(password, 10);
      await users.create(email, passwordHash);
      // eslint-disable-next-line no-console
      console.log(`Compte de démonstration créé : ${email} / ${password}`);
    }
  } finally {
    await app.close();
  }
}

void run();
