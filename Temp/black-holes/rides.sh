# Both laptop rides and the control, one after another, with the real stopwatch; then only what they say. sh Temp/black-holes/rides.sh <GROUP>
HS=/c/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_4199eda8-86da-45a4-a7de-3c7b0c1c4383/heavy-step.cjs
G=$1
go() { node "$HS" $G --alone --on laptop -- node Temp/black-holes/laptop.cjs $2 --watch > Temp/fleet/$G-$1.txt 2>&1; echo "== $1 ($?)"; grep -E "^RIDE|worker \(|^rolling|^rest|PRETEND|refus|Error" Temp/fleet/$G-$1.txt | cut -c1-260; }
go one "1"
go two "2"
go control "1 --control"
