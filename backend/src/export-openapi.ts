import 'reflect-metadata';
// Utilise la base en mémoire (sqljs) : aucun PostgreSQL requis pour exporter le schéma.
process.env.DB_DRIVER = 'sqljs';

import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';

/** Génère docs/openapi.json sans démarrer le serveur. */
async function run(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix('api');

  const config = new DocumentBuilder()
    .setTitle('DataShare API')
    .setDescription('API de transfert sécurisé de fichiers (DataShare).')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);

  const outDir = join(process.cwd(), '..', 'docs');
  mkdirSync(outDir, { recursive: true });
  const outFile = join(outDir, 'openapi.json');
  writeFileSync(outFile, JSON.stringify(document, null, 2));

  // eslint-disable-next-line no-console
  console.log(`OpenAPI exporté : ${outFile}`);
  await app.close();
}

void run();
