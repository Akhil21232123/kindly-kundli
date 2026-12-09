#!/usr/bin/env bash
# Idempotent: starts local Postgres (5433), astro service (8000) and Next dev (3000) if they're down.
R=$(cd "$(dirname "$0")/.." && pwd)
/usr/lib/postgresql/16/bin/pg_isready -h /tmp -p 5433 >/dev/null 2>&1 || su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /tmp/pg -l /tmp/pg/log -o '-p 5433 -k /tmp' start" >/dev/null 2>&1
curl -sf localhost:8000/health >/dev/null || (cd "$R/services/astro" && nohup python3 -m uvicorn app.main:app --port 8000 --reload > /tmp/astro.log 2>&1 &)
curl -s -o /dev/null localhost:3000/ || (cd "$R/apps/web" && nohup pnpm dev --port 3000 > /tmp/web.log 2>&1 &)
sleep 6
/usr/lib/postgresql/16/bin/pg_isready -h /tmp -p 5433; curl -s localhost:8000/health; echo; curl -s -o /dev/null -w "web %{http_code}\n" localhost:3000/
