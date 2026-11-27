// MITT — every dimension the web twin uses, in metres / kg / radians.
//
// Frame: base_link = rear-axle centre on the ground, X forward, Y left, Z up
// (same as mitt_description).
//
// SOURCE TAGS — replace `photo`/`est` with `meas` as the tape measure lands:
//   spec  = daehotoys product_no=1058 sheet (98 x 56 x 47 cm, 11 kg, 25 kg max)
//   photo = scaled off the product side/front/top photos (orthographic-ish,
//           +-10 %). Scale: 98 cm overall length incl. spare / 47 cm height.
//   meas  = measured on our vehicles (mrider/docs/order-log.md)
//   est   = placeholder, nobody has measured it

export const V = {
  // --- chassis ---------------------------------------------------------------
  length: 0.98, width: 0.56, height: 0.47,            // spec
  mass_body: 11.0,                                    // spec (kerb, with stock battery)
  wheelbase: 0.533,         // meas 2026-10-28 (photo said 0.562, yaml still 0.63)
  track: 0.435,             // meas 2026-10-28, centre-to-centre
  wheel_r: 0.645 / (2 * Math.PI), // meas: rolling circumference 64.5 cm -> 0.1027
  wheel_w: 0.065,           // photo
  body_w: 0.50,             // photo  fender-to-fender
  // Side photo scaled by the MEASURED wheelbase (542 px = 533 mm -> 1.017 px/mm,
  // which agrees with 47 cm height -> 1.015 px/mm). Gives 0.93 m overall against
  // the spec 0.98 — the 5 cm is the photo's perspective or the spec rounding up.
  front_overhang: 0.195,    // photo  front face ahead of the front axle
  rear_overhang: 0.148,     // photo  rear face behind the rear axle (spare excluded)
  spare_r: 0.093, spare_x: -0.16, spare_z: 0.328,     // photo
  beltline_z: 0.333,        // photo  top of the door line
  // Turning circle, MEASURED 2026-10-28: steering wheel at full lock, drive half a
  // circle, tape the vehicle centre's start-to-end distance = diameter. Left n=2, right n=1.
  // This replaces the inherited ±22.5° (B-MROVER's number, never measured here).
  turn_diam_left: [4.09, 4.30], turn_diam_right: [3.91],
  steer_rate: 1.0,          // rad/s, est
  max_speed: 1.4,           // m/s, walking pace (safety.md)
  speeds_kmh: [3, 4, 5],    // spec: stock 3-step speed
  // Drive motors, MEASURED 2026-11-08 (underside photos, docs/photos/1108 mrider): one gearbox +
  // motor on EACH rear wheel, paralleled inside the stock M1 plug (upstream 02-mechanical:69).
  // The Korean manual's "390 x1" was wrong. The steering motor is one, at the front centre.
  enc_side: 1,              // +1 = encoder on the rear LEFT hub (choice, either works)
  hub_d: 0.06263,           // meas 2026-11-08 drive hub crest-to-crest (upstream 62.82 +- 0.7)
  footwell_front: 0.453,    // est   firewall under the dash; footwell runs bay -> here
  kingpin_y: 0.17,          // photo kingpin housing sits above-inboard of the front wheel; crank stub axle drops into the hub
  // Steering linkage, meas 2026-11-08 (owner, ruler): the motor's crank moves the centre of
  // the tie rod sideways; each end turns a 55 mm steering arm on the kingpin.
  tie_rod: 0.29,            // meas ~290 mm, arm pivot to arm pivot
  steer_arm: 0.055,         // meas ~55 mm, left and right each

  // --- battery bay = the seat footprint (order-log V4) ----------------------
  bay: { x: 0.10, lat: 0.33, fa: 0.22, depth: 0.13 }, // meas 2026-11-08 ~330 x 220 (owner); depth + position est
  rim_z: 0.24,              // est   bay rim height above ground
  lid: { lat: 0.32, fa: 0.215, t: 0.012 },            // meas: 12 mm birch, 320 x 215
  seat_screws_lat: 0.30,                              // meas: both on the REAR edge

  // --- mast (02-mechanical 2.7.2, as cut) ------------------------------------
  mast: {
    rail_fa: 0.165, stub_lat: 0.125, profile: 0.02,   // meas cut list
    post: 0.50, boom: 0.15, boom_z: 0.38,             // meas cut list; boom height on post
    cam_pitch: -12 * Math.PI / 180,                   // design
  },
};

// Effective bicycle steer angle at lock — what the car actually turns at, under load,
// scrub and linkage compliance included. Vehicle centre sits L/2 ahead of base_link.
const lockAngle = (ds) => {
  const Rc = ds.reduce((a, b) => a + b) / ds.length / 2;
  return Math.atan(V.wheelbase / Math.sqrt(Rc * Rc - (V.wheelbase / 2) ** 2));
};
V.steer_left = lockAngle(V.turn_diam_left);    // ~14.4°
V.steer_right = lockAngle(V.turn_diam_right);  // ~15.4°
// Steering arm leans inward so its end meets the tie rod: fore-aft reach of the arm (~0.049).
V.tie_dx = Math.sqrt(V.steer_arm ** 2 - (V.kingpin_y - V.tie_rod / 2) ** 2);

// Parts in hand (photos in 부품리스트/, rows from order-log.md). Each `model` names a
// builder in parts.js. size = [fore-aft, lateral, height] m, pos = centre in base_link.
// `step` = assembly step it appears in (STEPS below).
const L = V.wheelbase, r = V.wheel_r, b = V.bay, zLid = V.rim_z + V.lid.t;
const zPost = zLid + V.mast.profile;                 // the post stands on the base rail
const fw = { x: 0.30, z: 0.10 };                     // footwell electronics row (est), floor top z
const zTray = V.beltline_z + 0.012;                  // top of the laptop tray
export const PARTS = [
  // 1 — what is already in the car
  { id: 'trac_batt', model: 'stockBattery', name: '순정 구동 배터리 12V 4.5Ah AGM', ref: '#1', size: [0.07, 0.09, 0.10], pos: [b.x + 0.01, 0.03, V.rim_z - b.depth + 0.05], mass: 1.5, step: 1, src: 'spec', from: [0, 0, 1], spec: '순정 12 V 4.5 Ah 납축 · 배터리 베이 원래 자리' },
  { id: 'stock_ecu', model: 'stockEcu', name: '순정 ECU JR1630RX-12V (수신기+모터 컨트롤러)', ref: '#1 V1', size: [0.08, 0.12, 0.04], pos: [b.x - 0.055, -0.12, V.rim_z - 0.02], mass: 0.12, step: 1, src: 'est', from: [0, 0, 1], spec: 'JR1630RX-12V · DC 12 V · 최대 20 A · 소켓 M1(구동) · M2M3(조향) · P1(전원)' },
  { id: 'shock', model: 'coilSpring', name: '후륜 코일 서스펜션', ref: '순정', size: [0.035, 0.035, 0.11], pos: [b.x - 0.08, 0.15, V.rim_z - 0.07], mass: 0.1, step: 1, src: 'photo' },
  ...[1, -1].map((s) => ({ id: s > 0 ? 'drive_gb_l' : 'drive_gb_r', model: 'gearbox', args: [s, 'RS-390', 0x5a6474, V.hub_d], name: `구동 기어박스 + 모터 (뒷바퀴 ${s > 0 ? '왼쪽' : '오른쪽'}, M1 플러그 안에서 병렬)`, ref: '실측 2026-11-08', size: [0.075, 0.035, 0.075], pos: [0, s * (V.track / 2 - V.wheel_w / 2 - 0.045), r], mass: 0.35, step: 1, src: 'meas', from: [0, s, 0], spec: '뒷바퀴 안쪽 · 흰색 돌기 허브 Ø62.63 · 두 모터는 M1 플러그 안에서 병렬' })),
  // Underside photos 2026-10-28: the steering gearbox's six-lobe hub faces DOWN; a crank leaves the
  // hub centre radially and drops a vertical pin into a slot in the middle of the tie rod.
  { id: 'steer_gb', model: 'gearbox', args: [1, 'RS-380'], rot: [-Math.PI / 2, 0, 0], name: '조향 기어박스 + RS-380 (허브 아래 향함, 크랭크 → 타이로드)', ref: '설명서 380×1', size: [0.075, 0.075, 0.035], pos: [L + 0.05, 0, 0.2], mass: 0.35, step: 1, src: 'photo', from: [0, 0, -1], spec: '앞 가운데, 허브가 아래로 · 크랭크 핀이 타이로드 290 mm 가운데 홈에' },

  // 2 — the lid and the mast (mast is built in vehicle.js)
  { id: 'lid', model: 'lid', name: '뚜껑 / 장비판 12mm 자작합판 320×215', ref: '#14b', size: [V.lid.fa, V.lid.lat, V.lid.t], pos: [b.x, 0, V.rim_z + V.lid.t / 2], mass: 0.55, step: 2, src: 'meas', from: [0, 0, 1], spec: '12 mm 자작합판 320 × 215 · 시트 나사 2개를 뒤쪽에 · 테두리에 얹힘, 돌출 없음 (충전구)' },

  // 3 — sensors
  { id: 'lidar', model: 'lidarA2', name: 'RPLIDAR A2 (DFR0445) — 1대만 씁니다', ref: '#16', size: [0.076, 0.076, 0.041], pos: [b.x, 0, zPost + V.mast.post + 0.01 + 0.028], mass: 0.19, step: 3, src: 'photo', from: [0, 0, 1], spec: '캡 위에 · 케이블은 기둥 따라 아래로 · 스캔면 가림 0°' },
  { id: 'camera', model: 'webcam', name: 'USB 1080p 카메라 120° 고정초점', ref: '#17', size: [0.028, 0.09, 0.028], pos: [b.x + 0.01 + V.mast.boom + 0.012, 0, zPost + V.mast.boom_z], mass: 0.08, step: 3, src: 'est', from: [1, 0, 0], spec: '붐 끝 · 12° 아래로 · 높이 약 380 mm (기록해 둘 것)' },
  { id: 'imu', model: 'bno085', name: 'BNO085 IMU → Teensy Wire1 (짧은 I²C)', ref: '#18', size: [0.0254, 0.0178, 0.004], pos: [0.395, 0.13, fw.z + 0.004], mass: 0.01, step: 3, src: 'est', from: [0, 0, 1], spec: '바닥 가운데, 방진 패드 · 축을 base_link에 맞추고 회전을 기록' },
  { id: 'hall', model: 'hallBracket', name: '홀센서 DRV5013 ×2 (6.80 mm 간격) 브래킷', ref: '#6a #6c', size: [0.03, 0.012, 0.012], pos: [0, V.enc_side * (V.track / 2 - V.wheel_w / 2 - 0.016), r + 0.039 + 0.007], mass: 0.01, step: 3, src: 'meas', from: [0, V.enc_side, 0], spec: 'DRV5013 ×2, 간격 6.80 mm · 한 출력물에 · 기어박스 nose에 클램프' },
  { id: 'ring', model: 'magnetRing', name: '자석 링 Ø78.02 + Ø5×2 자석 18개 (구동 허브 Ø62.63)', ref: '#6b #6c', size: [0.078, 0.006, 0.078], pos: [0, V.enc_side * (V.track / 2 - V.wheel_w / 2 - 0.016), r], mass: 0.02, step: 3, src: 'meas', from: [0, V.enc_side, 0], spec: '바퀴를 빼고 허브 Ø62.63에 · 외경 Ø78.02 · 그럽스크루 3개는 돌기 사이 골에' },
  { id: 'as5600', model: 'steeringSensor', name: 'AS5600 + 킹핀 자석 캡 Ø21.7', ref: '#5 #13', size: [0.023, 0.023, 0.03], pos: [L, V.kingpin_y, 0.19], mass: 0.01, step: 3, src: 'meas', from: [0, 0, 1], spec: '킹핀 위 · 자석 캡 Ø21.7 · 공극 유지 (닿지 않게)' },

  // 4 — drive electronics, footwell (positions est)
  { id: 'mdds30', model: 'mdds30', name: 'Cytron MDDS30 모터드라이버 (개방 장착)', ref: '#3', size: [0.0965, 0.1016, 0.042], pos: [fw.x, 0.01, fw.z + 0.021], mass: 0.26, step: 4, src: 'meas', from: [0, 0, 1], spec: '풋웰, 열린 공기 + 가드 · 상자에 넣지 않음 (방열판)' },
  { id: 'power_box', model: 'enclosure', name: '파워 박스 — LiFePO4, 릴레이 K1–K4 + 컨택터, 퓨즈, UBEC ×2', ref: '#7 #8a #11 #12', size: [0.17, 0.16, 0.10], pos: [fw.x, -0.135, fw.z + 0.05], mass: 0.25, step: 4, src: 'est', from: [0, 0, 1], spec: '컨택터 · 릴레이 K1–K4 · 퓨즈 · UBEC ×2 · 로직 박스와 분리' },
  { id: 'logic_box', model: 'enclosure', name: '로직 박스 — Teensy 4.1, Pololu MUX, FS-iA6B', ref: '#2 #9 #10', size: [0.14, 0.10, 0.05], pos: [fw.x, 0.15, fw.z + 0.025], mass: 0.1, step: 4, src: 'est', from: [0, 0, 1], spec: 'Teensy · Pololu MUX · 수신기 · 파워 박스와 분리' },

  // 5 — the human override
  { id: 'estop', model: 'estop', name: 'E-stop MRE-RR2R (노란 판 위 적색, NC 2개 다른 블록)', ref: '#8b', size: [0.06, 0.06, 0.06], pos: [-0.12, -0.205, zTray + 0.002], mass: 0.12, step: 5, src: 'est', from: [0, 0, 1], spec: '테일 위 오른쪽 · 밖에서 손바닥으로 · NC 2개는 서로 다른 블록' },

  // 6 — compute, at the REAR with the screen facing backwards (owner, 2026-10-28)
  { id: 'tray', model: 'tray', name: '노트북 트레이 — 12 mm 합판 잔재 235 × 480, 양 측벽 위에 걸침', ref: '#14b', size: [0.235, 0.48, 0.012], pos: [-0.0375, 0, V.beltline_z + 0.006], mass: 0.6, step: 6, src: 'est', from: [0, 0, 1], spec: '12 mm 합판 235 × 480 · 양 측벽 위에 걸침 (스페어타이어 먼저 탈거)' },
  // Compute is not chosen yet (owner 2026-11-08): a Lenovo ThinkPad, or a Jetson AGX Orin as the main
  // computer. Neither is measured, so this stays a 230 x 330 placeholder.
  { id: 'laptop', model: 'laptop', name: '메인 컴퓨터 후보 — ThinkPad 또는 Jetson AGX Orin (미정, 가상 230 × 330)', ref: '랩 보유', size: [0.23, 0.33, 0.21], pos: [-0.06, 0, zTray + 0.009], mass: 2.0, step: 6, src: 'est', from: [-1, 0, 0], spec: '키보드 뒤 · 힌지 앞 · 화면이 뒤를 향함' },
];

// Contents of the boxes, relative to the box centre. These are what the circuit tab wires.
export const INNER = {
  power_box: [
    { id: 'lifepo4', model: 'lifepo4', name: 'SantaLi SLB1206 12.8V 6Ah LiFePO4', at: [0, 0.045, -0.003] },
    { id: 'K1', model: 'relay', args: [5], name: 'K1 조향 A (70A SPDT)', at: [-0.06, -0.03, -0.012] },
    { id: 'K2', model: 'relay', args: [5], name: 'K2 조향 B', at: [-0.03, -0.03, -0.012] },
    { id: 'K3', model: 'relay', args: [5], name: 'K3 구동 A', at: [0.0, -0.03, -0.012] },
    { id: 'K4', model: 'relay', args: [5], name: 'K4 구동 B', at: [0.03, -0.03, -0.012] },
    { id: 'KC', model: 'relay', args: [4], name: 'E-stop 컨택터 (40A SPST-NO, 30→87)', at: [0.065, -0.03, -0.012] },
    { id: 'relay_board', model: 'perf', args: [0.08, 0.05], rot: [Math.PI / 2, 0, 0], name: '릴레이 드라이버 보드 GA6 (IRLZ44N, 10k 풀다운) — 받은 것은 IRFZ44N, 교체 필요', at: [0, -0.072, 0.0] },
    { id: 'tee', model: 'terminalBlock', args: [4], name: '구동 단자대 30 A M4 (JOTB, 컨택터 87 뒤 → MDDS30 · 순정 ECU)', at: [0.06, -0.002, 0.03] },
    { id: 'ltb', model: 'terminalBlock', args: [4], name: '분배 단자대 (로직 +12 V → E-stop · UBEC, 안내서 권장안)', at: [0.0, -0.002, 0.03] },
    { id: 'ubecA', model: 'ubec', name: 'UBEC A → Teensy VIN', at: [-0.045, -0.002, -0.035] },
    { id: 'ubecB', model: 'ubec', name: 'UBEC B → 수신기·Pololu', at: [0.045, -0.002, -0.035] },
    { id: 'fuse25', model: 'fuse', args: [25], name: '25 A 퓨즈 (구동, 팩 쪽)', at: [-0.07, -0.002, 0.03] },
    { id: 'fuse5', model: 'fuse', args: [5], name: '5 A 퓨즈 (로직)', at: [-0.04, -0.002, 0.03] },
    { id: 'xt60', model: 'xt60', name: 'XT60 (구동 분기 분리점)', at: [-0.085, -0.03, 0.03] },
  ],
  logic_box: [
    { id: 'signal_board', model: 'perf', args: [0.08, 0.08], name: '신호 보드 GA2 80×80', at: [-0.025, 0, -0.022] },
    { id: 'teensy', model: 'teensy', name: 'Teensy 4.1 (헤더 소켓, VUSB–VIN 절단)', at: [-0.025, 0, -0.012] },
    { id: 'pololu', model: 'pololu2806', name: 'Pololu #2806 신호 MUX (FAILMODE 미연결)', at: [0.04, 0.025, -0.02] },
    { id: 'rx', model: 'receiver', name: 'FlySky FS-iA6B (i-BUS)', at: [0.04, -0.02, -0.015] },
  ],
};

// What each part is and what it does in the system, for the hover tooltip (upstream architecture.md,
// dbw.md, safety.md). Keyed by PARTS / INNER id, which is also the circuit diagram's block id.
const RELAY = '모터 선 하나를 순정 ECU(87a, 코일 OFF) 또는 MDDS30(87, 코일 ON) 중 한쪽에만 연결하는 전환 릴레이. 전기가 끊기면 순정 쪽으로 돌아간다.';
export const DESC = {
  trac_batt: '차를 움직이는 메인 배터리(12 V 납축). 구동·조향 모터 전원이 여기서 나오고, E-stop 컨택터가 이 전원을 끊는다.',
  lifepo4: '로직 전용 배터리(12.8 V LiFePO₄). Teensy·수신기·릴레이 코일 전원. 구동 배터리와 분리해서, 모터가 걸려 전압이 떨어져도 제어기가 리셋되지 않게 한다.',
  KC: 'E-stop 컨택터(40 A 릴레이). 코일에 전기가 있을 때만 구동 전원이 이어진다. E-stop을 누르거나 로직 전원이 끊기면 떨어져서 모터 전원을 차단한다.',
  estop: '비상정지 버튼. 누르면 NC 접점 2개가 열려 ① 컨택터(구동 전원 차단)와 ② 릴레이 MUX(순정 모드로 복귀)가 동시에 떨어진다. 소프트웨어 없이 동작한다.',
  ubecA: '12 V → 5 V 변환기. Teensy 전용 전원.',
  ubecB: '12 V → 5 V 변환기. 수신기와 Pololu MUX 전원. Teensy와 따로 두어서, 하나가 죽어도 송신기 수동 조종은 살아 있다.',
  teensy: '차량 제어기(Teensy 4.1). 노트북이 보낸 조향각·속도 명령을 받아 조향을 200 Hz 이상으로 위치 제어하고, 센서를 읽고, 안전 감시를 한다. 노트북과는 micro-ROS(USB)로 통신.',
  rx: 'RC 수신기(FlySky FS-iA6B). 송신기 조종을 받아 ① i-BUS로 Teensy에, ② PWM으로 Pololu MUX에 보낸다. CH5는 MUX 전환 스위치. 안테나 2가닥은 90°로 벌려 둔다.',
  hall: '홀 래치 2개(쿼드러처). 뒷바퀴 허브에 붙인 자석 18개가 지나가는 것을 세어 주행 거리·속도·방향을 잰다.',
  ring: '엔코더 자석 링. 뒷바퀴 구동 허브에 끼우고 자석 18개를 박는다. 홀 래치가 이 자석을 센다.',
  as5600: '절대각 센서(AS5600). 앞바퀴 킹핀 위 자석의 방향을 읽어 실제 조향각을 잰다. 전원을 켜자마자 각도를 알고, 기어박스 유격도 그대로 보인다.',
  imu: 'IMU(BNO085). 차의 방향·각속도·가속도. EKF에서 바퀴 오도메트리와 합쳐 위치 추정을 보정한다.',
  pololu: '하드웨어 RC 신호 선택기(Pololu #2806). SEL 채널에 따라 Teensy 신호 또는 송신기 신호를 모터 드라이버로 보낸다. Teensy가 멈춰도 사람이 조종할 수 있게 하는 안전장치(Layer B).',
  relay_board: '릴레이 드라이버 보드. MOSFET 하나로 릴레이 4개 코일을 같이 켠다. 켜지면 DBW(자율) 모드, 꺼지면 순정 모드. 10 k 풀다운이 "전원이 꺼지면 순정"을 보장한다.',
  signal_board: '신호 보드(만능기판). Teensy·Pololu·수신기 사이 신호선과 풀업 저항을 모은다.',
  mdds30: '모터 드라이버(Cytron MDDS30). RC 펄스를 받아 모터 2개에 전력을 준다. M1 = 조향, M2 = 구동. 펄스가 끊기면 모터를 멈춘다.',
  stock_ecu: '순정 컨트롤러(리모컨 수신기 + 모터 제어). 순정 모드에서는 이것이 모터를 돌린다. MRider는 선을 자르지 않고 플러그 사이에 끼운다.',
  K1: '조향 모터 선 A. ' + RELAY, K2: '조향 모터 선 B. ' + RELAY, K3: '구동 모터 선 A. ' + RELAY, K4: '구동 모터 선 B. ' + RELAY,
  steer_gb: '조향 모터(RS-380 + 기어박스). 앞 가운데에서 크랭크로 타이로드를 좌우로 밀어 앞바퀴를 꺾는다.',
  drive_gb_l: '구동 모터(RS-390 + 기어박스, 왼쪽 뒷바퀴). 오른쪽 모터와 M1 플러그 안에서 병렬로 묶여 한 채널로 돈다.',
  drive_gb_r: '구동 모터(RS-390 + 기어박스, 오른쪽 뒷바퀴). 왼쪽 모터와 M1 플러그 안에서 병렬로 묶여 한 채널로 돈다.',
  lidar: '2D LiDAR(RPLIDAR A2). 360° 거리 스캔(10 Hz)으로 SLAM 지도를 만들고 장애물을 찾는다.',
  camera: '전방 카메라. 인지와 행동 복제(2단계)용 영상.',
  f710: '게임패드 무선 동글. 노트북에서 소프트웨어로 수동 운전(teleop)할 때 쓴다. 하드웨어 오버라이드는 RC 송신기가 맡는다.',
  laptop: '메인 컴퓨터(ROS 2 Humble). SLAM·Nav2·인지를 돌리고 Teensy에 명령을 보낸다. 자기 배터리로 동작한다.',
  lid: '배터리 베이 뚜껑 겸 장비판. 마스트와 박스가 여기에 고정된다.',
  power_box: '파워 박스. 대전류 부품(컨택터, 릴레이 MUX, 퓨즈, UBEC)을 로직과 떨어뜨려 모은다.',
  logic_box: '로직 박스. Teensy, Pololu MUX, 수신기 — 매주 여는 상자라서 30 A 배선이 들어오지 않게 분리한다.',
  fuse25: '25 A 퓨즈. 구동 배터리 바로 옆 — 보호받지 않는 구간을 몇 cm로 줄인다.',
  fuse5: '5 A 퓨즈. 로직 배터리 보호.',
  xt60: 'XT60 커넥터. 구동 갈래를 떼어 낼 수 있게 하는 분리점.',
  tee: '구동 단자대(30 A, M4). 윗나사 = 들어오는 선(컨택터 87, XT60 −), 아랫나사 = MDDS30과 순정 ECU로 나가는 선. 왼쪽 끝 + / 오른쪽 끝 −.',
  ltb: '분배 단자대(로직). 5 A 퓨즈 뒤 +12 V를 E-stop 두 유닛과 UBEC A·B로 나눈다. 원본 문서에 없어 안내서 권장안을 따른다.',
  tray: '노트북 트레이. 스페어타이어를 뗀 자리에 양 측벽 위로 걸친다.',
  shock: '순정 뒷바퀴 코일 서스펜션.',
};

export const STEPS = [
  { n: 0, title: '순정 차량', text: '대호토이즈 랜드로버 디펜더 12V 1인승 (QLS-8626 계열). 98 × 56 × 47 cm, 11 kg, 최대 25 kg.' },
  { n: 1, title: '시트 탈거 → 배터리 베이', text: '시트가 베이 뚜껑이다. 베이 약 330 × 220 안에 순정 AGM 배터리, ECU, 후륜 쇼크. 구동 모터는 뒷바퀴 양쪽에 1개씩 (M1 플러그 안에서 병렬), 조향 모터는 앞 가운데 1개.' },
  { n: 2, title: '뚜껑 + 마스트', text: '12 mm 합판 320 × 215 (볼트 2개는 뒤쪽). 레일 165 + 스텁 125 ×2, 기둥 500, 붐 150 (2020 프로파일).' },
  { n: 3, title: '센서', text: 'LiDAR 기둥 꼭대기(가림 0°), 카메라 붐 끝 12° 하향, 구동 허브에 자석 링 + 홀 래치 2개, 킹핀에 AS5600, IMU 바닥 중앙.' },
  { n: 4, title: '구동 전자부', text: '풋웰: MDDS30(개방, 방열), 파워 박스, 로직 박스. 레일 분리를 박스 2개로 눈에 보이게.' },
  { n: 5, title: 'E-stop', text: '테일 위, 밖에서 손바닥으로 칠 수 있는 위치. 적색 버튼, 노란 PETG 판.' },
  { n: 6, title: '노트북 (후방, 화면이 뒤를 향함)', text: '스페어타이어(나사 2개)를 떼고, 합판 트레이를 양 측벽 위에 걸친다. 노트북은 키보드가 뒤, 힌지가 앞 — 뒤에서 걸으며 화면을 본다. 힌지 앞 ~3 cm에 마스트 기둥이 있어 화면은 ~8°까지만 젖힌다. E-stop은 트레이 오른쪽 뒤 모서리.' },
];
