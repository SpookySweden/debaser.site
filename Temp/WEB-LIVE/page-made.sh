# The page built at GitHub for another computer to ride (ride-laptop.cjs), and looked at once there: bash Temp/WEB-LIVE/page-made.sh
set -e
cd "$(dirname "$0")/../.."; R=0; bash Temp/WEB-LIVE/page.sh --by compute --built --only open,rest,size,door || R=$?
mkdir -p Temp/shots; tar -czhf Temp/shots/next.tgz --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts; ls -l Temp/shots/next.tgz; exit $R
