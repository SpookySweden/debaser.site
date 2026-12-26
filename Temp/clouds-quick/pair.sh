# One flight of main and one of this tree at the same moment, a computer's cores shared evenly: bash Temp/clouds-quick/pair.sh <main's folder> <out folder> <way> [more, as flight.cjs takes it]. Twice as long as the watch says for neither.
cd "$(dirname "$0")/../.."; M=$1; O=$2; W=$3; shift 3; mkdir -p $O
node Temp/clouds-quick/flight.cjs one=main tree=$M way=$W to=$O/$W-main.json stills=$O/$W-main.rgb "$@" & node Temp/clouds-quick/flight.cjs one=new today=1 way=$W to=$O/$W-new.json stills=$O/$W-new.rgb "$@" & wait
node Temp/clouds-quick/flight-told.cjs main=$O/$W-main.json new=$O/$W-new.json
