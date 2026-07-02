import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

/** Champs texte accompagnant l'upload (multipart). */
export class UploadOptionsDto {
  @ApiPropertyOptional({
    minimum: 1,
    maximum: 7,
    default: 7,
    description: "Durée de validité du lien en jours (1 à 7, défaut 7).",
  })
  @Transform(({ value }) => (value === '' || value == null ? undefined : value))
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "La durée d'expiration doit être un nombre entier de jours." })
  @Min(1, { message: "L'expiration minimale est de 1 jour." })
  @Max(7, { message: "L'expiration maximale est de 7 jours." })
  expiryDays?: number;

  @ApiPropertyOptional({
    minLength: 6,
    description: 'Mot de passe optionnel de protection (min. 6 caractères).',
  })
  @Transform(({ value }) => (value === '' || value == null ? undefined : value))
  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Le mot de passe doit contenir au moins 6 caractères.' })
  password?: string;
}
