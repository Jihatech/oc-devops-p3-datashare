import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';

export interface AuthResult {
  accessToken: string;
  user: { id: string; email: string };
}

// Hash bcrypt "factice" utilisé quand l'e-mail est inconnu, pour égaliser le temps
// de réponse et éviter toute fuite d'information par timing (anti-énumération).
const DUMMY_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8V8dQ0v0dQ0v0dQ0v0dQ0v0dQ0v0d';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string): Promise<AuthResult> {
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictException(
        'Un compte existe déjà avec cette adresse e-mail.',
      );
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.users.create(email, passwordHash);
    return this.buildResult(user);
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const user = await this.users.findByEmail(email);
    const hash = user ? user.passwordHash : DUMMY_HASH;
    const passwordMatches = await bcrypt.compare(password, hash);

    if (!user || !passwordMatches) {
      // Message identique quel que soit le champ erroné (anti-énumération).
      throw new UnauthorizedException('Identifiants invalides.');
    }
    return this.buildResult(user);
  }

  private buildResult(user: User): AuthResult {
    const payload = { sub: user.id, email: user.email };
    return {
      accessToken: this.jwt.sign(payload),
      user: { id: user.id, email: user.email },
    };
  }
}
