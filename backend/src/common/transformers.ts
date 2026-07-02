import { ValueTransformer } from 'typeorm';

/**
 * Stocke les dates sous forme d'epoch millis (bigint) — identique sur PostgreSQL et SQLite,
 * évite les divergences de dialecte sur les types date/timestamp.
 */
export const epochDateTransformer: ValueTransformer = {
  to: (value?: Date | null): number | null =>
    value instanceof Date ? value.getTime() : (value ?? null),
  from: (value?: string | number | null): Date | null =>
    value == null ? null : new Date(Number(value)),
};

/** Normalise un bigint (renvoyé en string par le driver pg) vers un number JS. */
export const bigintNumberTransformer: ValueTransformer = {
  to: (value?: number | null) => value ?? null,
  from: (value?: string | number | null): number | null =>
    value == null ? null : Number(value),
};
