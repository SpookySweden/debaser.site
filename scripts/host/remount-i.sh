#!/bin/sh
# Re-attach Docker Desktop's stale I: drive mounts (9p went "Invalid argument"). Run as root inside the docker-desktop WSL
# distro, the script on its input:  wsl.exe -d docker-desktop -u root sh -s < remount-i.sh
# keep-running.cjs's file-store fix runs it this way (only on the stale sign); by hand it is the same line.
# TARGETS (optional, space-separated) replaces the three live mountpoints: the proof sets one throwaway path, so the
# live mounts are never touched. From I:\DEBASER\sessions\tools\remount-i.sh (2026-12-06 13:1xZ, the by-hand fix).
TARGETS="${TARGETS:-/tmp/docker-desktop-root/run/desktop/mnt/host/i /tmp/docker-desktop-root/mnt/host/i /mnt/host/i}"
for p in $TARGETS; do
  umount -l "$p" 2>/dev/null && echo "unmounted $p"
done
ok=0
for p in $TARGETS; do
  mkdir -p "$p"
  if mount -t 9p -o trans=virtio,aname=drvfs\;path=I:\\\\ drvfs "$p" 2>/dev/null; then
    echo "mounted 9p virtio $p"
  elif mount -t drvfs 'I:\' "$p" -o metadata,uid=0,gid=0 2>&1; then
    echo "mounted drvfs $p"
  else
    echo "MOUNT FAILED $p"; ok=1
  fi
done
first=$(echo $TARGETS | cut -d' ' -f1)
if ls "$first/DEBASER" >/dev/null 2>&1; then echo "reads: $first/DEBASER"; else echo "DOES NOT READ: $first/DEBASER"; ok=1; fi
exit $ok
