import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import {
  bigintNumberTransformer,
  epochDateTransformer,
} from '../common/transformers';

@Entity('files')
export class FileEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Nom d'origine côté client (affiché, jamais utilisé sur le disque). */
  @Column()
  originalName: string;

  /** Nom aléatoire (UUID) réellement stocké sur le disque. */
  @Column()
  storedName: string;

  @Column()
  mimeType: string;

  @Column({ type: 'bigint', transformer: bigintNumberTransformer })
  size: number;

  /** Token de téléchargement non prédictible (≥ 128 bits). */
  @Index({ unique: true })
  @Column()
  token: string;

  /** Hash bcrypt du mot de passe optionnel de protection (null si aucun). */
  @Column({ type: 'varchar', nullable: true })
  passwordHash: string | null;

  /** Date d'expiration (stockée en epoch millis, cross-DB). */
  @Column({ type: 'bigint', transformer: epochDateTransformer })
  expiresAt: Date;

  @Column({ type: 'int', default: 0 })
  downloadCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @Index()
  @Column()
  ownerId: string;

  @ManyToOne(() => User, (user) => user.files, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;
}
