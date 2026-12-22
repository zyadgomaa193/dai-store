#!/usr/bin/env bash
# يشغّل خادم C# الحقيقي ثم اختبارات الواجهة (jsdom) على 4 سيناريوهات
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; T="$(mktemp -d)"; PORT="${PORT:-5056}"
export ASPNETCORE_URLS="http://127.0.0.1:$PORT" Store__DataDir="$T/data" ASPNETCORE_ENVIRONMENT=Production
export RateLimits__OrdersPerMinute=1000 RateLimits__QuotePerMinute=100000 Store__SiteUrl="http://localhost:5000"
(cd "$ROOT/tests" && [ -d node_modules ] || npm install --silent)
dotnet build "$ROOT/src/DaiStore.Api" -c Release -v q --nologo | tail -1
(cd "$ROOT/src/DaiStore.Api" && exec dotnet bin/Release/net10.0/DaiStore.Api.dll >"$T/server.log" 2>&1) & PID=$!
trap 'kill $PID 2>/dev/null || true' EXIT
for _ in $(seq 60); do curl -sf "http://127.0.0.1:$PORT/api/health" >/dev/null && break; sleep .25; done
rc=0
for s in ar en legacy notfound; do BASE="http://127.0.0.1:$PORT" SCENARIO=$s node "$ROOT/tests/frontend_test.mjs" || rc=1; done
exit $rc
