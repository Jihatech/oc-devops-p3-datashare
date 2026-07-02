import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'demo@datashare.io' })
  @IsEmail({}, { message: "L'adresse e-mail n'est pas valide." })
  email: string;

  // Volontairement pas de contrainte de longueur : le message d'erreur d'authentification
  // doit être identique quel que soit le champ erroné (anti-énumération).
  @ApiProperty({ example: 'Demo1234' })
  @IsString()
  @IsNotEmpty({ message: 'Le mot de passe est requis.' })
  password: string;
}
