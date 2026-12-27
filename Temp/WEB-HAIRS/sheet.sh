#!/bin/sh
# Pictures under one another in columns, each with its words above. sh sheet.sh <out.png> <columns> <width of each> <picture> <words> [<picture> <words> ...]
out=$1; cols=$2; wide=$3; shift 3; in=""; f=""; n=0; lay=""; high=$((wide * 9 / 16 + 44)); font=$(fc-match -f '%{file}' sans:bold)
while [ $# -gt 1 ]; do in="$in -i $1"; f="$f[$n]scale=$wide:$((wide * 9 / 16)):flags=neighbor,pad=iw:ih+44:0:44:black,drawtext=fontfile=$font:text='$2':fontcolor=0xffd75f:fontsize=26:x=10:y=9[p$n];"; lay="$lay|$(((n % cols) * (wide + 8)))_$(((n / cols) * high))"; n=$((n + 1)); shift 2; done
all=""; i=0; while [ $i -lt $n ]; do all="$all[p$i]"; i=$((i + 1)); done
ffmpeg -v error -y $in -filter_complex "$f${all}xstack=inputs=$n:layout=${lay#|}:fill=black" "$out"
