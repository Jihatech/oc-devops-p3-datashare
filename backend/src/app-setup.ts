import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

/**
 * Configuration commune de l'application (utilisée par le bootstrap ET les tests e2e)
 * pour garantir un comportement identique : préfixe /api, sécurité, validation, erreurs.
 */
export function configureApp(app: INestApplication, frontendOrigin: string): void {
  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableCors({ origin: frontendOrigin, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
}
