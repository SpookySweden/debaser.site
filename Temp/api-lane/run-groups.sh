HS="C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_4199eda8-86da-45a4-a7de-3c7b0c1c4383/heavy-step.cjs"
node "$HS" bouncepolish -- node Temp/cyclical/mutate-opening-motion.cjs "outBack|no lead|swells past|short of its place|backward step|flash steps|slow start|shrinks back" > Temp/api-lane/mutate-A.txt 2>&1 &
node "$HS" bouncepolish -- node Temp/cyclical/mutate-opening-motion.cjs "drawn floor|slow ease|far knots|half the flight|past its place|POLISH the swell|POLISH the flash|POLISH the floor" > Temp/api-lane/mutate-B.txt 2>&1 &
node "$HS" bouncepolish -- node Temp/cyclical/mutate-opening-motion.cjs "POLISH the faint|POLISH the glow|POLISH every|POLISH no edge|POLISH off|POLISH a place" > Temp/api-lane/mutate-C.txt 2>&1 &
wait
