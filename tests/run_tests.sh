#!/usr/bin/env bash
# يشغّل الخادم الحقيقي ببيانات مؤقتة، ثم الاختبارات، ثم يعيد تشغيله ليتحقق من استمرارية الطلبات
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"; PORT="${PORT:-5055}"
export ASPNETCORE_URLS="http://127.0.0.1:$PORT" Store__DataDir="$T/data" DAI_ADMIN_KEY="test-admin-key-123456"
export RateLimits__OrdersPerMinute=1000 RateLimits__QuotePerMinute=100000 RateLimits__AdminPerMinute=100000
export ASPNETCORE_ENVIRONMENT=Production Store__CatalogPath="$T/catalog.json" Store__SiteUrl="http://localhost:5000"

# كتالوج الاختبار = الكتالوج الحقيقي + منتج بمخزون 3 (id 98) + منتج بسعر مصري خاص (id 99)
python3 - "$ROOT" "$T/catalog.json" <<'PY'
import json, sys, copy
cat = json.load(open(sys.argv[1] + "/src/DaiStore.Api/Data/products.json", encoding="utf-8"))
a = copy.deepcopy(cat[0]); a.update(id=98, slug="stock-limited", stock=3, featured=False)
b = copy.deepcopy(cat[0]); b.update(id=99, slug="egypt-priced", prices={"EG": 777}, featured=False)
json.dump(cat + [a, b], open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
PY

dotnet build "$ROOT/src/DaiStore.Api" -c Release -v q --nologo | tail -2
start() {
  (cd "$ROOT/src/DaiStore.Api" && exec dotnet bin/Release/net10.0/DaiStore.Api.dll >"$T/server.log" 2>&1) &
  echo $! >"$T/pid"
  for _ in $(seq 60); do curl -sf "http://127.0.0.1:$PORT/api/health" >/dev/null && return; sleep .25; done
  cat "$T/server.log"; exit 1
}
stop() { kill "$(cat "$T/pid")" 2>/dev/null || true; wait 2>/dev/null || true; sleep .5; }
trap stop EXIT
start; python3 "$ROOT/tests/api_test.py" "http://127.0.0.1:$PORT" phase1
stop; start; python3 "$ROOT/tests/api_test.py" "http://127.0.0.1:$PORT" phase2
# تحقق من حد المعدل بخادم ثالث بحد منخفض
stop; export RateLimits__OrdersPerMinute=3; start; python3 "$ROOT/tests/api_test.py" "http://127.0.0.1:$PORT" phase3
echo "كل اختبارات الخادم نجحت"
