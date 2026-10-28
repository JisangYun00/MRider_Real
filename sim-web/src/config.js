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
  // Korean manual (manual/defender.pdf p.2): motors "12V 390 x1, 12V 380 x1".
  // ONE RS-390 drive motor + ONE RS-380 steering motor — not two paralleled drive
  // motors as the design docs assume. Which rear wheel is driven: est, verify.
  drive_side: 1,            // +1 = rear LEFT wheel driven (est)
  footwell_front: 0.453,    // est   firewall under the dash; footwell runs bay -> here
  kingpin_y: 0.17,          // photo kingpin housing sits above-inboard of the front wheel; crank stub axle drops into the hub

  // --- battery bay = the seat footprint (order-log V4) ----------------------
  bay: { x: 0.10, lat: 0.37, fa: 0.21, depth: 0.13 }, // meas size; position from top photo n2, est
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

// Parts in hand (photos in 부품리스트/, rows from order-log.md). Each `model` names a
// builder in parts.js. size = [fore-aft, lateral, height] m, pos = centre in base_link.
// `step` = assembly step it appears in (STEPS below).
const L = V.wheelbase, r = V.wheel_r, b = V.bay, zLid = V.rim_z + V.lid.t;
const zPost = zLid + V.mast.profile;                 // the post stands on the base rail
const fw = { x: 0.30, z: 0.10 };                     // footwell electronics row (est), floor top z
const zTray = V.beltline_z + 0.012;                  // top of the laptop tray
export const PARTS = [
  // 1 — what is already in the car
  { id: 'trac_batt', model: 'stockBattery', name: '순정 구동 배터리 12V 4.5Ah AGM', ref: '#1', size: [0.07, 0.09, 0.10], pos: [b.x + 0.01, 0.03, V.rim_z - b.depth + 0.05], mass: 1.5, step: 1, src: 'spec' },
  { id: 'stock_ecu', model: 'stockEcu', name: '순정 ECU JR1630RX-12V (수신기+모터 컨트롤러)', ref: '#1 V1', size: [0.08, 0.12, 0.04], pos: [b.x - 0.055, -0.12, V.rim_z - 0.02], mass: 0.12, step: 1, src: 'est' },
  { id: 'shock', model: 'coilSpring', name: '후륜 코일 서스펜션', ref: '순정', size: [0.035, 0.035, 0.11], pos: [b.x - 0.08, 0.15, V.rim_z - 0.07], mass: 0.1, step: 1, src: 'photo' },
  { id: 'drive_gb', model: 'gearbox', args: [V.drive_side, 'RS-390'], name: '구동 기어박스 + RS-390 (1개)', ref: '설명서 390×1', size: [0.075, 0.035, 0.075], pos: [0, V.drive_side * (V.track / 2 - V.wheel_w / 2 - 0.045), r], mass: 0.35, step: 1, src: 'spec' },
  // Underside photos 2026-10-28: the steering gearbox's six-lobe hub faces DOWN; a crank leaves the
  // hub centre radially and drops a vertical pin into a slot in the middle of the tie rod.
  { id: 'steer_gb', model: 'gearbox', args: [1, 'RS-380'], rot: [-Math.PI / 2, 0, 0], name: '조향 기어박스 + RS-380 (허브 아래 향함, 크랭크 → 타이로드)', ref: '설명서 380×1', size: [0.075, 0.075, 0.035], pos: [L + 0.05, 0, 0.2], mass: 0.35, step: 1, src: 'photo' },

  // 2 — the lid and the mast (mast is built in vehicle.js)
  { id: 'lid', model: 'lid', name: '뚜껑 / 장비판 12mm 자작합판 320×215', ref: '#14b', size: [V.lid.fa, V.lid.lat, V.lid.t], pos: [b.x, 0, V.rim_z + V.lid.t / 2], mass: 0.55, step: 2, src: 'meas' },

  // 3 — sensors
  { id: 'lidar', model: 'lidarA2', name: 'RPLIDAR A2M4-R2 (DFR0445) — 주문기록은 A1M8', ref: '#16', size: [0.076, 0.076, 0.041], pos: [b.x, 0, zPost + V.mast.post + 0.01 + 0.028], mass: 0.19, step: 3, src: 'photo' },
  { id: 'camera', model: 'webcam', name: 'USB 1080p 카메라 120° 고정초점', ref: '#17', size: [0.028, 0.09, 0.028], pos: [b.x + 0.01 + V.mast.boom + 0.012, 0, zPost + V.mast.boom_z], mass: 0.08, step: 3, src: 'est' },
  { id: 'imu', model: 'bno085', name: 'BNO085 IMU → Teensy Wire1 (짧은 I²C)', ref: '#18', size: [0.0254, 0.0178, 0.004], pos: [0.395, 0.13, fw.z + 0.004], mass: 0.01, step: 3, src: 'est' },
  { id: 'hall', model: 'hallBracket', name: '홀센서 DRV5013 ×2 (6.80 mm 간격) 브래킷', ref: '#6a #6c', size: [0.03, 0.012, 0.012], pos: [0, V.drive_side * (V.track / 2 - V.wheel_w / 2 - 0.016), r + 0.039 + 0.007], mass: 0.01, step: 3, src: 'meas' },
  { id: 'ring', model: 'magnetRing', name: '자석 링 Ø77.9 + Ø5×2 자석 18개 (구동 허브)', ref: '#6b #6c', size: [0.078, 0.006, 0.078], pos: [0, V.drive_side * (V.track / 2 - V.wheel_w / 2 - 0.016), r], mass: 0.02, step: 3, src: 'meas' },
  { id: 'as5600', model: 'steeringSensor', name: 'AS5600 + 킹핀 자석 캡 Ø21.7', ref: '#5 #13', size: [0.023, 0.023, 0.03], pos: [L, V.kingpin_y, 0.19], mass: 0.01, step: 3, src: 'meas' },

  // 4 — drive electronics, footwell (positions est)
  { id: 'mdds30', model: 'mdds30', name: 'Cytron MDDS30 모터드라이버 (개방 장착)', ref: '#3', size: [0.0965, 0.1016, 0.042], pos: [fw.x, 0.01, fw.z + 0.021], mass: 0.26, step: 4, src: 'meas' },
  { id: 'power_box', model: 'enclosure', name: '파워 박스 — LiFePO4, 릴레이 K1–K4 + 컨택터, 퓨즈, UBEC ×2', ref: '#7 #8a #11 #12', size: [0.17, 0.16, 0.10], pos: [fw.x, -0.135, fw.z + 0.05], mass: 0.25, step: 4, src: 'est' },
  { id: 'logic_box', model: 'enclosure', name: '로직 박스 — Teensy 4.1, Pololu MUX, FS-iA6B', ref: '#2 #9 #10', size: [0.14, 0.10, 0.05], pos: [fw.x, 0.15, fw.z + 0.025], mass: 0.1, step: 4, src: 'est' },

  // 5 — the human override
  { id: 'estop', model: 'estop', name: 'E-stop MRE-RR2R (노란 판 위 적색, NC 2개 다른 블록)', ref: '#8b', size: [0.06, 0.06, 0.06], pos: [-0.12, -0.205, zTray + 0.002], mass: 0.12, step: 5, src: 'est' },

  // 6 — compute, at the REAR with the screen facing backwards (owner, 2026-10-28)
  { id: 'tray', model: 'tray', name: '노트북 트레이 — 12 mm 합판 잔재 235 × 480, 양 측벽 위에 걸침', ref: '#14b', size: [0.235, 0.48, 0.012], pos: [-0.0375, 0, V.beltline_z + 0.006], mass: 0.6, step: 6, src: 'est' },
  { id: 'laptop', model: 'laptop', name: '노트북 — 키보드 뒤·힌지 앞, 화면이 후방을 향함 (가상 230 × 330)', ref: '랩 보유', size: [0.23, 0.33, 0.21], pos: [-0.06, 0, zTray + 0.009], mass: 2.0, step: 6, src: 'est' },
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
    { id: 'relay_board', model: 'perf', args: [0.08, 0.05], rot: [Math.PI / 2, 0, 0], name: '릴레이 드라이버 보드 GA6 (IRLZ44N, 10k 풀다운)', at: [0, -0.072, 0.0] },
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

export const STEPS = [
  { n: 0, title: '순정 차량', text: '대호토이즈 랜드로버 디펜더 12V 1인승 (QLS-8626 계열). 98 × 56 × 47 cm, 11 kg, 최대 25 kg.' },
  { n: 1, title: '시트 탈거 → 배터리 베이', text: '시트가 베이 뚜껑이다. 베이 370 × 210 × 130 안에 순정 AGM 배터리, ECU, 후륜 쇼크. 설명서 기준 구동 모터는 RS-390 1개, 조향은 RS-380 1개.' },
  { n: 2, title: '뚜껑 + 마스트', text: '12 mm 합판 320 × 215 (볼트 2개는 뒤쪽). 레일 165 + 스텁 125 ×2, 기둥 500, 붐 150 (2020 프로파일).' },
  { n: 3, title: '센서', text: 'LiDAR 기둥 꼭대기(가림 0°), 카메라 붐 끝 12° 하향, 구동 허브에 자석 링 + 홀 래치 2개, 킹핀에 AS5600, IMU 바닥 중앙.' },
  { n: 4, title: '구동 전자부', text: '풋웰: MDDS30(개방, 방열), 파워 박스, 로직 박스. 레일 분리를 박스 2개로 눈에 보이게.' },
  { n: 5, title: 'E-stop', text: '테일 위, 밖에서 손바닥으로 칠 수 있는 위치. 적색 버튼, 노란 PETG 판.' },
  { n: 6, title: '노트북 (후방, 화면이 뒤를 향함)', text: '스페어타이어(나사 2개)를 떼고, 합판 트레이를 양 측벽 위에 걸친다. 노트북은 키보드가 뒤, 힌지가 앞 — 뒤에서 걸으며 화면을 본다. 힌지 앞 ~3 cm에 마스트 기둥이 있어 화면은 ~8°까지만 젖힌다. E-stop은 트레이 오른쪽 뒤 모서리.' },
];
