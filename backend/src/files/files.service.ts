import {
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { existsSync, promises as fsp } from 'fs';
import { join } from 'path';
import { MoreThan, Repository } from 'typeorm';
import { generateDownloadToken } from '../common/file-rules';
import { FileEntity } from './file.entity';
import { UploadOptionsDto } from './dto/upload-options.dto';
import { resolveUploadDir } from './multer.config';

export interface FileView {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
  expiresAt: Date;
  expired: boolean;
  hasPassword: boolean;
  downloadCount: number;
  token: string;
  link: string;
}

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(FileEntity)
    private readonly repo: Repository<FileEntity>,
    private readonly config: ConfigService,
  ) {}

  async createFromUpload(
    userId: string,
    file: Express.Multer.File,
    options: UploadOptionsDto,
  ): Promise<FileView> {
    // Backstop de taille (au cas où la limite Multer serait contournée).
    const maxSize = Number(this.config.get('MAX_FILE_SIZE', 1_073_741_824));
    if (file.size > maxSize) {
      await this.safeUnlink(file.filename);
      throw new PayloadTooLargeException('Fichier trop volumineux (max 1 Go).');
    }

    const defaultDays = Number(this.config.get('DEFAULT_EXPIRY_DAYS', 7));
    const expiryDays = options.expiryDays ?? defaultDays;
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

    const passwordHash = options.password
      ? await bcrypt.hash(options.password, 10)
      : null;

    const entity = this.repo.create({
      originalName: file.originalname,
      storedName: file.filename,
      mimeType: file.mimetype || 'application/octet-stream',
      size: file.size,
      token: generateDownloadToken(),
      passwordHash,
      expiresAt,
      ownerId: userId,
    });
    const saved = await this.repo.save(entity);
    return this.toView(saved);
  }

  async listForUser(userId: string, includeExpired: boolean): Promise<FileView[]> {
    const where = includeExpired
      ? { ownerId: userId }
      : { ownerId: userId, expiresAt: MoreThan(new Date()) };
    const files = await this.repo.find({
      where,
      order: { createdAt: 'DESC' },
    });
    return files.map((f) => this.toView(f));
  }

  async remove(userId: string, id: string): Promise<void> {
    const file = await this.repo.findOne({ where: { id, ownerId: userId } });
    if (!file) {
      // 404 même si le fichier existe mais appartient à un autre utilisateur (isolation).
      throw new NotFoundException('Fichier introuvable.');
    }
    await this.safeUnlink(file.storedName);
    await this.repo.remove(file);
  }

  private async safeUnlink(storedName: string): Promise<void> {
    const path = join(resolveUploadDir(), storedName);
    if (existsSync(path)) {
      await fsp.unlink(path).catch(() => undefined);
    }
  }

  private toView(file: FileEntity): FileView {
    const base =
      this.config.get<string>('PUBLIC_BASE_URL') ||
      this.config.get<string>('FRONTEND_ORIGIN', 'http://localhost:5173');
    return {
      id: file.id,
      originalName: file.originalName,
      mimeType: file.mimeType,
      size: Number(file.size),
      createdAt: file.createdAt,
      expiresAt: file.expiresAt,
      expired: file.expiresAt.getTime() < Date.now(),
      hasPassword: !!file.passwordHash,
      downloadCount: file.downloadCount,
      token: file.token,
      link: `${base}/d/${file.token}`,
    };
  }
}
