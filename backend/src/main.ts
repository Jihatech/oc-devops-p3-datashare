import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApp } from './app-setup';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  configureApp(app, config.get<string>('FRONTEND_ORIGIN', 'http://localhost:5173'));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('DataShare API')
    .setDescription('API de transfert sécurisé de fichiers (DataShare).')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = config.get<number>('PORT', 3001);
  await app.listen(port);
  Logger.log(`DataShare API démarrée sur http://localhost:${port}/api`, 'Bootstrap');
  Logger.log(`Swagger disponible sur http://localhost:${port}/api/docs`, 'Bootstrap');
}

void bootstrap();
