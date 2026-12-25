# The film with one part off, and the pictures that jump: bash Temp/NEAR-WAYS/off.sh <case> <light|band|dust|way|none>
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg >/dev/null; }
NEAR=1 OFF=$2 FIRST=12 SECS=8 EVERY=0.32 node Temp/NEAR-WAYS/ride.cjs /tmp/o $1 film | grep -E "FILM|LEAPS|DUST" | cut -c1-230
node Temp/NEAR-WAYS/pop.cjs /tmp/o/$1-film-new.mp4 | awk -v p="$2" '$1>6.9 && $1<7.45 {print "POP " p " " $0}'
