#!/usr/bin/env bash
# Runs every Menti Dünyaları test. Usage (from the repository root): bash tests/run-tests.sh
# Needs: pnpm install, Node 22, Playwright with Chromium (require('playwright') must work).
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="$ROOT/tests"; OUT="$T/out"; PORT="${PORT:-4190}"
mkdir -p "$OUT"
cd "$ROOT"

echo "== 1. typecheck and build"
pnpm run typecheck || exit 1
BASE_PATH=/ pnpm run build > "$OUT/build.log" 2>&1 || { cat "$OUT/build.log"; exit 1; }

echo "== 2. logic tests"
for f in "$T"/model/*.test.ts; do
  node_modules/.bin/esbuild "$f" --bundle --platform=node --format=cjs --outfile="$OUT/$(basename "$f" .ts).cjs" --log-level=error
done
(cd "$OUT" && node --test ./*.test.cjs 2>&1 | grep -E '^not ok|^# (tests|pass|fail)')

echo "== 3. browser tests (game served on port $PORT)"
node "$T/browser/pages-server.cjs" "$ROOT/dist" "$PORT" / > "$OUT/serve.log" 2>&1 &
SERVER=$!
cp "$ROOT/dist/index.html" "$ROOT/dist/404.html"
sleep 1
node "$T/browser/oyun1-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun1-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun1-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun1-test.log"
echo "oyun1-test: $(grep -c '^PASS' "$OUT/oyun1-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun1-test.log") fail"
node "$T/browser/oyun3-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun3-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun3-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun3-test.log"
echo "oyun3-test: $(grep -c '^PASS' "$OUT/oyun3-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun3-test.log") fail"
node "$T/browser/oyun4-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun4-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun4-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun4-test.log"
echo "oyun4-test: $(grep -c '^PASS' "$OUT/oyun4-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun4-test.log") fail"
node "$T/browser/oyun5-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun5-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun5-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun5-test.log"
echo "oyun5-test: $(grep -c '^PASS' "$OUT/oyun5-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun5-test.log") fail"
node "$T/browser/oyun6-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun6-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun6-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun6-test.log"
echo "oyun6-test: $(grep -c '^PASS' "$OUT/oyun6-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun6-test.log") fail"
node "$T/browser/oyun7-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun7-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun7-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun7-test.log"
echo "oyun7-test: $(grep -c '^PASS' "$OUT/oyun7-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun7-test.log") fail"
node "$T/browser/oyun8-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun8-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun8-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun8-test.log"
echo "oyun8-test: $(grep -c '^PASS' "$OUT/oyun8-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun8-test.log") fail"
node "$T/browser/oyun9-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun9-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun9-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun9-test.log"
echo "oyun9-test: $(grep -c '^PASS' "$OUT/oyun9-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun9-test.log") fail"
node "$T/browser/oyun10-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun10-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun10-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun10-test.log"
echo "oyun10-test: $(grep -c '^PASS' "$OUT/oyun10-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun10-test.log") fail"
node "$T/browser/oyun11-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun11-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun11-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun11-test.log"
echo "oyun11-test: $(grep -c '^PASS' "$OUT/oyun11-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun11-test.log") fail"
node "$T/browser/oyun12-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun12-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun12-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun12-test.log"
echo "oyun12-test: $(grep -c '^PASS' "$OUT/oyun12-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun12-test.log") fail"
node "$T/browser/oyun13-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun13-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun13-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun13-test.log"
echo "oyun13-test: $(grep -c '^PASS' "$OUT/oyun13-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun13-test.log") fail"
node "$T/browser/oyun14-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun14-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun14-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun14-test.log"
echo "oyun14-test: $(grep -c '^PASS' "$OUT/oyun14-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun14-test.log") fail"
node "$T/browser/oyun15-test.cjs" "http://127.0.0.1:$PORT/" > "$OUT/oyun15-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/oyun15-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/oyun15-test.log"
echo "oyun15-test: $(grep -c '^PASS' "$OUT/oyun15-test.log") pass, $(grep -c '^FAIL' "$OUT/oyun15-test.log") fail"
{ kill "$SERVER"; wait "$SERVER"; } 2>/dev/null

echo "== 4. website test: built like the GitHub Pages workflow (/menti-dunyalari/)"
BASE_PATH=/menti-dunyalari/ pnpm run build --outDir "$OUT/pages" --emptyOutDir > "$OUT/pages-build.log" 2>&1 || { cat "$OUT/pages-build.log"; exit 1; }
cp "$OUT/pages/index.html" "$OUT/pages/404.html"
node "$T/browser/pages-server.cjs" "$OUT/pages" "$((PORT + 10))" /menti-dunyalari/ > "$OUT/pages-server.log" 2>&1 &
SERVER=$!
sleep 1
node "$T/browser/pages-test.cjs" "http://127.0.0.1:$((PORT + 10))/menti-dunyalari/" > "$OUT/pages-test.log" 2>&1 || grep -qE "^[0-9]+ pass, [0-9]+ fail$" "$OUT/pages-test.log" || echo "FAIL the test stopped early (see the log)" >> "$OUT/pages-test.log"
echo "pages-test: $(grep -c '^PASS' "$OUT/pages-test.log") pass, $(grep -c '^FAIL' "$OUT/pages-test.log") fail"
{ kill "$SERVER"; wait "$SERVER"; } 2>/dev/null
grep -h '^FAIL' "$OUT"/*-test.log
exit 0
