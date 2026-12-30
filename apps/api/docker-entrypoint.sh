#!/bin/sh
set -e

echo "Syncing PostgreSQL schema..."
npx prisma db push --schema=prisma/schema.postgresql.prisma --skip-generate

echo "Seeding 300-room baseline (skipped automatically if already seeded)..."
npx tsx prisma/seed.ts

echo "Starting Aurelia Hotel OS API on port ${PORT:-4100}..."
exec node dist/src/main.js
