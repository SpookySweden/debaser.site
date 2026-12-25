# bash Temp/NEAR-WAYS/crowd9.sh <branch, main> <crowd9's own words...>
set -e
H=$(git rev-parse HEAD); git fetch -q --depth 1 origin $1; shift; git checkout -q -f FETCH_HEAD; echo "ON $(git rev-parse --short=9 HEAD)"; git checkout -q $H -- Temp/NEAR-WAYS; node Temp/NEAR-WAYS/crowd9.cjs "$@"
