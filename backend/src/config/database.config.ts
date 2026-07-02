import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { FileEntity } from '../files/file.entity';

/**
 * Construit les options TypeORM selon l'environnement.
 * - dev/prod : PostgreSQL
 * - tests    : sqljs (SQLite en mémoire, 100% JS, aucune dépendance native)
 * `synchronize: true` est acceptable pour ce MVP (pas de migrations).
 */
export function buildTypeOrmOptions(config: ConfigService): TypeOrmModuleOptions {
  const driver = config.get<string>('DB_DRIVER', 'postgres');
  const entities = [User, FileEntity];

  if (driver === 'sqljs') {
    return { type: 'sqljs', autoSave: false, entities, synchronize: true, logging: false };
  }

  return {
    type: 'postgres',
    host: config.get<string>('DB_HOST', 'localhost'),
    port: parseInt(config.get<string>('DB_PORT', '5432'), 10),
    username: config.get<string>('DB_USER', 'datashare'),
    password: config.get<string>('DB_PASSWORD', 'datashare'),
    database: config.get<string>('DB_NAME', 'datashare'),
    entities,
    synchronize: true,
    logging: false,
  };
}
