import {
  GoneException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { existsSync } from 'fs';
import { join } from 'path';
import { Repository } from 'typeorm';
import { FileEntity } from '../files/file.entity';
import { resolveUploadDir } from '../files/multer.config';

export interface PublicFileInfo {
  originalName: string;
  mimeType: string;
  size: number;
  expiresAt: Date;
  hasPassword: boolean;
}

@Injectable()
export class DownloadService {
  constructor(
    @InjectRepository(FileEntity)
    private readonly repo: Repository<FileEntity>,
  ) {}

  /** Métadonnées publiques avant téléchargement (US02). */
  async getInfo(token: string): Promise<PublicFileInfo> {
    const file = await this.findValid(token);
    return {
      originalName: file.originalName,
      mimeType: file.mimeType,
      size: Number(file.size),
      expiresAt: file.expiresAt,
      hasPassword: !!file.passwordHash,
    };
  }

  /** Vérifie le mot de passe, incrémente le compteur et renvoie le chemin disque. */
  async resolveForDownload(
    token: string,
    password?: string,
  ): Promise<{ file: FileEntity; path: string }> {
    const file = await this.findValid(token);

    if (file.passwordHash) {
      const ok = password
        ? await bcrypt.compare(password, file.passwordHash)
        : false;
      if (!ok) {
        throw new UnauthorizedException('Mot de passe incorrect.');
      }
    }

    const path = join(resolveUploadDir(), file.storedName);
    if (!existsSync(path)) {
      throw new NotFoundException('Fichier introuvable.');
    }

    file.downloadCount += 1;
    await this.repo.save(file);

    return { file, path };
  }

  /** Récupère un fichier existant et non expiré, sinon 404 / 410. */
  private async findValid(token: string): Promise<FileEntity> {
    const file = await this.repo.findOne({ where: { token } });
    if (!file) {
      throw new NotFoundException('Lien de téléchargement invalide.');
    }
    if (file.expiresAt.getTime() < Date.now()) {
      throw new GoneException('Ce lien de téléchargement a expiré.');
    }
    return file;
  }
}
