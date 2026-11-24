#!/bin/sh
# Create the read-only database role used by the AI Business Assistant (NFR-02).
#
# This runs once, when Postgres initialises an empty data directory, which is
# before any table exists. So it only creates the login role and strips its
# default privileges. The SELECT grants on the three allowed views are applied
# by Alembic migration 0002, after the tables and views exist.
#
# The role gets no table privileges here and none later: migration 0002 grants
# SELECT on v_sales_flat, v_stock_current and v_stock_movements only. It can
# never read the users table or any base table.
#
# POSIX sh, not bash: the postgres:16-alpine image has no bash, so neither a
# bash shebang nor "set -o pipefail" would work here.
set -eu

if [ -z "${AI_DB_PASSWORD:-}" ]; then
  echo "01-ai-role.sh: AI_DB_PASSWORD is not set, skipping AI role creation." >&2
  echo "01-ai-role.sh: the AI assistant will not work until the role exists." >&2
  exit 0
fi

# ai_password and dbname are passed as psql variables. POSTGRES_DB is a shell
# variable, so it has to be handed over explicitly to be usable as :"dbname".
psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname "$POSTGRES_DB" \
     -v ai_password="$AI_DB_PASSWORD" \
     -v dbname="$POSTGRES_DB" <<'SQL'
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'umkm_ai') THEN
    CREATE ROLE umkm_ai LOGIN;
  END IF;
END
$$;

-- Set the password separately so the value arrives as a psql variable rather
-- than being interpolated into the DO block body.
ALTER ROLE umkm_ai WITH PASSWORD :'ai_password';

-- The role may connect and look inside the public schema, nothing more.
GRANT CONNECT ON DATABASE :"dbname" TO umkm_ai;
GRANT USAGE ON SCHEMA public TO umkm_ai;

-- Take away everything that is granted by default. A read-only query role
-- should hold no CREATE right and no privilege on existing objects.
REVOKE CREATE ON SCHEMA public FROM umkm_ai;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM umkm_ai;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM umkm_ai;

-- Future tables must not become readable just because they were created later.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM umkm_ai;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM umkm_ai;
SQL

echo "01-ai-role.sh: role umkm_ai created with no table privileges."
