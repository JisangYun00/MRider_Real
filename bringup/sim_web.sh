#!/usr/bin/env bash
# MRider 웹 시뮬레이터 (src/tools/sim_web): 조립 · 주행 · 회로 결선 · 배치도를 브라우저 한 창에서 본다.
#   bringup/sim_web.sh            로컬에서 띄우고 브라우저를 연다 (http://localhost:5173)
#   bringup/sim_web.sh --host     같은 네트워크의 다른 기기에서도 열 수 있게 한다
#   bringup/sim_web.sh --port N   5173 이 이미 쓰이고 있을 때
#
# 치수 · 부품 위치는 src/tools/sim_web/src/config.js 한 파일에 있다. 저장하면 창이 바로 갱신된다.
# 처음 한 번은 npm install 을 먼저 한다 (Node.js 18 이상, 1분 이내).
# 터미널의 Ctrl-C 로 끝낸다.
cd "$(dirname "$0")/../src/tools/sim_web" || exit 1
if ! command -v npm > /dev/null; then
    echo "npm 이 없다. Node.js 18 이상을 설치한다 (README 1-1)." >&2
    exit 1
fi
[ -d node_modules ] || npm install || exit 1
exec npm run dev -- --open "$@"
