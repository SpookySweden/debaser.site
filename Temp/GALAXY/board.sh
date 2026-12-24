# All looks of a folder on one board, whole over among: bash Temp/GALAXY/board.sh <folder> <out.png> <width>
a=(); for l in photograph silk print roads years lanterns suns hearth; do for v in whole among; do a+=("$l $v|$1/$v-$l.png"); done; done; node Temp/GALAXY/stack.cjs $2 4 $3 "${a[@]}"
