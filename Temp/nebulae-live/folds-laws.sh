# THE FOLDS CHECK UNDER OTHER LAWS, side by side: bash Temp/nebulae-live/folds-laws.sh "<laws, ; between>"
IFS=';' read -ra laws <<< "$1"
n=0
for l in "${laws[@]}"; do (o=$(node Temp/check-omega-nebula-folds.cjs --law "$l" 2>&1); echo "== $l"; echo "$o" | cut -c1-200) & n=$((n + 1)); if [ $((n % 4)) = 0 ]; then wait; fi; done; wait
