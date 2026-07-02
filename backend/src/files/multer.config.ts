import { BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { isAbsolute, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { hasForbiddenExtension } from '../common/file-rules';

/** Dossier de stockage absolu (créé si absent). */
export function resolveUploadDir(): string {
  const dir = process.env.UPLOAD_DIR || 'uploads';
  const abs = isAbsolute(dir) ? dir : join(process.cwd(), dir);
  if (!existsSync(abs)) {
    mkdirSync(abs, { recursive: true });
  }
  return abs;
}

/** Options Multer : stockage disque, nom UUID (jamais le nom client), taille max, extensions interdites. */
export const multerOptions = {
  storage: diskStorage({
    destination: (_req, _file, cb) => cb(null, resolveUploadDir()),
    filename: (_req, _file, cb) => cb(null, uuidv4()),
  }),
  limits: {
    fileSize: Number(process.env.MAX_FILE_SIZE || 1_073_741_824), // 1 Go
  },
  fileFilter: (
    _req: unknown,
    file: { originalname: string },
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (hasForbiddenExtension(file.originalname)) {
      return cb(
        new BadRequestException(
          "Ce type de fichier n'est pas autorisé (extensions interdites : .exe .bat .cmd .msi .dll .sh .ps1).",
        ),
        false,
      );
    }
    cb(null, true);
  },
};
