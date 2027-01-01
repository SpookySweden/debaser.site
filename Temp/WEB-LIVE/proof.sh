# At GitHub: --take <the cloth's run> --more <the film's pictures' run> ... "bash Temp/WEB-LIVE/proof.sh card,kernel [plant]"
set -e
cd "$(dirname "$0")/../.."; C=$(dirname "$(find /tmp/taken -name cloth.json | head -1)"); mkdir -p /tmp/film Temp/WEB-LIVE/out; find /tmp/more -name "*-film-384.png" -exec cp -t /tmp/film {} +; node Temp/WEB-LIVE/proof.cjs "$C" /tmp/film Temp/WEB-LIVE/out "$@"
