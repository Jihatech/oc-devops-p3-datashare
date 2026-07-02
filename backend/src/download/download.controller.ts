import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { createReadStream } from 'fs';
import { DownloadService } from './download.service';
import { DownloadPasswordDto } from './dto/download-password.dto';

@ApiTags('download')
@Throttle({ default: { limit: 60, ttl: 60_000 } })
@Controller('download')
export class DownloadController {
  constructor(private readonly download: DownloadService) {}

  @Get(':token/info')
  @ApiOperation({ summary: 'Métadonnées publiques du fichier (US02)' })
  @ApiResponse({ status: 200, description: 'Métadonnées (nom, type, taille, expiration, protégé).' })
  @ApiResponse({ status: 404, description: 'Lien invalide.' })
  @ApiResponse({ status: 410, description: 'Lien expiré.' })
  getInfo(@Param('token') token: string) {
    return this.download.getInfo(token);
  }

  @Post(':token')
  @ApiOperation({ summary: 'Télécharger le fichier (mot de passe en POST, jamais en query)' })
  @ApiResponse({ status: 200, description: 'Flux du fichier.' })
  @ApiResponse({ status: 401, description: 'Mot de passe manquant ou incorrect.' })
  @ApiResponse({ status: 404, description: 'Lien invalide.' })
  @ApiResponse({ status: 410, description: 'Lien expiré.' })
  async fetch(
    @Param('token') token: string,
    @Body() dto: DownloadPasswordDto,
    @Res() res: Response,
  ) {
    const { file, path } = await this.download.resolveForDownload(
      token,
      dto.password,
    );
    const safeName = file.originalName.replace(/["\r\n]/g, '');
    res.status(200);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    res.setHeader('Content-Length', String(file.size));
    createReadStream(path).pipe(res);
  }
}
