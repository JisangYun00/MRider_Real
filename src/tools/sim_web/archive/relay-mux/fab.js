// What has to be MADE (printed, cut, soldered) rather than bought — the 제작 tab.
// Sources: upstream mrider docs/build/01-bom-sourcing.md (#14), 02-mechanical.md (2.4-2.7), cad/*.scad
// (origin/main 343f09a), plus the sizes this twin already uses (config.js).
// `at` = PARTS / INNER id to frame in 3D; `piece` = a mast piece name prefix when at = 'mast'.
// `file` = design file (repo-relative), or '' when nobody has drawn it yet. STL: hardware/cad/build.sh.

const PETG = 'PETG (PLA 금지 — 60 °C에서 물러짐) · 0.2 mm 레이어, 외벽 4, 채움 40 %, 서포트 없음';

export const FAB = [
  {
    group: '3D 프린트', note: PETG, items: [
      { at: 'ring', name: '구동 엔코더 자석 링', file: 'resources/mrider/cad/drive_encoder_carrier.scad',
        spec: '외경 Ø78.02 · 내경(보어) = HUB_D + 1.2 헐겁게 · Ø5×2 자석 18개 압입 · M3 무두볼트 3개 (PETG에 직접 탭)',
        gate: 'HUB_D 기본값 62.82, 우리 실측 62.63 (허용차 ±0.7 안). PART="gauge" 시험 링을 먼저 뽑아 허브에 끼우고 바퀴 한 바퀴 돌려 걸림 없음 확인 → PART="ring"',
        how: '바닥에 눕혀 출력 (링 축이 수직)' },
      { at: 'as5600', name: '조향각 센서 자석 캡 (킹핀)', file: 'resources/mrider/cad/steering_magnet_cap.scad',
        spec: '킹핀 볼트 머리(육각)에 씌움 · 자석 Ø4.04×1.63 · AS5600 공극 유지',
        gate: 'HEAD_AF = 킹핀 볼트 머리 맞변 거리 (원본 13.3 mm) — 우리 차에서 다시 재기',
        how: '자석 면이 바닥으로, 소켓 입구가 위로' },
      { at: 'hall', name: '홀센서 브래킷 (DRV5013 ×2)', file: 'hardware/cad/hall_bracket.scad',
        spec: 'TO-92 포켓 2개, 간격 6.80 mm 고정 · 기어박스 노즈에 클램프 · 링 바깥면에서 1–3 mm',
        gate: 'N1 기어박스 노즈(고정 원통) 바깥지름 · N2 바퀴 끼운 상태에서 잡을 수 있는 길이 · 노즈 끝면 → 자석 링 중심면 축방향 거리 · 반경 여유 ≥ 46.01 mm (링 39.01 + 공극 3 + 센서 4)' },
      { at: 'mast', piece: 'LiDAR', name: 'LiDAR 캡 (기둥 꼭대기)', file: 'hardware/cad/lidar_cap.scad',
        spec: '2020 기둥 끝에 끼움 · RPLIDAR A2 고정 · 스캔면이 기둥보다 위 (가림 0°)',
        gate: 'A2 바닥 볼트 구멍 (개수·나사·간격) · 전체 높이와 바닥→스캔면 높이 · 케이블 나가는 방향과 커넥터 여유 · 2020 기둥 끝 실측 (바깥 20 × 20, 가운데 구멍 지름)' },
      { at: 'camera', name: '카메라 마운트 (붐 끝)', file: 'hardware/cad/camera_mount.scad',
        spec: '2020 T-slot에 클램프 · 10–15° 아래로 (트윈은 12°)',
        gate: '카메라 본체 가로×세로×높이 · 1/4" 삼각대 나사 유무 · 바닥→렌즈 중심 높이 · 케이블 나가는 방향 · 기존 클립/받침 형태' },
      { at: 'lid', name: '뚜껑 받침 기둥(pillar) — 트윈에 아직 없음', file: '',
        spec: '배터리 베이 안 몰딩 보스 위에 서서 뚜껑이 휘지 않게 받침 · 위에서 M5×20, 너트는 기둥 안에 매립',
        gate: 'V4 D12 (테두리 면 → 각 보스 면 깊이). 배터리 스트랩 나사를 건드리지 않고 배터리가 빠지는지 확인' },
      { at: 'power_box', name: '파워 박스', file: '',
        spec: '컨택터 · 릴레이 K1–K4 · 퓨즈 · UBEC ×2 · LiFePO4 · M3 열압입 인서트 (트윈 크기 170×160×100은 추정)',
        gate: 'V4 E1–E8 · #7 #8 부품 실물 확보 후 치수 재기' },
      { at: 'logic_box', name: '로직 박스', file: '',
        spec: 'Teensy 4.1 · Pololu MUX · FS-iA6B · M3 열압입 인서트 (트윈 크기 140×100×50은 추정) · 매주 여는 상자',
        gate: 'V4 E1–E8 · 신호 보드 완성 후' },
      { at: 'estop', name: 'E-stop 장착판', file: '',
        spec: '반드시 노란 PETG (ISO 13850: 노란 바탕 + 빨간 버튼) · 트레이 오른쪽 뒤 모서리',
        gate: 'MRE-RR2R 버튼 실물 치수' },
      { at: 'mdds30', name: 'MDDS30 통풍 가드', file: '',
        spec: '드라이버는 상자에 넣지 않음 — 방열판이 공기에 닿게, 위만 가림. 출력할지 다른 재료로 할지 미정',
        gate: '풋웰 배치 확정 후' },
    ],
  },
  {
    group: '합판 가공', note: '12 mm 자작합판 · 직소 + 전동드릴', items: [
      { at: 'lid', name: '뚜껑 / 장비판 320 × 215', file: '',
        spec: '시트 나사 2개는 뒤쪽 · 마스트 레일·스텁 M5×20 구멍 (아래에서) · 순정 컨트롤러 위에 통풍구',
        gate: 'V4 D3 · CC (베이 테두리 실측 — 320×215 는 이미 실측)' },
      { at: 'tray', name: '노트북 트레이 235 × 480', file: '',
        spec: '합판 잔재 · 양 측벽 위에 걸침 · 스페어타이어 먼저 탈거',
        gate: '메인 컴퓨터(ThinkPad / Jetson) 결정 후' },
    ],
  },
  {
    group: '2020 알루미늄 프로파일 절단', note: 'T-slot 프로파일 (L-앵글 아님) · 차량당 약 0.7 m', items: [
      { at: 'mast', name: '마스트: 레일 165 · 스텁 125 ×2 · 기둥 500 · 붐 150',
        spec: '코너 브래킷 8개 (M5×10 ×16) · 뚜껑 고정 M5×20 + Ø18 와셔 · 사각너트는 조립 전에 홈에',
        gate: 'V4 D2 · D11a–c · D13' },
    ],
  },
  {
    group: '만능기판 납땜', note: '브레드보드 금지 — 납땜한 만능기판 + 5 mm 단자대', items: [
      { at: 'relay_board', name: '릴레이 드라이버 보드', file: 'src/tools/sim_web/public/svg/relay-board-perfboard-layout.svg',
        spec: 'MOSFET IRLZ44N (받은 IRFZ44N은 교체) · 게이트 10 kΩ 풀다운 · 100 Ω 직렬 · 코일마다 1N4007',
        gate: '파워 박스 안 위치 확정' },
      { at: 'signal_board', name: '신호 보드 80 × 80', file: 'src/tools/sim_web/public/svg/signal-board-perfboard-layout.svg',
        spec: 'Teensy (헤더 소켓, VUSB–VIN 절단) · Pololu · 수신기 사이 신호선과 풀업',
        gate: '회로 탭 결선 순서대로' },
    ],
  },
];
