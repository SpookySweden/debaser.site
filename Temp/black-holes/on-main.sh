#!/usr/bin/env bash
# A command with main's site code under this branch's checks (at GitHub only: it lays main's `app` over this copy).   bash Temp/black-holes/on-main.sh <command...>
[ -n "$GITHUB_ACTIONS" ] || { echo "only at GitHub"; exit 2; }
git fetch -q --depth 1 origin main && git checkout -q FETCH_HEAD -- app && exec "$@"
