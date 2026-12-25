# A try and its board, on one machine: bash Temp/posts2/tryin.sh "<json for the young>" "<json for the old>"
bash Temp/posts/build-haze.sh; i="node Temp/posts2/inside.cjs Temp/shots/in --age"; $i young --way law & $i old --way law & $i young --set "${1:-{\}}" & $i old --set "${2:-{\}}" & wait; node Temp/posts2/board.cjs Temp/shots/in/board.png 1.5 Temp/posts2/plan-try.json
