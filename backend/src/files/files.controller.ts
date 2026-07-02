import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../auth/current-user.decorator';
import { FilesService } from './files.service';
import { UploadOptionsDto } from './dto/upload-options.dto';
import { multerOptions } from './multer.config';

@ApiTags('files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file', multerOptions))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Déposer un fichier (US01) — génère un lien unique' })
  @ApiResponse({ status: 201, description: 'Fichier déposé, lien généré.' })
  @ApiResponse({ status: 400, description: 'Fichier absent / extension interdite / options invalides.' })
  @ApiResponse({ status: 401, description: 'Non authentifié.' })
  @ApiResponse({ status: 413, description: 'Fichier trop volumineux (> 1 Go).' })
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
    @Body() options: UploadOptionsDto,
  ) {
    if (!file) {
      throw new BadRequestException('Aucun fichier fourni.');
    }
    return this.files.createFromUpload(user.userId, file, options);
  }

  @Get()
  @ApiOperation({ summary: "Historique des fichiers de l'utilisateur (US05)" })
  @ApiResponse({ status: 200, description: 'Liste des fichiers (état valide/expiré).' })
  list(
    @CurrentUser() user: AuthUser,
    @Query('includeExpired') includeExpired?: string,
  ) {
    return this.files.listForUser(user.userId, includeExpired === 'true');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprimer un de ses fichiers (US06) — irréversible' })
  @ApiResponse({ status: 204, description: 'Fichier supprimé.' })
  @ApiResponse({ status: 404, description: 'Fichier introuvable (ou non possédé).' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.files.remove(user.userId, id);
  }
}
