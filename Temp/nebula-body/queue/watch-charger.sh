# One light look at the laptop every ten minutes; the moment it is on its charger, SECOND SUNS 7's three runs begin. (The coordinator's wish, 2026-12-24.)
S="$(dirname "$0")"; LOG=/tmp/charger.txt; : > $LOG
look() { timeout 40 ssh -o BatchMode=yes -o ConnectTimeout=12 laptop "powershell -NoProfile -Command \"\$b = Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus; \$c = Get-CimInstance Win32_Battery; 'PLUGGED=' + \$b.PowerOnline + ' CHARGE=' + \$c.EstimatedChargeRemaining\"" 2>/dev/null | tr -d '\r' | grep PLUGGED; }
while :; do
  got=$(look); echo "$(date +%H:%M) ${got:-the laptop does not answer}" >> $LOG
  case "$got" in *PLUGGED=True*) charge=${got##*CHARGE=}; if [ "${charge:-0}" -ge 40 ] 2>/dev/null; then [ -e /i/DEBASER/sessions/MATCH-ON ] && { echo "charger in at $(date +%H:%M), but MATCH-ON"; exit 0; }; break; fi;; esac
  sleep 600
done
echo "charger in: seen $(date +%H:%M), $got"
rm -f /tmp/q-suns7-*.txt; bash $S/lap.sh suns7 suns7-timing 3 SECOND-SUNS node Temp/SECOND-SUNS/laptop.cjs --also was
for k in 1 2 3; do echo "--- run $k"; grep -E "^EN |^   (main|also|now) |laptop:|rror|NOT RUN|of them," /tmp/q-suns7-$k.txt | cut -c1-290; done
