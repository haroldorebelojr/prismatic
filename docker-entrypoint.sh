#!/bin/sh
set -e
npx tsx scripts/migrate.ts
if [ "$SEED_DEMO" = "true" ]; then
  npx tsx scripts/seed.ts
else
  npx tsx scripts/seed.ts --sem-demo
fi
exec npx next start
