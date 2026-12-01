#!/data/data/com.termux/files/usr/bin/sh
# DEBASER (R1201-21, docs/android/STAGE-1.md 6.3), on Luke's yes of 2026-12-01: lives on his phone as
# ~/bin/termux-file-editor. Termux runs it when something shared to Termux is saved with EDIT. It files only the
# DEBASER TEST app's SEND LOG text into ~/debaser-logs (the newest 20 kept), where a session reads it over ssh.
# Anything else is left exactly where Termux saved it. It never runs, opens or sends what it is given.
# Undo: rm -f ~/bin/termux-file-editor   (and the logs: rm -rf ~/debaser-logs)
f="$1"
case "$(basename -- "$f")" in
  "DEBASER TEST LOG"*.txt) ;;
  *) echo "termux-file-editor: not a DEBASER log, left as it is: $f"; exit 0 ;;
esac
[ -f "$f" ] || { echo "termux-file-editor: no such file: $f"; exit 1; }
here=$(dirname -- "$(realpath -- "$f")")
[ "$here" = "$(realpath -- "$HOME/downloads")" ] || { echo "termux-file-editor: not in ~/downloads, left as it is"; exit 1; }
size=$(wc -c < "$f")
[ "$size" -le 1000000 ] || { echo "termux-file-editor: over 1 MB, left in ~/downloads"; exit 1; }
mkdir -p "$HOME/debaser-logs"
to="$HOME/debaser-logs/log-$(date -u +%Y%m%d-%H%M%S).txt"
cp -- "$f" "$to" || exit 1
echo "DEBASER: log kept as ~/debaser-logs/$(basename -- "$to") ($size bytes). You can close this window."
ls -1t "$HOME/debaser-logs"/log-*.txt 2>/dev/null | tail -n +21 | while IFS= read -r old; do rm -f -- "$old"; done
