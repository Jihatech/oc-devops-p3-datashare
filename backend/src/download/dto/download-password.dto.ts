import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/** Mot de passe transmis en POST (jamais en query string). */
export class DownloadPasswordDto {
  @ApiPropertyOptional({ description: 'Mot de passe si le fichier est protégé.' })
  @IsOptional()
  @IsString()
  password?: string;
}
