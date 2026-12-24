# Side by side on the workers: bash Temp/GALAXY/run.sh "<command>" "<command>" ... (each brings its Temp/shots back); prints only what matters.
N="/c/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_4199eda8-86da-45a4-a7de-3c7b0c1c4383"
k=0; for c in "$@"; do k=$((k+1)); (sleep $((k*2)); node "$N/heavy-step.cjs" "GALAXY${L:-}$k" --not-speed --worker-only -- $c > "Temp/shots/gal-log-${L:-}$k.txt" 2>&1; echo "[$k] exit $?"; grep -vE "npm|worker:|core-js|^$|packages in" "Temp/shots/gal-log-${L:-}$k.txt" | cut -c1-300 | tail -12) & done; wait
