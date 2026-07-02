-- Initialisation de la base DataShare (PostgreSQL 16)
-- Crée le rôle applicatif et la base. Idempotent : peut être rejoué sans erreur.
-- Usage manuel (hors Docker) : psql -U postgres -f scripts/init-db.sql
-- (Avec docker-compose, le rôle et la base sont créés automatiquement via les variables d'environnement.)

DO
$$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'datashare') THEN
      CREATE ROLE datashare LOGIN PASSWORD 'datashare';
   END IF;
END
$$;

SELECT 'CREATE DATABASE datashare OWNER datashare'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'datashare')\gexec

GRANT ALL PRIVILEGES ON DATABASE datashare TO datashare;
