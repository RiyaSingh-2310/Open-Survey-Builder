#!/usr/bin/env bash
# READ-ONLY live API verification. Only GET/HEAD/OPTIONS requests; creates no rows, sends no credentials.
# Usage: live_api_verify.sh [API_BASE] [PUBLIC_CODE_OF_A_PUBLISHED_TEST_SURVEY]
# Exit code = number of FAILed checks. A result of "NOT NEW VERSION" means Railway is still on the old build.
B="${1:-https://api-production-ea2740da.up.railway.app}"
CODE="${2:-}"
ORIGIN="https://open-survey-builder.vercel.app"
fail=0
ok()   { printf 'PASS  %s\n' "$1"; }
bad()  { printf 'FAIL  %s\n' "$1"; fail=$((fail+1)); }
skip() { printf 'SKIP  %s\n' "$1"; }

H="$(curl -s -m 20 -D - -o /dev/null "$B/health")"
echo "$H" | head -1 | grep -q " 200" && ok "/health liveness 200" || bad "/health liveness"

# New-version fingerprint: headers added by the Phase 1-5 build.
for h in content-security-policy cross-origin-resource-policy permissions-policy strict-transport-security; do
  echo "$H" | grep -qi "^$h:" && ok "header present: $h" || bad "header missing: $h (NOT NEW VERSION?)"
done

R="$(curl -s -m 40 -w ' %{http_code}' "$B/health/ready")"
[ "${R##* }" = "200" ] && echo "$R" | grep -q '"database":"ok"' && ok "/health/ready 200 + database ok" || bad "/health/ready -> ${R##* } (404 = old build, 503 = DB down)"
R2="$(curl -s -m 40 -o /dev/null -w '%{http_code}' "$B/api/health/ready")"
[ "$R2" = "200" ] && ok "/api/health/ready 200 (Vercel-proxied path)" || bad "/api/health/ready -> $R2"

# CORS: allowed origin echoed, foreign origin not echoed.
A="$(curl -s -m 20 -D - -o /dev/null -X OPTIONS "$B/api/surveys" -H "Origin: $ORIGIN" -H 'Access-Control-Request-Method: GET' | tr -d '\r')"
echo "$A" | grep -qi "^access-control-allow-origin: $ORIGIN$" && ok "CORS allows $ORIGIN" || bad "CORS does not allow $ORIGIN"
E="$(curl -s -m 20 -D - -o /dev/null -X OPTIONS "$B/api/surveys" -H 'Origin: https://evil.example' -H 'Access-Control-Request-Method: GET' | tr -d '\r')"
echo "$E" | grep -qi "^access-control-allow-origin: https://evil.example" && bad "CORS reflects a foreign origin" || ok "CORS does not allow a foreign origin"

# Authentication: protected routes must refuse anonymous requests.
for p in /api/surveys /api/auth/profile /api/auth/2fa/status /api/surveys/folders; do
  c="$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$B$p")"
  [ "$c" = "401" ] && ok "anonymous $p -> 401" || bad "anonymous $p -> $c (expected 401)"
done

# Public survey payload sanitization (needs a published TEST survey public code).
if [ -n "$CODE" ]; then
  P="$(curl -s -m 20 "$B/api/surveys/public/$CODE")"
  for k in userId teamId notifications retention; do
    echo "$P" | grep -q "\"$k\"" && bad "public payload leaks \"$k\"" || ok "public payload has no \"$k\""
  done
else
  skip "public payload sanitization (pass a public code as arg 2)"
fi
echo "---- failed checks: $fail"
exit "$fail"
