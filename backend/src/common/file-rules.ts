import { randomBytes } from 'crypto';

/** Extensions interdites (validées côté client ET serveur). */
export const FORBIDDEN_EXTENSIONS = [
  '.exe',
  '.bat',
  '.cmd',
  '.msi',
  '.dll',
  '.sh',
  '.ps1',
];

export function hasForbiddenExtension(filename: string): boolean {
  const lower = (filename || '').toLowerCase();
  return FORBIDDEN_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Génère un token de téléchargement non prédictible.
 * 32 octets = 256 bits d'entropie (≥ 128 bits requis), encodé en base64url.
 */
export function generateDownloadToken(): string {
  return randomBytes(32).toString('base64url');
}
