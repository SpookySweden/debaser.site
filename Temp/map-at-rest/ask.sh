#!/usr/bin/env bash
# A check that fell once: is it ours? Main's code or this tree's, the same check several times, each time where it fell.
#   bash Temp/map-at-rest/ask.sh main|mine <check file> [times]
side="$1"; check="$2"; times="${3:-3}"
if [ "$side" = main ]; then git fetch -q --depth 1 origin main && git checkout -q FETCH_HEAD -- app Temp scripts || exit 2; fi
for i in $(seq "$times"); do
  npm run -s checks -- --names "$check" > "ask-$i.txt" 2>&1
  code=$?
  echo "ASK $side $check $i: exit $code | $(grep -E "^(ok|FAIL) +check" "ask-$i.txt" | cut -c1-300)"
  # (Of a red one all that it said: the line above is cut.)
  [ "$code" -ne 0 ] && grep -iE "red|error|assert|not ok|fail" "ask-$i.txt" | sort -u | head -6 | cut -c1-260 | sed 's/^/ASK   said: /'
done
exit 0
