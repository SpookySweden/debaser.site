# With SECOND_SKY off visitors' ground and sky are main's cell for cell: rows of five hours each, by main and by this tree with it off, compared byte for byte.  sh Temp/SECOND-SUNS/off-is-main.sh <main's commit>
T=Temp/SECOND-SUNS/two-sky.cjs; mkdir -p Temp/shots; bad=0
one() { n=$1; shift; env "$@" node $T row Temp/shots/m-$n.png $M > /dev/null & env "$@" OFF=1 node $T row Temp/shots/o-$n.png this > /dev/null & }
M=$1
one two DEPTH=0.7; one redfirst REDFIRST=1; wait
one alone ONLY1=1; one clouds CLOUDS=1; wait
one desert KIND=desert DEPTH=0.9; one ice KIND=ice DEPTH=0.4; wait
one ocean KIND=ocean CLOUDS=1; one above AWAY=1.12 USER_UP=0 CLOUDS=1; wait
one orbit AWAY=2.2 USER_UP=0; one wide WIDE=600 TALL=323 ONLY=1,2,3; wait
for n in two redfirst alone clouds desert ice ocean above orbit wide; do if cmp -s Temp/shots/m-$n.png Temp/shots/o-$n.png; then echo "SAME $n"; else echo "OTHER $n"; bad=1; fi; done
# (And it can tell: with it on, two suns are not main's.)
node $T row Temp/shots/on.png this > /dev/null; cmp -s Temp/shots/m-two.png Temp/shots/on.png && { echo "BLIND: on is main's too"; bad=1; }
exit $bad
