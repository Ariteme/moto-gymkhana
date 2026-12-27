#!/bin/bash
# Checks access rules on a throwaway local Postgres in Docker. Never touches Supabase.
set -euo pipefail
cd "$(dirname "$0")/../.."
id=$(docker run -d --rm -e POSTGRES_PASSWORD=local postgres:17-alpine)
trap 'docker stop -t 1 "$id" >/dev/null' EXIT
# -h: the first start of the image listens on the socket only
for _ in $(seq 1 60); do docker exec "$id" pg_isready -q -h 127.0.0.1 -U postgres && break; sleep 0.5; done
cat tests/db/schema.sql \
  supabase/migrations/20261227230000_rider_accounts.sql \
  supabase/migrations/20261227231000_require_sign_in_to_submit.sql \
  supabase/migrations/20261227240000_base_figures.sql \
  tests/db/access.sql |
  docker exec -i "$id" psql -U postgres -v ON_ERROR_STOP=1 -qAt 2>&1 | sed '/^$/d;s/^.*NOTICE:  //'
echo "All access checks passed"
