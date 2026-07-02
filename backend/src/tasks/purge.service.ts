import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { existsSync, promises as fsp } from 'fs';
import { join } from 'path';
import { LessThan, Repository } from 'typeorm';
import { FileEntity } from '../files/file.entity';
import { resolveUploadDir } from '../files/multer.config';

/** US10 — purge automatique quotidienne des fichiers expirés. */
@Injectable()
export class PurgeService {
  private readonly logger = new Logger('Purge');

  constructor(
    @InjectRepository(FileEntity)
    private readonly repo: Repository<FileEntity>,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async handleDailyPurge(): Promise<void> {
    const count = await this.purgeExpired();
    this.logger.log(`Purge quotidienne : ${count} fichier(s) expiré(s) supprimé(s).`);
  }

  /** Supprime physiquement les fichiers expirés + leurs métadonnées. Renvoie le nombre purgé. */
  async purgeExpired(now: Date = new Date()): Promise<number> {
    const expired = await this.repo.find({ where: { expiresAt: LessThan(now) } });
    for (const file of expired) {
      const path = join(resolveUploadDir(), file.storedName);
      if (existsSync(path)) {
        await fsp.unlink(path).catch(() => undefined);
      }
    }
    if (expired.length > 0) {
      await this.repo.remove(expired);
    }
    return expired.length;
  }
}
