# An evening of two suns, 20 s at his window's size, in four parts side by side: sh Temp/SECOND-SUNS/evening-film.sh <name> <from> <to> <ground.cjs's own words ...>
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg >/dev/null; }
name=$1; from=$2; to=$3; shift 3
[ -d Temp/second-suns-out ] || node -e "require('./Temp/SECOND-SUNS/stage.cjs').build()"
mkdir -p Temp/shots
waves=$(node -p "20/($to-$from)")
for p in 0 1 2 3; do node Temp/SECOND-SUNS/ground.cjs "$@" --live 1 --w 600 --h 323 --cell 2 --from $from --to $to --secs 20 --waves $waves --settle 700 --crf 16 --part $p/4 --film Temp/shots/$name-$p.mp4 & done; wait
for p in 0 1 2 3; do echo "file '$name-$p.mp4'"; done > Temp/shots/$name.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i Temp/shots/$name.txt -c copy Temp/shots/$name.mp4
ffmpeg -y -loglevel error -i Temp/shots/$name.mp4 -vf "fps=0.45,scale=420:-1:flags=neighbor,tile=3x3" -frames:v 1 Temp/shots/$name.png
rm Temp/shots/$name-?.mp4 Temp/shots/$name.txt
