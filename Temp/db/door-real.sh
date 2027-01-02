#!/usr/bin/env bash
# The door with accounts behind it, walked through against a THROWAWAY database with made-up people: the real sign-in server, the real
# storage and the repository's own schema and migrations, all started here and gone with the computer. Only on GitHub's computers
# (node scripts/fleet.cjs DOORDB --keep Temp/shots -- "bash Temp/db/door-real.sh").
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet: it starts a database server"; exit 1; }
W=/tmp/door-db; mkdir -p $W/supabase Temp/shots
cat > $W/supabase/config.toml <<'T'
project_id = "door"
[db.migrations]
enabled = false
[db.seed]
enabled = false
[analytics]
enabled = false
[auth]
site_url = "http://localhost:3390"
enable_anonymous_sign_ins = true
[auth.email]
enable_confirmations = false
T
npx supabase start --workdir $W -x studio,imgproxy,logflare,vector,edge-runtime,mailpit,realtime,supavisor > /tmp/start.log 2>&1 || { tail -30 /tmp/start.log | sed 's/eyJ[^ ]*/.../g'; exit 1; }
npx supabase status --workdir $W -o env > /tmp/sb.env 2> /dev/null
val() { grep "^$1=" /tmp/sb.env | cut -d= -f2- | tr -d '"'; }
export DOOR_DB; DOOR_DB=$(val DB_URL)
# Every statement that can run here does; what matters is held by the walk itself.
: > /tmp/errors
for f in supabase/schema.sql supabase/migrations/*.sql; do psql -X -q "$DOOR_DB" < "$f" > /dev/null 2> /tmp/e || true; grep "ERROR" /tmp/e | sed "s|^|$(basename "$f"): |" >> /tmp/errors || true; done
echo "statements that could not run here: $(wc -l < /tmp/errors)"; grep -iE "profile|handle_new|avatar|auth|guest" /tmp/errors | head -12 || true
psql -X -q -t -A "$DOOR_DB" -c "select 'handle_new_user ' || md5(replace(prosrc, chr(13), '')) from pg_proc where proname = 'handle_new_user'"
if [ "${NAME_CHANGE:-}" = "1" ]; then psql -X -q -v ON_ERROR_STOP=1 "$DOOR_DB" < supabase/pending/name_until_chosen.sql && echo "ok with the change of the name"; fi
psql -X -q "$DOOR_DB" -c "notify pgrst, 'reload schema'"
export NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY NEXT_PUBLIC_AUTH_BACKEND=supabase NEXT_FONT_GOOGLE_MOCKED_RESPONSES="$PWD/Temp/google-fonts.cjs"
NEXT_PUBLIC_SUPABASE_URL=$(val API_URL); NEXT_PUBLIC_SUPABASE_ANON_KEY=$(val ANON_KEY)
for s in FORUM PROFILE COMMS MUSIC MEDIA WATCH LORE; do export "NEXT_PUBLIC_${s}_DATA_SOURCE=supabase"; done
# (The site's picture loader knows the live storage's address, not this one's.)
sed -i "s|^    remotePatterns: \[|    dangerouslyAllowLocalIP: true,\n    remotePatterns: [\n      { protocol: 'http', hostname: '127.0.0.1', port: '54321', pathname: '/storage/v1/object/public/**' },|" next.config.*
grep -q "127.0.0.1" next.config.* || { echo "the picture loader was not told"; exit 1; }
node node_modules/next/dist/bin/next dev -p 3390 > Temp/shots/door-server.log 2>&1 & SERVER=$!
trap 'kill $SERVER 2> /dev/null || true' EXIT
for i in $(seq 1 90); do curl -sf -o /dev/null http://localhost:3390/m/disc && break; sleep 2; done
node scripts/drive-door.cjs --base http://localhost:3390 --try real --part real --theme dark
node scripts/drive-door.cjs --base http://localhost:3390 --try real --part lost --theme dark
