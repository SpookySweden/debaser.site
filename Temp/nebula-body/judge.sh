# One flight measured and judged, anywhere: bash Temp/nebula-body/judge.sh <name> <args of body.cjs>
O=Temp/shots/nebula-judge; mkdir -p $O; N=$1; shift
node Temp/nebula-body/body.cjs $O name=$N "$@" > $O/$N.txt || { cat $O/$N.txt; exit 1; }
node Temp/nebula-body/claims.cjs $O/n3-$N.json || true
node Temp/nebula-body/where.cjs $O/n3-$N.json || true
