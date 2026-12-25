#!/usr/bin/env bash
# Every check that reads the land's heights, one after another (most use four helpers of their own), each with its time.  bash Temp/bones-day/8-checks.sh [out folder] [names...]
cd "$(dirname "$0")/../.."; O=${1:-Temp/bones-day/out}; mkdir -p "$O"; shift || true
ALL=${*:-"land-bones land-beds world-ladder metre land-record record-alive record-above things-anywhere hand-lake world-afar ball-map choose-land ground-shadows dig round-ground land-by-rain lands-together-2 fly-the-land"}
for n in $ALL; do [ -f "Temp/check-$n.cjs" ] || { echo "none    $n"; continue; }; t=$(date +%s); timeout 3000 node "Temp/check-$n.cjs" > "$O/$n.txt" 2>&1; e=$?; echo "$([ $e = 0 ] && echo holds || echo RED)  $n  $(( $(date +%s) - t )) s  $(grep -cE '^ *(RED|FAIL|not ok)' "$O/$n.txt") red lines"; done
