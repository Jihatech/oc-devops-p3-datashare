import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileEntity } from '../files/file.entity';
import { PurgeService } from './purge.service';

@Module({
  imports: [TypeOrmModule.forFeature([FileEntity])],
  providers: [PurgeService],
  exports: [PurgeService],
})
export class TasksModule {}
