// Wiring guide: step text, wire kinds, the Teensy pin map and the mode table. Wires: schematic.js.
// Source: mrider/docs/build/03-electrical.md + docs/images/{power-wiring,rc-mux-estop,
// relay-driver-board,sensor-wiring-and-build,breadboard-layout}.svg (upstream 2026-10-28),
// synced 2026-11-08 with the submodule: harness/*.yml, scripts/gen_signal_board_figure.py (pins 2/3/15/21),
// 03-electrical:401,446 (contactor coil). Pins marked 제안 are this sim's proposal, not upstream's.

const KIND = {
  'trac+': { c: 0xd42020, r: 0.0045, t: '구동 + (AWG 14)' }, 'trac-': { c: 0x161616, r: 0.0045, t: '구동 − (AWG 14)' },
  motorA: { c: 0x2ea84e, r: 0.0035, t: '모터 리드 A' }, motorB: { c: 0xe6e6e6, r: 0.0035, t: '모터 리드 B' },
  'logic+': { c: 0xf0a020, r: 0.0025, t: '로직 + (AWG 18–20)' }, 'logic-': { c: 0x444444, r: 0.0025, t: '로직 −' },
  coil: { c: 0x9a4dff, r: 0.0022, t: '코일 회로' }, signal: { c: 0x3a8dff, r: 0.0016, t: '신호 (AWG 22)' },
  sense: { c: 0x22d3ee, r: 0.0016, t: '감지 (분압)' }, usb: { c: 0x9aa0a6, r: 0.003, t: 'USB' },
};

export const CSTEPS = [
  { title: '0. 준비 — 벤치에서', fig: 'logic-signal-wiring', parts: ['teensy', 'ubecA', 'ubecB', 'mdds30', 'estop', 'KC', 'K1', 'K2', 'K3', 'K4', 'relay_board'],
    why: '선을 하나라도 연결하기 전에 끝내야 하는 설정들이다. 하나라도 빠지면 첫 전원 투입에서 노트북 USB 포트, Teensy, 또는 고장 안전(failsafe) 하나가 날아간다.',
    do: ['Teensy 4.1 밑면 VUSB–VIN 패드를 끊는다 — 끊기 전후로 연속성 측정 (5V 핀 ↔ USB 5V: 끊은 뒤 개방)', 'UBEC 2개: 팩만 연결하고 출력 5.0 V(±0.15) 확인 → 충전기 꽂은 14.6 V에서도 재확인 → 트리머 고정 (기록: 5.11 V)', 'MDDS30 DIP — SW1:SW2 = 00 (RC), SW3:SW4 = 11 (독립 2채널), SW5 = 0 (Linear — 문서에 없음, 보드 인쇄표 기준), SW6 = 0 (RC: 신호 끊기면 정지)', 'MDDS30 SW7:SW8 = 배터리 감시 (보드 인쇄: 00 LiPo / 01 NiMH / 10 SLA / 11 Off). 출고 00 = LiPo인데 순정 팩은 12V 4.5Ah AGM(납축) → 10(SLA)', '릴레이 몸체 각인 읽기: 5핀 70A/14VDC, 4핀 40A, 코일 12V, 단자 번호 30·87·87a·85·86. 컨택터 KKA V4는 다이오드 기호 없음 (2026-11-08 확인)',
           '받은 MOSFET 몸체 각인이 IRFZ44N이다 (2026-11-08 확인) — 설계는 IRLZ44N(로직 레벨). IRLZ44N을 다시 산다 (IRF는 10 V 게이트 기준이라 3.3 V에서 완전히 켜진다는 보장이 없음)', 'E-stop MRE-RR2R: NC 접점 2개를 서로 다른 블록에 조립 (한 블록 고장이 두 기능을 동시에 죽이지 않게)'],
    check: ['VUSB 절단 후 USB만으로는 Teensy가 안 켜진다 — 정상', 'UBEC 6개 모두 5.0 ± 0.15 V, 6 V로 설정된 것 없음', 'MDDS30 4개 모두 SW5 = 0, SW6 = 0', 'MOSFET 몸체에 IRLZ44N 각인'] },
  { title: '1. 구동 전원 (트랙션)', fig: 'power-wiring', parts: ['trac_batt', 'KC', 'mdds30', 'stock_ecu'],
    why: '순정 팩 → 25 A 퓨즈 → XT60 → E-stop 컨택터 → 30 A 단자대에서 두 갈래: 순정 ECU 전원(기존 10 A 차단기 경유)과 MDDS30 B+. E-stop은 둘 다 끊는다. 릴레이 MUX는 이 경로에 없다(모터 리드에 있다).',
    do: ['순정 배터리 커넥터(빨강 2핀, upstream 차량은 .250 납작 단자 2개가 90° 엇갈림)를 뽑고 그 사이에 MRider 하니스를 끼운다 — 선을 자르지 않는다', '전원 탭과 구동 탭(M1)은 같은 .250 단자라 서로 바꿔 꽂힐 수 있다 (safety.md FMEA 12행) — 각 피그테일을 엉뚱한 쪽에 닿지 않을 길이로 짧게 자른다', '25 A 블레이드 퓨즈는 팩 바로 옆에 (보호 안 되는 구간을 수 cm로)', 'XT60은 배터리 쪽에 접점이 숨은 암컷', '컨택터 30 → 87 (87a 없음). 코일은 다음 단계에서', '87 → 30 A M4 배리어 단자대 (JOTB) → 두 갈래: MDDS30 B+, 그리고 순정 ECU 전원 (IDC T탭 · 접지 부스바는 쓰지 않는다) — ECU 쪽은 기존 10 A 자동복귀 차단기를 그대로 거친다 (DBW 갈래에 그 차단기를 넣지 말 것)', 'AWG 14 실리콘 순동선 (CCA 아님), 빨강 + / 검정 −'],
    check: ['전원 없이: B+ ↔ B− 단락 없음', '코일 OFF 상태에서 컨택터 30–87 개방', '퓨즈 홀더 라벨링, 위치 기록'] },
  { title: '2. 로직 전원', fig: 'logic-signal-wiring', parts: ['lifepo4', 'ubecA', 'ubecB', 'teensy', 'pololu', 'rx'],
    why: '로직은 별도 LiFePO₄ 팩. UBEC A는 Teensy 전용, UBEC B는 수신기·Pololu MUX — 권한 계층별로 나눠서 UBEC 하나가 죽어도 하드웨어 오버라이드는 산다.',
    do: ['LiFePO₄ + → 5 A 퓨즈 (팩 옆) → UBEC A·B 입력, 입력단에 1000 µF 25 V', 'UBEC A 출력 → Teensy VIN (다른 것 연결 금지)', 'UBEC B 출력(서보 플러그) → 수신기, Pololu VS', '로직 − → 별 접지 (MDDS30 신호 GND)', '로직 전압 감시: 10 k / 2.7 k 분압 → Teensy 23(A9) [제안 핀] — 14는 i-BUS용 Serial3의 TX라 비운다. 펌웨어 11.5 V 이하에서 STOCK 복귀'],
    check: ['UBEC 출력 5 V 확인한 뒤에만 Teensy 연결', '분압 출력 2.6–3.1 V (12.0–14.6 V 범위) — 3.3 V 넘으면 안 됨'] },
  { title: '3. E-stop과 코일 회로', fig: 'rc-mux-estop', parts: ['estop', 'KC', 'relay_board', 'teensy'],
    why: 'E-stop은 두 가지 일을 한다: NC① → 컨택터 코일 (구동 전원 차단), NC② → 릴레이 MUX 코일 (권한을 STOCK으로). 두 코일 모두 로직 배터리에서 NC를 거쳐 먹으므로, 버튼·배선 단선·로직 방전이 모두 같은 결과가 된다.',
    do: ['로직 + (5 A 퓨즈 뒤) → E-stop NC① → 컨택터 85, 86 → GND. 컨택터에는 다이오드를 달지 않는다 — 기계 접점이 구동하고, 몸체에 다이오드 기호도 없다 (1N4007은 MUX 코일 4개에만)', '로직 + → E-stop NC② → 릴레이 코일 버스 (릴레이 보드 12 V)', '감지선: 코일 버스 → 10 k → 핀 20, 핀 20 → 2.7 k → GND (2.56–3.11 V)', 'E-stop은 테일 위(밖에서 손바닥으로) — 선은 바닥 왼쪽으로 돌려서 풋웰로', 'NO 접점 2개는 비워 둔다'],
    check: ['누르면: 컨택터 떨어짐 + 릴레이 4개 떨어짐 + 핀 20 LOW', '돌려서 풀어도 펌웨어는 ESTOP 유지 — RC로 다시 arm 해야 출발', '감지 입력은 안전 기능이 아니다 (멈추는 건 코일)'] },
  { title: '4. 릴레이 드라이버 보드', fig: 'relay-driver-board', parts: ['relay_board', 'K1', 'K2', 'K3', 'K4', 'teensy'],
    why: 'MOSFET 하나가 코일 4개를 같이 스위칭한다 — 4개가 같은 결정(STOCK/DBW)이라 따로 놀면 안 된다. 10 k 게이트 풀다운이 "전원 꺼지면 STOCK"의 전부다.',
    do: ['① 10 k 풀다운(게이트–GND)을 가장 먼저 납땜 → 게이트–GND 10 k 측정', '② IRLZ44N (탭 = 드레인, 접지판에 볼트 금지) → 100 Ω 직렬 → Teensy 21 [upstream 신호 보드] — 받은 IRFZ44N은 쓰지 말 것', '③ 코일마다 1N4007, 띠(캐소드)가 +12 V 쪽', '④ 85 = MOSFET 드레인 버스, 86 = E-stop 코일 버스 — 12개 전부 같은 규칙', '브레드보드 금지 (600 mA + 풀다운) — 만능기판 GA6에 바로'],
    check: ['게이트에 벤치 3.3 V → 딸깍 4번', '다이오드 4개 방향 확인 (거꾸로면 로직 팩 단락)'] },
  { title: '5. 모터 리드 MUX (K1–K4)', fig: 'power-wiring', parts: ['K1', 'K2', 'K3', 'K4', 'stock_ecu', 'mdds30', 'steer_motor', 'drive_motor'],
    why: '릴레이가 모터의 두 선을 모두 끊고 연결한다: 87a(NC, 기본) = 순정 ECU, 87(NO) = MDDS30, 30 = 모터. 두 출력단이 한 모터에 동시에 물리는 일이 없다.',
    do: ['K1·K2 = 조향(RS-380) A·B ↔ MDDS30 MLA·MLB (M1)', 'K3·K4 = 구동 모터 2개 (뒷바퀴 좌·우, M1 플러그 안에서 병렬 — 2026-11-08 확인) A·B ↔ MDDS30 MRA·MRB (M2)', '순정 커넥터를 뽑아 사이에 끼운다 — 조향 M2M3는 upstream 차량 기준 Micro-Fit 3.0 2핀, 갈색 M3− / 파랑 M3+, 키 없음 → 뽑기 전에 극성을 표시 (우리 차는 아직 사진 없음)', '소켓 피그테일 색은 제조사 마음 — 몸체 각인 번호 기준으로 링아웃', '쌍을 교차하지 말 것: STOCK은 정상인데 DBW만 반대로 도는 고장'],
    check: ['코일 OFF: 순정 리모컨으로 정상 주행 (= STOCK 확인)', '코일 ON: 30–87 도통, 30–87a 개방', '첫 DBW 명령에서 회전 방향 확인 — 펌웨어 부호로 고치지 말고 선을 고친다'] },
  { title: '6. RC · 신호 MUX 경로', fig: 'rc-mux-estop', parts: ['teensy', 'pololu', 'rx', 'mdds30'],
    why: 'Teensy PWM 2개 → Pololu master, 수신기 CH1·CH2 → slave, CH5 → SEL, Pololu OUT → MDDS30 RC1·RC2. Teensy가 죽어도 송신기로 바로 구동할 수 있는 하드웨어 오버라이드(Layer B).',
    do: ['Teensy 2 → Pololu M1 (조향), 3 → M2 (구동) [제안 핀]', '수신기 CH1 → S1, CH2 → S2, CH5 → SEL (Mode 2, 오른쪽 스틱 — 손 떼면 정지·직진)', 'Pololu OUT1 → MDDS30 RC1 (M1), OUT2 → RC2 (M2) — Teensy·MUX·MDDS30 사이는 신호와 GND만, 5 V 핀은 연결하지 않는다', 'i-BUS → Teensy 15 (Serial3 RX) [upstream 신호 보드] — Serial1은 쓸 수 없음. 연결 전에 i-BUS 신호 전압 측정, 5 V면 분압', 'FAILMODE 점퍼는 빼 둔다 (SEL 끊기면 master 유지)', '수신기·MUX·드라이버·Teensy GND는 MDDS30 한 점에서 별 접지'],
    check: ['Teensy를 리셋 상태로 잡고 SEL 전환 → 송신기로 직접 구동 (Layer B)', 'Teensy 정지 → MDDS30이 모터 정지', 'MDDS30: 송신기를 먼저 켠 뒤 전원 투입', 'MDDS30 오류 LED 깜빡임 수: 2 입력 오류 · 3 저전압 · 4 과전압 · 5 과열 · 6 MOSFET 드라이버'] },
  { title: '7. 센서 → Teensy', fig: 'sensor-wiring-and-build', parts: ['hall', 'as5600', 'imu', 'teensy'],
    why: '바퀴 회전은 구동 허브의 자석 18개 + 홀 래치 2개 (쿼드러처, 36 카운트/회전, 실측 둘레 645 mm → 17.9 mm/카운트. upstream의 15.8은 추정 반지름 0.09 m 기준). 조향각은 킹핀의 AS5600. IMU도 Teensy로 — 노트북에는 I²C가 없다.',
    do: ['홀 A → 0, B → 1 (하드웨어 QDC). 3.3 V는 Teensy 3V3 핀에서. 홀·자석 링은 구동 모터가 붙은 뒷바퀴 쪽', '10 k 풀업 (A, B) + 1 nF → GND, Teensy 쪽에. 브래킷 쪽 각 래치에 100 nF', 'AS5600 SDA → 18, SCL → 19 (Wire, 0x36, 100 kHz), 4.7 k 풀업', 'BNO085 SDA → 17, SCL → 16 (Wire1), INT → 22 [구상] — upstream 설계는 IMU를 노트북에 직결 (sensors.md §3, 어댑터는 미정). 메인 컴퓨터를 정할 때 같이 정한다', '신호선마다 GND와 꼬기, 모터선과는 직각 교차, 접지는 별 접지점만'],
    check: ['자석 지나갈 때 출력이 0 ↔ 3.3 V로 바뀌고 유지 (래치)', 'I²C 스캔: Wire 0x36, Wire1 0x4A', 'AS5600 AGC(0x1A) 중간값 → 그 간격을 기록', '바퀴를 앞/뒤로 돌리면 카운트 증가/감소'] },
  { title: '8. 노트북 USB', fig: 'logic-signal-wiring', parts: ['laptop', 'teensy', 'lidar', 'camera', 'f710'],
    why: '노트북(Ubuntu + ROS 2)은 후방 트레이 위, 화면이 뒤를 향한다. F710 입력을 받아 /mitt/dbw/command를 micro-ROS로 Teensy에 보낸다. 카메라·LiDAR는 마스트를 따라 내려와 노트북 왼쪽 포트로.',
    do: ['Teensy USB micro-B → 노트북 — 허브 없이 직결 (조향 setpoint가 이 선으로 간다). 풋웰 → 측벽 안쪽 → 트레이, 약 0.6 m', 'LiDAR(RPLIDAR A2, rplidar_ros) · 카메라 → 노트북 (카메라는 usb_cam + mjpeg2rgb)', 'F710 동글 → 노트북 (X 모드)', 'udev: /dev/mitt_dbw, /dev/mitt_lidar 고정'],
    check: ['/mitt/dbw/status ≥ 50 Hz', '30분 동안 USB 세션 끊김 0회'] },
  { title: '9. 전원 투입 전 최종 점검', fig: 'power-wiring', parts: [],
    why: '03-electrical §3.6–3.8. 바퀴는 띄운 상태, 벤치 전원은 전류 제한.',
    do: ['구동–로직 레일 간 연속성 없음 (UBEC 입력 제외)', 'MUX: 코일 OFF = STOCK, ON = DBW, 로직 끊으면 STOCK, E-stop 누르면 구동 차단 + STOCK — 10회 반복', '모든 다이오드 방향, 신호 GND는 한 점', '로직 레일이 구동 모터 정지(stall) 중에도 처지지 않는지 측정'],
    check: ['기본 상태 = STOCK, 매 전원 투입마다', 'E-stop은 노트북이 꺼진 상태에서도 동작'] },
];

// Teensy 4.1 pin map. src: 문서 = 04-firmware pin table, 신호 보드 = upstream gen_signal_board_figure.py,
// 제안 / 구상 = this sim (upstream wires the IMU to the laptop, not the Teensy).
export const PINS = [
  ['VIN', 'UBEC A 5 V', '문서'], ['GND', '별 접지 (MDDS30)', '문서'], ['3V3', '홀 래치 · AS5600 · BNO085 전원', '문서'],
  ['0', '홀 A (QDC)', '문서'], ['1', '홀 B (QDC)', '문서'], ['18 / 19', 'AS5600 SDA / SCL (Wire)', '문서'], ['20', 'E-stop 감지', '문서'],
  ['2', 'PWM 조향 → Pololu M1', '신호 보드'], ['3', 'PWM 구동 → Pololu M2', '신호 보드'], ['15', 'Serial3 RX ← i-BUS', '신호 보드'],
  ['21', '릴레이 게이트 (100 Ω)', '신호 보드'], ['23 (A9)', '로직 배터리 전압', '제안'], ['17 / 16', 'BNO085 SDA1 / SCL1 (Wire1)', '구상'], ['22', 'BNO085 INT', '구상'], ['USB', '노트북 (micro-ROS)', '문서'],
];

export const LEGEND = KIND;

// Who drives the motors in each state — resources/MRider_System_Architecture.pdf p.13 (initial concept).
export const MODES = [
  ['E-stop 누름', '개방', '순정 (NC)', '없음 — ECU·MDDS30 전원 차단'],
  ['로직 배터리 OFF', '개방', '순정 (NC)', '없음 — 접촉기 코일 무전원'],
  ['STOCK', '닫힘', '순정 (NC)', '동봉 리모컨 → 순정 ECU'],
  ['자율 · 일반 RC', '닫힘', 'MDDS30 (NO)', 'Teensy → PWM → MUX(MASTER) → MDDS30'],
  ['직접 RC (SEL=SLAVE)', '닫힘', 'MDDS30 (NO)', 'FS-i6 → 수신기 PWM → MUX(SLAVE) → MDDS30'],
  ['Teensy 리셋 · 무전원', '닫힘', '순정 (NC)', '동봉 리모컨 → 순정 ECU (직접 RC 분리)'],
];
