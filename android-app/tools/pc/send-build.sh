#!/bin/sh
# Stage android-app/ on SERVER, send it to the gaming PC, run one build there (tools/pc/build.ps1).
#   sh android-app/tools/pc/send-build.sh <run> [target] [tasks] [--meta]
#   <run>    a name for this run (the PC keeps out\build-<run>.txt)
#   target   selftest (default) | local | live
#   tasks    Gradle tasks, in one quoted string (default "assembleDebug")
#   --meta   also rewrite gradle/verification-metadata.xml on the PC (only when a library is added on purpose)
# The staged copy goes to a folder OUTSIDE the repo ($ANDROID_STAGE, default a temp folder). The PC's gate (pc-step)
# waits for its turn by itself; exit 20 or 22 from the build's own second check (League, memory) means run again.
set -e
REPO=$(git rev-parse --show-toplevel)
STAGE=${ANDROID_STAGE:-${TMPDIR:-/tmp}/debaser-android-stage}
RUN="$1"; TARGET="${2:-selftest}"; TASKS="${3:-assembleDebug}"; META="$4"
[ -n "$RUN" ] || { echo "usage: send-build.sh <run> [target] [tasks] [--meta]"; exit 2; }
cd "$REPO"
rm -rf "$STAGE/staged"; mkdir -p "$STAGE"
node android-app/tools/stage.mjs "$STAGE/staged"
rm -f "$STAGE/src.tar"
tar -C "$STAGE/staged" -cf "$STAGE/src.tar" .
scp -q -o BatchMode=yes -o ConnectTimeout=8 "$STAGE/src.tar" "gaming-pc:G:/debaser-android/tmp/src.tar"
scp -q -o BatchMode=yes -o ConnectTimeout=8 "$REPO/android-app/tools/pc/build.ps1" "gaming-pc:G:/debaser-android/tools/build.ps1"
EXTRA=""
[ "$META" = "--meta" ] && EXTRA="-WriteMetadata"
# Through the coordinator's shared gate on the PC (2026-12-01 18:11Z): pc-step waits for a free slot of the lane's
# three and never starts during a League match; group ANDROID, kind gradle (a 4 GB step). It exits with the build's
# own code (2 = refused by the gate, 130 = stopped). Started from this card's own folder, as the gate asks.
ssh -o BatchMode=yes -o ConnectTimeout=8 gaming-pc "cd /d G:\\debaser-android && node G:\\debaser-worker\\pc-step.cjs ANDROID --kind gradle -- powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File G:\\debaser-android\\tools\\build.ps1 -Run $RUN -Target $TARGET -Tasks \"$TASKS\" $EXTRA -UnderPcStep"
