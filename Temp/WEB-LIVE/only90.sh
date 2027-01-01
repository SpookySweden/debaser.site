# Cloth 90 alone, kept by itself, so that no later job fetches the other six
set -e
mkdir -p Temp/WEB-LIVE/out; find /tmp/taken -name "*-90.npz" -exec mv -t Temp/WEB-LIVE/out {} +; cp "$(find /tmp/taken -name rope.json | head -1)" Temp/WEB-LIVE/out/; ls -l Temp/WEB-LIVE/out
