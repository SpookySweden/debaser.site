# What a GitHub run has said and made so far, by its number: bash Temp/FAST/fetch.sh <run> <what to look for>
id=$1; for j in $(gh run view $id --json jobs --jq '.jobs[] | select(.status=="completed" and .name!="plan") | .databaseId'); do gh api --allow-escape-sequences "repos/SpookySweden/debaser.site/actions/jobs/$j/logs" 2>/dev/null | tr -d "\033\r" | sed -E "s/^[^ ]* //" | grep -E "$2" | cut -c1-520; echo "--"; done
d=Temp/shots/fleet-$id; mkdir -p $d; gh run download $id -D $d 2>/dev/null; for a in $d/*/; do [ -d "$a" ] && cp -r "$a". Temp/shots/; done; rm -rf $d
