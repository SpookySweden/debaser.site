#!/usr/bin/env bash
# A room's link while the sign-in never answers: a server of its own, on the real sign-in, at an address where nobody is. Only on GitHub's computers.
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet"; exit 1; }
export NEXT_PUBLIC_AUTH_BACKEND=supabase NEXT_PUBLIC_SUPABASE_URL=https://nobody.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=nobody NEXT_FONT_GOOGLE_MOCKED_RESPONSES="$PWD/Temp/google-fonts.cjs"
node node_modules/next/dist/bin/next dev -p 3391 > /tmp/server.log 2>&1 & SERVER=$!
trap 'kill $SERVER 2> /dev/null || true' EXIT
for i in $(seq 1 90); do curl -sf -o /dev/null http://localhost:3391/m/disc && break; sleep 2; done
node scripts/drive-room-link.cjs --silent --base http://localhost:3391
