# 보관: 릴레이 MUX 버전 회로 (2026-11-29까지)

순정 ECU ↔ MDDS30을 릴레이 K1–K4로 전환하던 버전의 회로 탭 소스. 현재 시뮬레이터는 릴레이 없이
MDDS30이 조향·구동 모터에 직결되고, Pololu MUX(SEL = 조종기 CH5)가 Teensy / 조종기 중 하나를 고른다.

- 이 파일들은 실행되지 않는 사본이다 (import하는 곳 없음).
- 당시 시뮬레이터를 그대로 돌려 보려면: `git worktree add ../mrider-relay 40d22cb` → `src/tools/sim_web`에서 `npm install && npm run dev`
- 릴레이 전용 그림(`public/svg/relay-*.svg`, `authority-tap-wiring.svg`)은 `public/svg`에 그대로 둔다.
