# The page built for the laptop to ride (laptop-ride.cjs), ridden once here in small to see that it goes: bash Temp/suns-live/pack.sh      (GitHub)
set -e
cd "$(dirname "$0")/../.."
source Temp/suns-live/hooks.sh
bash Temp/every-speck/build.sh
git -c user.name=drive -c user.email=drive@localhost commit -qam "a copy for the ride"
node Temp/gas-way/built.cjs ../page HEAD | tail -3
mkdir -p Temp/suns-live/out; cp Temp/suns-live/beats.cjs scripts/browser.cjs ../page/
(cd ../page && NEXT_PUBLIC_AUTH_BACKEND=mock node node_modules/next/dist/bin/next start -p 3393 > site.log 2>&1 & echo $! > ../site.pid); for i in $(seq 40); do curl -sf http://localhost:3393/forum > /dev/null && break; sleep 1; done
node ../page/beats.cjs --base http://localhost:3393 --window 960x540 --rounds 1 --rest 5 --turn 4 --settle 6 --soft | tee Temp/suns-live/out/once.txt
grep -q "^BEATS .* suns" Temp/suns-live/out/once.txt
(cd ../page && tar -czhf "$OLDPWD/Temp/suns-live/out/page.tgz" --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts beats.cjs browser.cjs); ls -l Temp/suns-live/out/page.tgz
