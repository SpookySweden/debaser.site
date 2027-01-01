# What the last runs said: bash Temp/every-speck/said.sh [how many runs back, 1]
for d in $(ls -td Temp/fleet/EVERY-SPECK-* | head -${1:-1}); do echo "== $d"; grep -rhoE "(APART|STAGE|KERNEL|PAIR|PARTS|NOBODY|[0-9]+ pictures over|green|RED|THE LAW|COUNT|ROW|FILM|off against|nothing planted|every planted|today [0-9]|new [0-9]|young,|middle,|old,).*" $d | sort -u | cut -c1-420; done
