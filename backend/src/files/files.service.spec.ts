import { PayloadTooLargeException } from '@nestjs/common';
import { FilesService } from './files.service';

/** Test unitaire ciblé : garde-fou de taille (413) sans upload réel de 1 Go. */
describe('FilesService (unité)', () => {
  const makeService = (maxSize: number) => {
    const repo = {
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => ({ ...v, id: 'id', downloadCount: 0, createdAt: new Date() })),
    } as any;
    const config = { get: (key: string, def?: unknown) => (key === 'MAX_FILE_SIZE' ? maxSize : def) } as any;
    return new FilesService(repo, config);
  };

  it('rejette un fichier dépassant la taille maximale (PayloadTooLarge)', async () => {
    const service = makeService(10);
    const file = {
      originalname: 'big.bin',
      filename: 'stored-uuid',
      size: 100,
      mimetype: 'application/octet-stream',
    } as Express.Multer.File;

    await expect(service.createFromUpload('user1', file, {})).rejects.toBeInstanceOf(
      PayloadTooLargeException,
    );
  });
});
