(sh Temp/black-holes/go.sh BH2-FLOW2 /i/DEBASER/tmp-black-holes/hand2/flow-2 "node Temp/black-holes/flows.cjs 3933 31" "node Temp/black-holes/flows.cjs 3956 36" "node Temp/black-holes/flows.cjs 3970 40" "node Temp/black-holes/behind.cjs Temp/bh-out/behind-3956.png --n 3956 --m 30 --zoom 30 --depth 5 --crop 300" 2>&1 | grep "FLOWS\|fleet:\|FAIL\|Error") &
(sh Temp/black-holes/go.sh BH2-FILM /i/DEBASER/tmp-black-holes/hand2/film-1 "sh Temp/black-holes/film.sh Temp/bh-out/look.mp4 3933 38.7 --zoom 5.5" 2>&1 | grep "fleet:\|FAIL\|Error\|mp4") &
wait
