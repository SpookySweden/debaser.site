# The film from the pictures an earlier run drew: bash together.sh <name>   (node scripts/fleet.cjs ... --take <that run>)
set -e
cd "$(dirname "$0")"; pip install -q --break-system-packages numpy pillow; command -v ffmpeg > /dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg > /dev/null; }
python3 motion.py /tmp/taken out "$1"
