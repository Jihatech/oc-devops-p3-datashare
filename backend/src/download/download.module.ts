import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileEntity } from '../files/file.entity';
import { DownloadService } from './download.service';
import { DownloadController } from './download.controller';

@Module({
  imports: [TypeOrmModule.forFeature([FileEntity])],
  providers: [DownloadService],
  controllers: [DownloadController],
})
export class DownloadModule {}
