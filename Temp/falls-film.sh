#!/usr/bin/env bash
# Films one galaxy that falls past the eye, with this commit's code and with main's (at GitHub only: it lays main's code over this copy).   bash Temp/falls-film.sh <universe> <zoom>
[ -n "$GITHUB_ACTIONS" ] || { echo "only at GitHub"; exit 2; }
C=Temp/check-omega-falls-past-the-eye.cjs; node $C --film Temp/shots/now "$1" "$2" | tee found.log; F=$(sed -n 's/^FOUND galaxy [0-9]*: //p' found.log); [ -n "$F" ] || exit 0
git fetch -q --depth 1 origin main && git checkout -q FETCH_HEAD -- app && node $C --film Temp/shots/before "$1" "$2" $F
