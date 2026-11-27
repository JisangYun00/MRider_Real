// Exploded wiring diagram: every board laid out flat, every pin named, every passive shown.
// Wiring follows the drive wiring photo guide (2026-11-24), mrider/docs/build/03-electrical.md and
// resources/MRider_System_Architecture.pdf.
// Pin numbers marked 제안 in circuit.js PINS are not in the upstream docs yet.
import { LEGEND, CSTEPS } from './circuit.js';

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// pins: [id, side 'L'|'R', label, note?]. note = the passive that sits on that pin.
const B = [
  { id: 'lidar', t: 'RPLIDAR A2 (1대)', s: 'USB 어댑터 포함', x: 40, y: 40, w: 190, c: '#30363d', pins: [['USB', 'R', 'USB']] },
  { id: 'camera', t: 'USB 카메라 1080p', s: 'usb_cam · mjpeg2rgb', x: 40, y: 130, w: 190, c: '#30363d', pins: [['USB', 'R', 'USB']] },
  { id: 'f710', t: 'Logitech F710 동글', s: 'X 모드', x: 40, y: 220, w: 190, c: '#30363d', pins: [['USB', 'R', 'USB']] },
  { id: 'laptop', t: '노트북', s: 'Ubuntu 22.04 · ROS 2 Humble', x: 330, y: 70, w: 230, c: '#1f6feb', pins: [['U2', 'L', 'USB-A ← LiDAR'], ['U3', 'L', 'USB-A ← 카메라'], ['U4', 'L', 'USB-A ← F710'], ['U1', 'R', 'USB-A → Teensy (직결)']] },

  { id: 'trac_batt', t: '순정 구동 배터리', s: '12 V 4.5 Ah AGM · 빨강 2핀 플러그', x: 40, y: 470, w: 190, c: '#6e4b1f', pins: [['+', 'R', '+ 칸 (빨간 선)'], ['-', 'R', '− 칸 (검정 선)']] },
  { id: 'lifepo4', t: '로직 배터리', s: 'SantaLi SLB1206 12.8 V 6 Ah', x: 40, y: 760, w: 190, c: '#6e4b1f', pins: [['+', 'R', '+ 탭 (F2)'], ['-', 'R', '− 탭 (F2)']] },
  { id: 'ltb', t: '분배 단자대 (권장안)', s: '남는 단자대 · 왼쪽 끝 + / 오른쪽 끝 −', x: 40, y: 880, w: 190, c: '#57606a', pins: [['+i', 'R', '+ 윗나사', '1000 µF: + 아래 ↔ − 아래'], ['-i', 'R', '− 윗나사'], ['+o', 'R', '+ 아랫나사'], ['-o', 'R', '− 아랫나사']] },
  { id: 'KC', t: '컨택터 K0 (#8a)', s: 'KKA V4 012-1H-12 · 다이오드 없음', x: 330, y: 440, w: 230, c: '#8250df', pins: [['30', 'L', '30 (테이프 30)'], ['85', 'L', '85 코일 ← 유닛 1 ②'], ['86', 'L', '86 코일 → 스타'], ['87', 'R', '87 (테이프 87)']] },
  { id: 'estop', t: 'E-stop MRE-RR2R', s: '접점 유닛 2개 · ①–② = NC', x: 330, y: 640, w: 230, c: '#cf222e', pins: [['n1i', 'L', '유닛 1 ①'], ['n2i', 'L', '유닛 2 ①'], ['n1o', 'R', '유닛 1 ② → K0 85'], ['n2o', 'R', '유닛 2 ② → 보드 +12 V']] },
  { id: 'ubecA', t: 'UBEC A (LM2596)', s: 'Teensy 전용 · 출력 플러그 자름', x: 330, y: 860, w: 230, c: '#0969da', pins: [['in', 'L', '입력 빨강 (+12 V)'], ['gnd', 'L', '입력 검정'], ['out', 'R', '출력 5.0 V']] },
  { id: 'ubecB', t: 'UBEC B (LM2596)', s: '수신기 · 출력 플러그 그대로', x: 330, y: 1000, w: 230, c: '#0969da', pins: [['in', 'L', '입력 빨강 (+12 V)'], ['gnd', 'L', '입력 검정'], ['out', 'R', '출력 5.0 V']] },
  { id: 'tb', t: '구동 단자대 M4 (JOTB)', s: '왼쪽 끝 + / 오른쪽 끝 − · 가운데 비움', x: 660, y: 90, w: 260, c: '#57606a', pins: [['+i', 'L', '+ 윗나사 ← K0 87'], ['-i', 'L', '− 윗나사 ← XT60 −'], ['+o', 'R', '+ 아랫나사 → MDDS30 · 순정'], ['-o', 'R', '− 아랫나사 → MDDS30 · 순정']] },

  { id: 'teensy', t: 'Teensy 4.1 (신호 보드)', s: 'VUSB–VIN 패드 절단 · 3.3 V 로직 (5 V 금지)', x: 660, y: 300, w: 260, c: '#1a7f37', pins: [
    ['USB', 'L', 'USB micro-B'], ['VIN', 'L', '보드 PWR +5 V (위)'], ['GND', 'L', 'GND', '⏚'], ['23', 'L', '23 / A9 배터리 감시', '10 k / 2.7 k 분압 (제안)'],
    ['3V3', 'R', '3V3 → 센서'], ['0', 'R', '0 · 홀 A (QDC)', '10 k↑3V3 · 1 nF↓'], ['1', 'R', '1 · 홀 B (QDC)', '10 k↑3V3 · 1 nF↓'],
    ['18', 'R', '18 · SDA (Wire)', '4.7 k↑3V3'], ['19', 'R', '19 · SCL (Wire)', '4.7 k↑3V3'], ['17', 'R', '17 · SDA1 (Wire1)'], ['16', 'R', '16 · SCL1 (Wire1)'], ['22', 'R', '22 · IMU INT (구상)'],
    ['2', 'R', '2 · 서보 핀 PWM 1'], ['3', 'R', '3 · 서보 핀 PWM 2'], ['15', 'R', '15 · 서보 핀 i-BUS', 'R5–R6 분압'], ['21', 'R', '21 · RELAY GATE (위)'], ['20', 'R', '20 · RELAY SENSE (아래)']] },
  { id: 'rx', t: 'FlySky FS-iA6B', s: 'Mode 2 · 오른쪽 스틱', x: 660, y: 760, w: 260, c: '#30363d', pins: [['5V', 'L', 'B/VCC ← UBEC B'], ['GND', 'L', 'GND', '⏚'], ['IBUS', 'R', 'Servo(i-BUS) 칸'], ['CH1', 'R', 'PPM/CH1 조향'], ['CH2', 'R', 'CH2 스로틀'], ['CH5', 'R', 'CH5 SEL 스위치']] },

  { id: 'hall', t: '홀 래치 DRV5013 ×2', s: '구동 허브 · 6.80 mm 간격', x: 1040, y: 40, w: 230, c: '#bf8700', pins: [['A', 'L', 'OUT A (오픈 드레인)'], ['Bo', 'L', 'OUT B (오픈 드레인)'], ['VCC', 'L', 'VCC 3.3 V', '100 nF (브래킷)'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'as5600', t: 'AS5600 (HW-993)', s: '킹핀 · 0x36 · 100 kHz', x: 1040, y: 190, w: 230, c: '#bf8700', pins: [['SDA', 'L', 'SDA'], ['SCL', 'L', 'SCL'], ['VCC', 'L', 'VCC 3.3 V'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'imu', t: 'BNO085 (Adafruit 4754)', s: 'Wire1 · 0x4A · 풀업 내장', x: 1040, y: 330, w: 230, c: '#bf8700', pins: [['SDA', 'L', 'SDA'], ['SCL', 'L', 'SCL'], ['INT', 'L', 'INT'], ['VIN', 'L', 'VIN 3.3 V'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'pololu', t: 'Pololu #2806 신호 MUX', s: 'GND 바깥 줄 · 신호 안쪽 줄 · FAILMODE 점퍼 제거', x: 1040, y: 520, w: 230, c: '#0969da', pins: [['M1', 'L', 'M1 ← 보드 PWM 1'], ['M2', 'L', 'M2 ← 보드 PWM 2'], ['S1', 'L', 'S1 ← CH1'], ['S2', 'L', 'S2 ← CH2'], ['SEL', 'L', 'SEL ← CH5 (3선, MUX 전원)'], ['VM', 'L', 'VS +5 V (SEL 케이블로)'], ['OUT1', 'R', 'OUT1 → RC1'], ['OUT2', 'R', 'OUT2 → RC2'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'relay_board', t: '릴레이 구동 보드', s: 'IRLZ44N (받은 건 IRFZ44N → 교체)', x: 1040, y: 790, w: 230, c: '#8250df', pins: [
    ['G', 'L', 'GATE (위)', '100 Ω 직렬 · 10 k↓GND'], ['SNS', 'L', 'SENSE (아래)', '10 k / 2.7 k'], ['V12', 'L', 'PWR +12 V (위)'], ['S', 'L', 'PWR GND (아래)'],
    ...[1, 2, 3, 4].flatMap((n) => [[`k${n}p`, 'R', `K${n} 86 (위)`, n === 1 ? '1N4007 ×4 (보드)' : undefined], [`k${n}n`, 'R', `K${n} 85 (아래)`]])] },

  { id: 'mdds30', t: 'Cytron MDDS30', s: 'DIP 3·4·7만 ON (RC·독립·선형·RC·SLA)', x: 1380, y: 330, w: 250, c: '#24292f', pins: [['RC1', 'L', 'RC1 (위층)'], ['RC2', 'L', 'RC2 (아래층)'], ['SG', 'L', '신호 GND', '⏚'], ['VB+', 'L', 'VB+'], ['VB-', 'L', 'VB− = 스타 접지', '⏚ 모든 −'], ['MLA', 'R', 'MLA (M1)'], ['MLB', 'R', 'MLB (M1)'], ['MRA', 'R', 'MRA (M2)'], ['MRB', 'R', 'MRB (M2)']] },
  { id: 'stock_ecu', t: '순정 ECU JR1630RX-12V', s: '차 선은 자르지 않음 · 탭을 끼움', x: 1380, y: 700, w: 250, c: '#57606a', pins: [['P+', 'L', '차량 배터리 플러그 +', '→ 순정 10 A 보호기 → ECU'], ['P-', 'L', '차량 배터리 플러그 −'], ['sA', 'R', '조향 소켓(위) 갈색 칸'], ['sB', 'R', '조향 소켓(위) 파랑 칸'], ['dA', 'R', '구동 탭 A (가로)'], ['dB', 'R', '구동 탭 B (세로)']] },

  ...['K1', 'K2', 'K3', 'K4'].map((k, i) => ({ id: k, t: `${k} 릴레이 (B8 70 A)`, s: ['조향 갈색 (M3−)', '조향 파랑 (M3+)', '구동 A (가로)', '구동 B (세로)'][i], x: 1730, y: [80, 250, 590, 760][i], w: 210, c: '#8250df',
    pins: [['87', 'L', '87 ← MDDS30'], ['87a', 'L', '87a ← ECU 쪽 탭'], ['86', 'L', '86 코일 (+12 V 쪽)'], ['85', 'L', '85 코일'], ['30', 'R', '30 → 차량 플러그 쪽 탭']] })),
  { id: 'steer_motor', t: '차량 조향 플러그', s: '→ RS-380 조향 모터', x: 2040, y: 190, w: 170, c: '#6e4b1f', pins: [['A', 'L', '갈색 칸 (M3−)'], ['B', 'L', '파랑 칸 (M3+)']] },
  { id: 'drive_motor', t: '차량 구동 플러그', s: '→ 뒷바퀴 모터 2개 (칸마다 2가닥)', x: 2040, y: 670, w: 170, c: '#6e4b1f', pins: [['A', 'L', 'A (가로)'], ['B', 'L', 'B (세로)']] },
];

// [from, to, kind, step, inline?, spec?]. Endpoints are 'block.pin'. step = CSTEPS index.
// spec = wire, length, how each end is made, and the guide's location letter (A–K), from the photo guide.
const N = [
  ['trac_batt.+', 'KC.30', 'trac+', 6, '25 A 퓨즈 · XT60', '빨강 AWG 14 · 팩 플러그 + 칸에 .250 수 압착 → 0.3 m → 25 A 퓨즈 (홀더 12 AWG, 스텝다운 버트) → 0.2 m → XT60 (납땜, 배터리 쪽 = 암) → 0.3 m → K0 30 선 (3 cm 남기고 스텝다운 버트) · 위치 A B'],
  ['KC.87', 'tb.+i', 'trac+', 6, null, '빨강 AWG 14 0.3 m · K0 87 선 스텝다운 버트 → M4 링 압착 · 위치 C'],
  ['trac_batt.-', 'tb.-i', 'trac-', 6, 'XT60', '검정 AWG 14 · 팩 플러그 − 칸에 .250 수 → 0.5 m → XT60 − (퓨즈·스위치 없음) → 0.6 m → M4 링 · 위치 C'],
  ['tb.+o', 'mdds30.VB+', 'trac+', 6, null, '빨강 AWG 14 0.5 m · 단자대 M4 링 → MDDS30 VB+ 꼬아서 나사, 남은 구리 없게'],
  ['tb.-o', 'mdds30.VB-', 'trac-', 6, null, '검정 AWG 14 0.5 m · 단자대 M4 링 → MDDS30 VB− 꼬아서 나사'],
  ['tb.+o', 'stock_ecu.P+', 'trac+', 6, null, '빨강 AWG 14 0.3 m · 같은 아랫나사에 링 하나 더 → .250 암 → 원래 팩에 꽂혀 있던 차량 쪽 플러그를 여기에'],
  ['tb.-o', 'stock_ecu.P-', 'trac-', 6, null, '검정 AWG 14 0.3 m · 같음'],

  ['mdds30.MLA', 'K1.87', 'motorA', 7, '5 A 퓨즈', 'AWG 14 실리콘 · MDDS30 나사 → 5 A 퓨즈 (황갈색, 홀더 18 AWG, 스텝다운 버트) → K1 87 선 버트 · 길이 = 차에 놓고 재기 + 5 cm'],
  ['mdds30.MLB', 'K2.87', 'motorB', 7, null, 'AWG 14 · MDDS30 나사 → K2 87 선 버트 · 차에 놓고 재기 + 5 cm'],
  ['mdds30.MRA', 'K3.87', 'motorA', 7, null, 'AWG 14 · MDDS30 나사 → K3 87 선 버트 · 차에 놓고 재기 + 5 cm'],
  ['mdds30.MRB', 'K4.87', 'motorB', 7, null, 'AWG 14 · MDDS30 나사 → K4 87 선 버트 · 차에 놓고 재기 + 5 cm'],
  ...[1, 2, 3, 4].flatMap((n) => [
    [`relay_board.k${n}p`, `K${n}.86`, 'coil', 7, null, `AWG 20 UL1007 · K${n} 86 선 빨강 버트 → 보드 K${n} 86 (위 핀) 벗긴 끝 나사 · 위치 D`],
    [`relay_board.k${n}n`, `K${n}.85`, 'coil', 7, null, `AWG 20 UL1007 · K${n} 85 선 빨강 버트 → 보드 K${n} 85 (아래 핀) · 위치 D`]]),

  ['stock_ecu.sA', 'K1.87a', 'motorA', 8, null, 'AWG 20 0.6 m · 암 하우징 43645 + 암 단자 43030 → ECU 조향 소켓 갈색 칸 · K1 87a 선 버트 · 위치 E'],
  ['stock_ecu.sB', 'K2.87a', 'motorB', 8, null, 'AWG 20 0.6 m · 같은 암 하우징의 파랑 칸 → K2 87a · 위치 E'],
  ['K1.30', 'steer_motor.A', 'motorA', 8, null, 'AWG 20 0.6 m · 수 하우징 43640 + 수 단자 43031 → 차량 조향 플러그 갈색 칸 · K1 30 선 버트 · 위치 E'],
  ['K2.30', 'steer_motor.B', 'motorB', 8, null, 'AWG 20 0.6 m · 같은 수 하우징의 파랑 칸 → K2 30 · 위치 E'],
  ['stock_ecu.dA', 'K3.87a', 'motorA', 8, null, 'AWG 14 0.6 m · 비절연 .250 암 단자 → ECU 구동 탭 A (가로) · K3 87a · 위치 F'],
  ['stock_ecu.dB', 'K4.87a', 'motorB', 8, null, 'AWG 14 0.6 m · .250 암 → ECU 구동 탭 B (세로) · K4 87a · 위치 F'],
  ['K3.30', 'drive_motor.A', 'motorA', 8, null, 'AWG 14 0.6 m · .250 수 단자 → 차량 구동 플러그 A (가로) 칸 (선 2가닥 그대로) · K3 30 · 위치 F'],
  ['K4.30', 'drive_motor.B', 'motorB', 8, null, 'AWG 14 0.6 m · .250 수 → 차량 구동 플러그 B (세로) · K4 30 · 위치 F'],

  ['lifepo4.+', 'ltb.+i', 'logic+', 9, '5 A 퓨즈', 'AWG 20 UL1007 · + 탭에 .250 암 압착 → 5 A 퓨즈 (황갈색, 홀더 18 AWG, 배터리 옆, 버트) → 분배 + 윗나사 M4 링 · 위치 K'],
  ['lifepo4.-', 'ltb.-i', 'logic-', 9, null, 'AWG 20 · − 탭에 .250 암 → 분배 − 윗나사 M4 링 · 위치 K'],
  ['ltb.-i', 'mdds30.VB-', 'logic-', 9, null, 'AWG 20 · 분배 − 윗나사 (링 하나 더) → 스타 VB−, 굵은 선과 함께 꼬아서 같은 구멍'],
  ['ltb.+i', 'estop.n1i', 'logic+', 9, null, 'AWG 20 · 분배 + 윗나사 (링 하나 더) → 유닛 1 ① 빨강 포크 단자, 0.8 N·m 이하 · 차에 놓고 재기 + 5 cm'],
  ['estop.n1i', 'estop.n2i', 'logic+', 9, null, 'AWG 20 10 cm · 유닛 1 ① (포크 2개 겹쳐 같은 나사) → 유닛 2 ①'],
  ['ltb.+o', 'ubecA.in', 'logic+', 9, null, 'AWG 20 · 분배 + 아랫나사 M4 링 → UBEC A 입력 빨강 (끝을 벗겨 링, 화살표 반대쪽 = 입력)'],
  ['ltb.+o', 'ubecB.in', 'logic+', 9, null, 'AWG 20 · 같은 + 아랫나사에 링 하나 더 → UBEC B 입력 빨강'],
  ['ltb.-o', 'ubecA.gnd', 'logic-', 9, null, 'AWG 20 · 분배 − 아랫나사 → UBEC A 입력 검정'],
  ['ltb.-o', 'ubecB.gnd', 'logic-', 9, null, 'AWG 20 · 같은 − 아랫나사 → UBEC B 입력 검정'],
  ['estop.n1o', 'KC.85', 'coil', 9, null, 'AWG 20 UL1007 · 유닛 1 ② 빨강 포크 → K0 85 선 빨강 버트 (K0 카드 3줄)'],
  ['KC.86', 'mdds30.VB-', 'logic-', 9, null, 'AWG 20 · K0 86 선 빨강 버트 → 스타 VB− (K0 카드 4줄)'],
  ['estop.n2o', 'relay_board.V12', 'coil', 9, null, 'AWG 20 · 유닛 2 ② 빨강 포크 → 보드 PWR +12 V (위 핀) · 위치 D'],
  ['relay_board.S', 'mdds30.VB-', 'logic-', 9, null, 'AWG 20 · 보드 PWR GND (아래 핀) → 스타 VB−'],
  ['lifepo4.+', 'teensy.23', 'sense', 9, '10 k / 2.7 k', '이 시뮬레이터의 제안 (안내서에 없음) · 11.5 V 이하에서 순정 복귀'],

  ['teensy.2', 'pololu.M1', 'signal', 10, null, '서보 케이블 · 신호 보드 PWM 1 (신호 · 비움 · GND) → MUX M1 (GND 바깥, 신호 안쪽) · 위치 H'],
  ['teensy.3', 'pololu.M2', 'signal', 10, null, '서보 케이블 · 신호 보드 PWM 2 → MUX M2 · 위치 H'],
  ['rx.CH1', 'pololu.S1', 'signal', 10, null, '서보 케이블 · 수신기 PPM/CH1 (검정·갈색 = − 쪽) → MUX S1'],
  ['rx.CH2', 'pololu.S2', 'signal', 10, null, '서보 케이블 · 수신기 CH2 → MUX S2'],
  ['rx.CH5', 'pololu.SEL', 'signal', 10, null, '서보 케이블 3선 모두 · 수신기 CH5 → MUX SEL · 이 선이 MUX 전원'],
  ['rx.IBUS', 'teensy.15', 'signal', 10, null, '서보 케이블 · 수신기 Servo(i-BUS) 칸 (B/VCC 바로 위, SENS 아님) → 신호 보드 i-BUS · 위치 H'],
  ['pololu.OUT1', 'mdds30.RC1', 'signal', 10, null, '서보 케이블, 가운데 빨간 선 (5 V) 뺌 · MUX OUT1 → MDDS30 RC1 위층 (SIG 위 · 5 V 가운데 · GND 아래) · 위치 I'],
  ['pololu.OUT2', 'mdds30.RC2', 'signal', 10, null, '서보 케이블, 빨간 선 뺌 · MUX OUT2 → MDDS30 RC2 아래층 · 위치 I'],
  ['teensy.21', 'relay_board.G', 'signal', 10, '100 Ω', 'AWG 22 UL1015 · 신호 보드 GATE (위 핀) → 릴레이 구동 보드 GATE (위 핀) · 위치 G'],
  ['relay_board.SNS', 'teensy.20', 'sense', 10, null, 'AWG 22 UL1015 · SENSE 아래 핀끼리 · 두 보드 사이에 GND 선은 따로 잇지 않는다 · 위치 G'],
  ['ubecA.out', 'teensy.VIN', 'logic+', 10, null, 'UBEC A 선 · 출력 플러그를 자르고 피복 6 mm → 빨강 = 신호 보드 PWR +5 V (위), 검정 = GND (아래) · 위치 J'],
  ['ubecB.out', 'rx.5V', 'logic+', 10, null, 'UBEC B 출력 플러그 그대로 → 수신기 B/VCC · 위치 J'],

  ['teensy.0', 'hall.A', 'signal', 11], ['teensy.1', 'hall.Bo', 'signal', 11], ['teensy.3V3', 'hall.VCC', 'logic+', 11],
  ['teensy.18', 'as5600.SDA', 'signal', 11], ['teensy.19', 'as5600.SCL', 'signal', 11], ['teensy.3V3', 'as5600.VCC', 'logic+', 11],
  ['teensy.17', 'imu.SDA', 'signal', 11], ['teensy.16', 'imu.SCL', 'signal', 11], ['teensy.22', 'imu.INT', 'signal', 11], ['teensy.3V3', 'imu.VIN', 'logic+', 11],
  ['laptop.U1', 'teensy.USB', 'usb', 12], ['lidar.USB', 'laptop.U2', 'usb', 12], ['camera.USB', 'laptop.U3', 'usb', 12], ['f710.USB', 'laptop.U4', 'usb', 12],
];

const HEAD = 42, ROW = 21, LAST = CSTEPS.length - 1;   // LAST = the final-check step: show every wire at full weight
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function schematicSVG(step, focus = []) {
  const blocks = new Map(B.map((b) => [b.id, b]));
  const anchor = (ref) => {
    const [id, pin] = ref.split('.'), b = blocks.get(id), i = b.pins.findIndex((p) => p[0] === pin);
    if (i < 0) throw new Error(`no pin ${ref}`);
    const side = b.pins[i][1];
    return { x: side === 'L' ? b.x : b.x + b.w, y: b.y + HEAD + i * ROW + ROW / 2, dir: side === 'L' ? -1 : 1 };
  };
  const used = new Set(), out = [];
  // wires first, so blocks sit on top of them
  N.forEach(([a, z, kind, s, inline], i) => {
    if (s > step) return;
    const p = anchor(a), q = anchor(z), k = LEGEND[kind], cur = s === step || step === LAST;
    if (s === step) { used.add(a.split('.')[0]); used.add(z.split('.')[0]); }
    const dx = Math.max(50, Math.abs(q.x - p.x) * 0.45);
    const c1 = { x: p.x + p.dir * dx, y: p.y }, c2 = { x: q.x + q.dir * dx, y: q.y };
    const d = `M${p.x},${p.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${q.x},${q.y}`;
    // a wide transparent twin under each wire is what the mouse actually hits (main.js shows the tooltip)
    out.push(`<g class="wire" data-i="${i}"><path class="hit" d="${d}" fill="none" stroke="transparent" stroke-width="14"/><path class="v" d="${d}" fill="none" stroke="${hex(k.c === 0xe6e6e6 ? 0xb0b0b0 : k.c)}" stroke-width="${cur ? 3.2 : 1.6}" opacity="${cur ? 1 : 0.35}"/></g>`);
    if (inline && s === step) {                          // the inline part, at the curve's midpoint
      const mx = 0.125 * p.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * q.x, my = 0.125 * p.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * q.y;
      const w = inline.length * 8.5 + 16;
      out.push(`<rect x="${mx - w / 2}" y="${my - 12}" width="${w}" height="24" rx="4" fill="#fff8c5" stroke="#9a6700"/><text x="${mx}" y="${my + 5}" font-size="13.5" text-anchor="middle" fill="#4d2d00" font-weight="600">${esc(inline)}</text>`);
    }
  });
  for (const b of B) {
    const h = HEAD + b.pins.length * ROW + 8, on = used.has(b.id) || focus.includes(b.id);
    out.push(`<g opacity="${on || step === 0 ? 1 : 0.55}">`);
    out.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${h}" rx="6" fill="#fff" stroke="${on ? '#d97706' : '#8c959f'}" stroke-width="${on ? 3 : 1.2}"/>`);
    out.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${HEAD - 4}" rx="6" fill="${b.c}"/>`);
    out.push(`<text x="${b.x + 8}" y="${b.y + 16}" font-size="15" font-weight="700" fill="#fff">${esc(b.t)}</text>`);
    out.push(`<text x="${b.x + 8}" y="${b.y + 33}" font-size="11.5" fill="#e6edf3">${esc(b.s)}</text>`);
    b.pins.forEach(([, side, label, note], i) => {
      const y = b.y + HEAD + i * ROW + ROW / 2, L = side === 'L';
      out.push(`<circle cx="${L ? b.x : b.x + b.w}" cy="${y}" r="3.5" fill="#24292f"/>`);
      out.push(`<text x="${L ? b.x + 9 : b.x + b.w - 9}" y="${y + 5}" font-size="13.5" fill="#24292f" text-anchor="${L ? 'start' : 'end'}">${esc(label)}</text>`);
      if (note) out.push(`<text x="${L ? b.x - 6 : b.x + b.w + 6}" y="${y - 5}" font-size="11.5" fill="#bc4c00" font-weight="600" text-anchor="${L ? 'end' : 'start'}">${esc(note)}</text>`);
    });
    out.push('</g>');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2240 1130" font-family="Apple SD Gothic Neo, Noto Sans KR, Arial, sans-serif"><rect width="2240" height="1130" fill="#f6f8fa"/>${out.join('')}</svg>`;
}

// Bounding box of some blocks in diagram units — main.js scrolls to it when zoomed.
export function focusBox(ids) {
  const bs = B.filter((b) => ids.includes(b.id));
  if (!bs.length) return null;
  return { x: Math.min(...bs.map((b) => b.x)), y: Math.min(...bs.map((b) => b.y)), x1: Math.max(...bs.map((b) => b.x + b.w)), y1: Math.max(...bs.map((b) => b.y + HEAD + b.pins.length * ROW)) };
}
export const SCH_W = 2240;

// A block's rectangle in diagram units — the 3D bench lays parts out on the same grid.
export function blockRect(id) {
  const b = B.find((x) => x.id === id);
  return { x: b.x, y: b.y, w: b.w, h: HEAD + b.pins.length * ROW + 8 };
}
export const SCH_H = 1130;

// Diagram block -> the 3D part(s) it is drawn on in the 3D wiring view, where the ids differ.
export const PART_OF = { f710: ['laptop'], steer_motor: ['steer_gb'], drive_motor: ['drive_gb_l', 'drive_gb_r'], tb: ['tee'], ltb: ['tee'] };

// Plain-text description of wire i, for the tooltips in both the 2D diagram and the 3D view.
export function wireInfo(i) {
  const [a, z, kind, s, inline, spec] = N[i];
  const end = (ref) => { const [id, pin] = ref.split('.'), b = B.find((x) => x.id === id); return `${b.t} · ${b.pins.find((p) => p[0] === pin)[2]}`; };
  return { from: end(a), to: end(z), kind: LEGEND[kind].t, inline, spec, step: s };
}

// Used by the check below: every net endpoint must name a real pin.
export const _nets = N, _blocks = B;
