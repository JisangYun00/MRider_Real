// Exploded wiring diagram: every board laid out flat, every pin named, every passive shown.
// Wiring follows mrider/docs/build/03-electrical.md + resources/MRider_System_Architecture.pdf.
// Pin numbers marked 제안 in circuit.js PINS are not in the upstream docs yet.
import { LEGEND } from './circuit.js';

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// pins: [id, side 'L'|'R', label, note?]. note = the passive that sits on that pin.
const B = [
  { id: 'lidar', t: 'RPLIDAR A2 (1대)', s: 'USB 어댑터 포함', x: 40, y: 40, w: 190, c: '#30363d', pins: [['USB', 'R', 'USB']] },
  { id: 'camera', t: 'USB 카메라 1080p', s: 'usb_cam · mjpeg2rgb', x: 40, y: 130, w: 190, c: '#30363d', pins: [['USB', 'R', 'USB']] },
  { id: 'f710', t: 'Logitech F710 동글', s: 'X 모드', x: 40, y: 220, w: 190, c: '#30363d', pins: [['USB', 'R', 'USB']] },
  { id: 'laptop', t: '노트북', s: 'Ubuntu 22.04 · ROS 2 Humble', x: 330, y: 70, w: 230, c: '#1f6feb', pins: [['U2', 'L', 'USB-A ← LiDAR'], ['U3', 'L', 'USB-A ← 카메라'], ['U4', 'L', 'USB-A ← F710'], ['U1', 'R', 'USB-A → Teensy (직결)']] },

  { id: 'trac_batt', t: '순정 구동 배터리', s: '12 V 4.5 Ah AGM · 빨강 2핀', x: 40, y: 470, w: 190, c: '#6e4b1f', pins: [['+', 'R', '+'], ['-', 'R', '−']] },
  { id: 'lifepo4', t: '로직 배터리', s: 'SantaLi SLB1206 12.8 V 6 Ah', x: 40, y: 760, w: 190, c: '#6e4b1f', pins: [['+', 'R', '+'], ['-', 'R', '−', '⏚ 별 접지']] },
  { id: 'KC', t: 'E-stop 컨택터 (#8a)', s: 'KKA V4 40 A SPST-NO · 다이오드 없음', x: 330, y: 440, w: 230, c: '#8250df', pins: [['30', 'L', '30 (입력)'], ['85', 'L', '85 코일 ← NC①'], ['86', 'L', '86 코일 → GND'], ['87', 'R', '87 (출력)']] },
  { id: 'estop', t: 'E-stop MRE-RR2R', s: 'NC 2개는 서로 다른 블록', x: 330, y: 640, w: 230, c: '#cf222e', pins: [['n1i', 'L', 'NC① 입력'], ['n2i', 'L', 'NC② 입력'], ['n1o', 'R', 'NC① 출력 → 컨택터 코일'], ['n2o', 'R', 'NC② 출력 → 릴레이 코일']] },
  { id: 'ubecA', t: 'UBEC A (LM2596)', s: 'Teensy 전용', x: 330, y: 860, w: 230, c: '#0969da', pins: [['in', 'L', 'IN+ (7–40 V)', '1000 µF 25 V'], ['gnd', 'L', 'IN− / OUT−', '⏚'], ['out', 'R', 'OUT+ 5.0 V']] },
  { id: 'ubecB', t: 'UBEC B (LM2596)', s: '수신기 · Pololu', x: 330, y: 1000, w: 230, c: '#0969da', pins: [['in', 'L', 'IN+ (7–40 V)', '1000 µF 25 V'], ['gnd', 'L', 'IN− / OUT−', '⏚'], ['out', 'R', 'OUT+ 5.0 V']] },

  { id: 'teensy', t: 'Teensy 4.1', s: 'VUSB–VIN 패드 절단 · 3.3 V 로직 (5 V 금지)', x: 660, y: 300, w: 260, c: '#1a7f37', pins: [
    ['USB', 'L', 'USB micro-B'], ['VIN', 'L', 'VIN (5 V)'], ['GND', 'L', 'GND', '⏚'], ['23', 'L', '23 / A9 배터리 감시', '10 k / 2.7 k 분압'],
    ['3V3', 'R', '3V3 → 센서'], ['0', 'R', '0 · 홀 A (QDC)', '10 k↑3V3 · 1 nF↓'], ['1', 'R', '1 · 홀 B (QDC)', '10 k↑3V3 · 1 nF↓'],
    ['18', 'R', '18 · SDA (Wire)', '4.7 k↑3V3'], ['19', 'R', '19 · SCL (Wire)', '4.7 k↑3V3'], ['17', 'R', '17 · SDA1 (Wire1)'], ['16', 'R', '16 · SCL1 (Wire1)'], ['22', 'R', '22 · IMU INT (구상)'],
    ['2', 'R', '2 · PWM 조향'], ['3', 'R', '3 · PWM 구동'], ['15', 'R', '15 · RX3 ← i-BUS'], ['21', 'R', '21 · 릴레이 게이트'], ['20', 'R', '20 · E-stop 감지']] },
  { id: 'rx', t: 'FlySky FS-iA6B', s: 'Mode 2 · 오른쪽 스틱', x: 660, y: 760, w: 260, c: '#30363d', pins: [['5V', 'L', '+5 V (서보 헤더)'], ['GND', 'L', 'GND', '⏚'], ['IBUS', 'R', 'i-BUS', '전압 실측, 5 V면 분압'], ['CH1', 'R', 'CH1 조향'], ['CH2', 'R', 'CH2 스로틀 (자동 복귀)'], ['CH5', 'R', 'CH5 SEL 스위치']] },

  { id: 'hall', t: '홀 래치 DRV5013 ×2', s: '구동 허브 · 6.80 mm 간격', x: 1040, y: 40, w: 230, c: '#bf8700', pins: [['A', 'L', 'OUT A (오픈 드레인)'], ['Bo', 'L', 'OUT B (오픈 드레인)'], ['VCC', 'L', 'VCC 3.3 V', '100 nF (브래킷)'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'as5600', t: 'AS5600 (HW-993)', s: '킹핀 · 0x36 · 100 kHz', x: 1040, y: 190, w: 230, c: '#bf8700', pins: [['SDA', 'L', 'SDA'], ['SCL', 'L', 'SCL'], ['VCC', 'L', 'VCC 3.3 V'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'imu', t: 'BNO085 (Adafruit 4754)', s: 'Wire1 · 0x4A · 풀업 내장', x: 1040, y: 330, w: 230, c: '#bf8700', pins: [['SDA', 'L', 'SDA'], ['SCL', 'L', 'SCL'], ['INT', 'L', 'INT'], ['VIN', 'L', 'VIN 3.3 V'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'pololu', t: 'Pololu #2806 신호 MUX', s: 'FAILMODE 점퍼 제거', x: 1040, y: 520, w: 230, c: '#0969da', pins: [['M1', 'L', 'M1 master ← Teensy 2'], ['M2', 'L', 'M2 master ← Teensy 3'], ['S1', 'L', 'S1 slave ← CH1'], ['S2', 'L', 'S2 slave ← CH2'], ['SEL', 'L', 'SEL ← CH5'], ['VM', 'L', 'VM +5 V'], ['OUT1', 'R', 'OUT1 → RC1'], ['OUT2', 'R', 'OUT2 → RC2'], ['GND', 'R', 'GND', '⏚']] },
  { id: 'relay_board', t: '릴레이 드라이버 (GA6)', s: 'IRLZ44N 필요 (받은 건 IRFZ44N)', x: 1040, y: 790, w: 230, c: '#8250df', pins: [['G', 'L', 'GATE', '100 Ω 직렬 · 10 k↓GND'], ['SNS', 'L', 'SENSE', '10 k / 2.7 k → 2.6–3.1 V'], ['V12', 'L', '+12 V 코일 버스 (NC② 뒤)'], ['D', 'R', 'DRAIN → 85 ×4'], ['S', 'R', 'SOURCE', '⏚']] },

  { id: 'mdds30', t: 'Cytron MDDS30', s: 'DIP 00·11·0·0·10 (RC·독립·선형·RC·SLA)', x: 1380, y: 330, w: 250, c: '#24292f', pins: [['RC1', 'L', 'RC1 → M1'], ['RC2', 'L', 'RC2 → M2'], ['SG', 'L', '신호 GND', '⏚ 별 접지점'], ['VB+', 'L', 'VB+'], ['VB-', 'L', 'VB−'], ['MLA', 'R', 'MLA (M1)'], ['MLB', 'R', 'MLB (M1)'], ['MRA', 'R', 'MRA (M2)'], ['MRB', 'R', 'MRB (M2)']] },
  { id: 'stock_ecu', t: '순정 ECU JR1630RX-12V', s: '리모컨 수신 + 모터 제어', x: 1380, y: 700, w: 250, c: '#57606a', pins: [['P+', 'L', '전원 +'], ['P-', 'L', '전원 −'], ['sA', 'R', '조향 A'], ['sB', 'R', '조향 B'], ['dA', 'R', '구동 A'], ['dB', 'R', '구동 B']] },

  ...['K1', 'K2', 'K3', 'K4'].map((k, i) => ({ id: k, t: `${k} 릴레이 (70 A SPDT)`, s: ['조향 A', '조향 B', '구동 A', '구동 B'][i], x: 1730, y: [80, 250, 590, 760][i], w: 210, c: '#8250df',
    pins: [['87', 'L', '87 NO ← MDDS30'], ['87a', 'L', '87a NC ← 순정 ECU'], ['86', 'L', '86 코일 +', '1N4007 띠→86'], ['85', 'L', '85 코일 − → DRAIN'], ['30', 'R', '30 COM → 모터']] })),
  { id: 'steer_motor', t: '조향 모터 RS-380', s: '순정 기어박스', x: 2040, y: 190, w: 170, c: '#6e4b1f', pins: [['A', 'L', 'A'], ['B', 'L', 'B']] },
  { id: 'drive_motor', t: '구동 모터 ×2 (병렬)', s: '뒷바퀴 좌·우 · M1 플러그 안', x: 2040, y: 670, w: 170, c: '#6e4b1f', pins: [['A', 'L', 'A'], ['B', 'L', 'B']] },
];

// [from, to, kind, step, inline?]. Endpoints are 'block.pin'.
const N = [
  ['trac_batt.+', 'KC.30', 'trac+', 1, '25 A 퓨즈 · XT60'],
  ['KC.87', 'mdds30.VB+', 'trac+', 1, '30 A 단자대'],
  ['KC.87', 'stock_ecu.P+', 'trac+', 1, '순정 10 A 차단기'],
  ['trac_batt.-', 'mdds30.VB-', 'trac-', 1],
  ['trac_batt.-', 'stock_ecu.P-', 'trac-', 1],
  ['lifepo4.+', 'ubecA.in', 'logic+', 2, '5 A 퓨즈'],
  ['lifepo4.+', 'ubecB.in', 'logic+', 2],
  ['ubecA.out', 'teensy.VIN', 'logic+', 2],
  ['ubecB.out', 'rx.5V', 'logic+', 2],
  ['ubecB.out', 'pololu.VM', 'logic+', 2],
  ['lifepo4.+', 'teensy.23', 'sense', 2, '10 k / 2.7 k'],
  ['lifepo4.+', 'estop.n1i', 'coil', 3],
  ['lifepo4.+', 'estop.n2i', 'coil', 3],
  ['estop.n1o', 'KC.85', 'coil', 3],
  ['KC.86', 'lifepo4.-', 'logic-', 3],
  ['estop.n2o', 'relay_board.V12', 'coil', 3],
  ['relay_board.SNS', 'teensy.20', 'sense', 3],
  ['teensy.21', 'relay_board.G', 'signal', 4, '100 Ω'],
  ...['K1', 'K2', 'K3', 'K4'].flatMap((k) => [[`relay_board.V12`, `${k}.86`, 'coil', 4], [`relay_board.D`, `${k}.85`, 'coil', 4]]),
  ['mdds30.MLA', 'K1.87', 'motorA', 5], ['mdds30.MLB', 'K2.87', 'motorB', 5],
  ['mdds30.MRA', 'K3.87', 'motorA', 5], ['mdds30.MRB', 'K4.87', 'motorB', 5],
  ['stock_ecu.sA', 'K1.87a', 'motorA', 5], ['stock_ecu.sB', 'K2.87a', 'motorB', 5],
  ['stock_ecu.dA', 'K3.87a', 'motorA', 5], ['stock_ecu.dB', 'K4.87a', 'motorB', 5],
  ['K1.30', 'steer_motor.A', 'motorA', 5], ['K2.30', 'steer_motor.B', 'motorB', 5],
  ['K3.30', 'drive_motor.A', 'motorA', 5], ['K4.30', 'drive_motor.B', 'motorB', 5],
  ['teensy.2', 'pololu.M1', 'signal', 6], ['teensy.3', 'pololu.M2', 'signal', 6],
  ['rx.CH1', 'pololu.S1', 'signal', 6], ['rx.CH2', 'pololu.S2', 'signal', 6], ['rx.CH5', 'pololu.SEL', 'signal', 6],
  ['rx.IBUS', 'teensy.15', 'signal', 6],
  ['pololu.OUT1', 'mdds30.RC1', 'signal', 6], ['pololu.OUT2', 'mdds30.RC2', 'signal', 6],
  ['teensy.0', 'hall.A', 'signal', 7], ['teensy.1', 'hall.Bo', 'signal', 7], ['teensy.3V3', 'hall.VCC', 'logic+', 7],
  ['teensy.18', 'as5600.SDA', 'signal', 7], ['teensy.19', 'as5600.SCL', 'signal', 7], ['teensy.3V3', 'as5600.VCC', 'logic+', 7],
  ['teensy.17', 'imu.SDA', 'signal', 7], ['teensy.16', 'imu.SCL', 'signal', 7], ['teensy.22', 'imu.INT', 'signal', 7], ['teensy.3V3', 'imu.VIN', 'logic+', 7],
  ['laptop.U1', 'teensy.USB', 'usb', 8], ['lidar.USB', 'laptop.U2', 'usb', 8], ['camera.USB', 'laptop.U3', 'usb', 8], ['f710.USB', 'laptop.U4', 'usb', 8],
];

const HEAD = 42, ROW = 21, LAST = 9;   // LAST = the final-check step: show every wire at full weight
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
export const PART_OF = { f710: ['laptop'], steer_motor: ['steer_gb'], drive_motor: ['drive_gb_l', 'drive_gb_r'] };

// Plain-text description of wire i, for the tooltips in both the 2D diagram and the 3D view.
export function wireInfo(i) {
  const [a, z, kind, s, inline] = N[i];
  const end = (ref) => { const [id, pin] = ref.split('.'), b = B.find((x) => x.id === id); return `${b.t} · ${b.pins.find((p) => p[0] === pin)[2]}`; };
  return { from: end(a), to: end(z), kind: LEGEND[kind].t, inline, step: s };
}

// Used by the check below: every net endpoint must name a real pin.
export const _nets = N, _blocks = B;
