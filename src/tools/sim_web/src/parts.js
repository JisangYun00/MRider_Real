// Procedural models of the parts in hand (부품리스트/ photos), datasheet dimensions.
// Every builder returns a Group centred on its bounding box: X = vehicle forward,
// Y = left, Z = up. Terminal positions for the circuit tab are relative to that centre.
import * as THREE from 'three';
import { label } from './textures.js';

export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o });
export const box = ([x, y, z], m) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), m);
export const at = (o, x, y, z) => (o.position.set(x, y, z), o);
// Cylinder along Z (axis 'z'), Y ('y') or X ('x').
export function cyl(r, h, m, axis = 'z', seg = 24) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  if (axis === 'z') c.rotation.x = Math.PI / 2; else if (axis === 'x') c.rotation.z = Math.PI / 2;
  return c;
}
// A box whose +Z face carries a texture, other faces plain.
function labelled(size, color, tex) {
  const side = mat(color), top = mat(0xffffff, { map: tex });
  return new THREE.Mesh(new THREE.BoxGeometry(...size), [side, side, side, side, top, side]);
}
// Same, label on the +X face (front).
function labelledFront(size, color, tex) {
  const side = mat(color), front = mat(0xffffff, { map: tex });
  return new THREE.Mesh(new THREE.BoxGeometry(...size), [front, side, side, side, side, side]);
}

const gold = () => mat(0xd4af37, { metalness: 0.9, roughness: 0.3 });
const silver = () => mat(0xc8ccd0, { metalness: 0.9, roughness: 0.25 });
const blackPlastic = () => mat(0x141414, { roughness: 0.6 });

function pcb(w, d, color, tex) {
  return tex ? labelled([w, d, 0.0016], color, tex) : box([w, d, 0.0016], mat(color, { roughness: 0.4 }));
}
// n x rows header block, pins up; along X at pitch 2.54 mm.
function header(n, rows = 1, pin = true) {
  const g = new THREE.Group(), p = 0.00254;
  g.add(at(box([n * p, rows * p, 0.0025], blackPlastic()), 0, 0, 0.00125));
  if (pin) {
    const gm = gold();
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) g.add(at(box([0.00064, 0.00064, 0.006], gm), (i - (n - 1) / 2) * p, (j - (rows - 1) / 2) * p, 0.004));
  }
  return g;
}

// --- boards -------------------------------------------------------------------------
export function teensy() {
  const g = new THREE.Group(), L = 0.061, W = 0.0178;
  g.add(pcb(L, W, 0x1f5e33, label('teensy', 512, 150, '#1f5e33', '#f2f2f2', [['Teensy 4.1', 0.32], ['', 0.4], ['NXP iMXRT1062 · 600 MHz', 0.18, '#cfe']])));
  const gm = gold();
  for (let i = 0; i < 24; i++) for (const s of [1, -1]) g.add(at(cyl(0.0006, 0.0018, gm), (i - 11.5) * 0.00254, s * 0.00762, 0));
  g.add(at(box([0.012, 0.012, 0.0012], mat(0x1a1a1a)), 0.004, 0, 0.0014));                          // NXP
  g.add(at(box([0.0075, 0.0078, 0.0028], silver()), L / 2 - 0.0025, 0, 0.0022));                   // micro-USB
  g.add(at(box([0.012, 0.011, 0.0016], silver()), -L / 2 + 0.007, 0, -0.0016));                    // SD slot, underside
  g.add(at(box([0.0035, 0.0028, 0.0012], mat(0xeeeeee)), -0.013, 0, 0.0014));                       // program button
  return g;
}

export function pololu2806() {
  const g = new THREE.Group();
  g.add(pcb(0.0254, 0.0229, 0x1d6b33, label('pololu', 256, 230, '#1d6b33', '#eee', [['', 0.62], ['Pololu rcm01b', 0.12], ['FAILMODE', 0.1]])));
  g.add(at(header(5, 3), -0.0045, 0.0065, 0.0008));     // SEL M4 M3 M2 M1 (master)
  g.add(at(header(4, 3), 0.008, 0.0065, 0.0008));       // OUT4..OUT1
  g.add(at(header(4, 3), 0.002, -0.0072, 0.0008));      // S4..S1 (slave)
  g.add(at(box([0.009, 0.004, 0.0015], mat(0x111111)), -0.004, 0.0, 0.0015));                       // logic IC
  g.add(at(box([0.004, 0.004, 0.003], mat(0x2b48c8)), 0.008, -0.001, 0.0022));                      // blue trimmer
  return g;
}

export function bno085() {
  const g = new THREE.Group();
  g.add(pcb(0.0254, 0.0178, 0x16213a, label('bno', 256, 180, '#16213a', '#ddd', [['BNO085', 0.2], ['', 0.5], ['Adafruit 4754', 0.12]])));
  g.add(at(box([0.0052, 0.0038, 0.0011], mat(0x111111)), 0, 0.001, 0.0014));
  for (const s of [1, -1]) g.add(at(box([0.006, 0.004, 0.0025], mat(0xf2f2f2)), s * 0.009, 0.004, 0.002));  // STEMMA QT
  return g;
}

export function as5600() {
  const g = new THREE.Group();
  g.add(pcb(0.023, 0.023, 0xe9eef2, label('as5600', 256, 256, '#e9eef2', '#333', [['HW-993', 0.1], ['', 0.55], ['VCC OUT GND · DIR SCL SDA GPO', 0.07]])));
  g.add(at(box([0.004, 0.005, 0.0012], mat(0x111111)), 0, 0, 0.0014));
  const hole = mat(0x9aa3ad, { metalness: 0.7 });
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(at(cyl(0.0017, 0.0017, hole), x * 0.0085, y * 0.0085, 0.0001));
  return g;
}

export function ubec() {
  const g = new THREE.Group();
  g.add(pcb(0.045, 0.02, 0x1d4fa0, label('ubec', 256, 128, '#1d4fa0', '#eee', [['LM2596 DC-DC', 0.22]])));
  g.add(at(box([0.012, 0.012, 0.007], mat(0x222222)), 0.004, 0, 0.0043));                           // inductor 470
  g.add(at(cyl(0.003, 0.007, mat(0x1a1a1a)), -0.014, 0.004, 0.0043));                               // caps
  g.add(at(cyl(0.003, 0.007, mat(0x1a1a1a)), 0.017, -0.004, 0.0043));
  g.add(at(box([0.0045, 0.0045, 0.0045], mat(0x2b48c8)), -0.008, -0.005, 0.003));                   // trimmer
  g.add(box([0.047, 0.022, 0.011], mat(0xdfe8ee, { transparent: true, opacity: 0.25, depthWrite: false })));  // clear heatshrink
  return g;
}

export function perfboard(w, d) {
  const t = label(`perf${w}${d}`, 256, 256, '#c8a46a', '#7a5a2a', [['· · · · · · · · · · · ·', 0.08], ['· · · · · · · · · · · ·', 0.08], ['· · · · · · · · · · · ·', 0.08], ['· · · · · · · · · · · ·', 0.08], ['· · · · · · · · · · · ·', 0.08]]);
  return pcb(w, d, 0xc8a46a, t);
}

// --- power ----------------------------------------------------------------------------
// MDDS30 as photographed: finned heatsink + 4 caps on top, 6-way screw block on the
// +X edge, printed bottom plate carrying the DIP table (101.6 x 96.5 x 42 with the plate).
export function mdds30() {
  const g = new THREE.Group(), fa = 0.0965, lat = 0.1016;
  const plate = label('mdds30', 512, 512, '#121212', '#f4f4f4', [
    ['MRB  MRA  VB+  VB-  MLA  MLB', 0.07], ['WARNING: No Polarity Protection!', 0.05, '#ccc', 400], ['Cytron', 0.1], ['SmartDriveDuo-30', 0.1], ['', 0.26],
    ['DIP 1-2 RC=00 · 3-4 INDEP=11 · 5 LIN=0', 0.05, '#ccc', 400], ['6 RC=0 · 7-8 SLA=10', 0.05, '#ccc', 400]]);
  g.add(at(labelled([fa, lat, 0.003], 0x121212, plate), 0, 0, -0.0195));                            // bottom plate (label faces up in the sim so it can be read)
  g.add(at(box([fa, lat, 0.0016], mat(0x14181a)), 0, 0, -0.012));                                    // PCB
  const st = mat(0xc8ccd0, { metalness: 0.9, roughness: 0.25 });
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(at(cyl(0.0025, 0.008, st), x * (fa / 2 - 0.005), y * (lat / 2 - 0.005), -0.016));
  const hs = mat(0x111214, { roughness: 0.45, metalness: 0.3 });
  g.add(at(box([0.062, 0.078, 0.004], hs), -0.012, 0, -0.009));                                     // heatsink base
  for (let i = 0; i < 13; i++) g.add(at(box([0.062, 0.0018, 0.024], hs), -0.012, (i - 6) * 0.006, 0.005));   // fins
  for (let i = 0; i < 4; i++) {                                                                      // 4 bulk caps
    g.add(at(cyl(0.0063, 0.013, mat(0x1a1a1a)), 0.031, (i - 1.5) * 0.017, -0.0045));
    g.add(at(cyl(0.0058, 0.0006, mat(0xbfc4c8, { metalness: 0.8 })), 0.031, (i - 1.5) * 0.017, 0.0022));
  }
  for (let i = 0; i < 6; i++) {                                                                      // terminal block on the +X edge
    g.add(at(box([0.01, 0.0095, 0.012], mat(0x161616)), fa / 2 - 0.005, (i - 2.5) * 0.0105, -0.005));
    g.add(at(cyl(0.0022, 0.002, st), fa / 2 - 0.005, (i - 2.5) * 0.0105, 0.002));
  }
  for (const y of [0.03, 0.02]) g.add(at(box([0.006, 0.008, 0.006], mat(0xf0f0f0)), -fa / 2 + 0.006, y, -0.008));   // RC inputs (white JST)
  return g;
}

// Automotive relay on its socket with pigtails. pins 5 = SPDT (#7, 70 A), 4 = SPST-NO (#8a, 40 A).
export function relay(pins = 5) {
  const g = new THREE.Group();
  const t = label(`relay${pins}`, 256, 256, '#151515', '#ddd', pins === 5
    ? [['KKA-B8', 0.14], ['COIL:12VDC', 0.12], ['70A/14VDC', 0.12], ['30 87 87a 85 86', 0.1, '#9cf']]
    : [['KKA-V4', 0.14], ['NO 40A 14VDC', 0.12], ['30 87 85 86', 0.1, '#9cf']]);
  g.add(at(labelledFront([0.028, 0.028, 0.03], 0x151515, t), 0, 0, 0.006));
  g.add(at(box([0.03, 0.03, 0.012], mat(0x0c0c0c)), 0, 0, -0.015));
  const colours = pins === 5 ? [0xd02020, 0xe8c020, 0x2850d0, 0xf0f0f0, 0xe8c020] : [0xd02020, 0xe8c020, 0xf0f0f0, 0x111111];
  colours.forEach((c, i) => g.add(at(cyl(0.0011, 0.03, mat(c), 'z', 8), (i - (colours.length - 1) / 2) * 0.005, 0.012, -0.036)));
  return g;
}

export function bladeFuse(amps) {
  const g = new THREE.Group();
  g.add(box([0.026, 0.012, 0.016], blackPlastic()));
  g.add(at(box([0.019, 0.005, 0.012], mat(amps >= 25 ? 0xe8e8e8 : 0xc8a070, { transparent: true, opacity: 0.85 })), 0, 0, 0.012));
  return g;
}

// Barrier terminal strip (JOTB, M4): n poles across X, an upper and a lower screw per pole.
export function terminalBlock(n = 4) {
  const g = new THREE.Group(), pitch = 0.011, w = n * pitch + 0.008, st = silver();
  g.add(at(box([w, 0.025, 0.012], blackPlastic()), 0, 0, 0));
  for (let i = 0; i <= n; i++) g.add(at(box([0.0015, 0.025, 0.006], blackPlastic()), (i - n / 2) * pitch, 0, 0.009));   // barrier ribs
  for (let i = 0; i < n; i++) for (const y of [0.0065, -0.0065]) g.add(at(cyl(0.0035, 0.003, st), (i - (n - 1) / 2) * pitch, y, 0.0075));
  g.add(at(box([w - 0.006, 0.004, 0.0005], mat(0xf0f0f0)), 0, 0, 0.0062));   // white marking strip
  return g;
}

export function xt60() {
  const g = new THREE.Group(), y = mat(0xf0b020);
  g.add(at(box([0.016, 0.008, 0.016], y), -0.008, 0, 0)); g.add(at(box([0.016, 0.008, 0.016], y), 0.008, 0, 0));
  return g;
}

export function lifepo4() {
  const g = new THREE.Group();
  const t = label('slb1206', 512, 320, '#111', '#fff', [['Santa Li', 0.14, '#6fd14a'], ['SLB 1206', 0.22], ['LiFePO4 · 12.8V 6Ah', 0.12], ['Deep Cycle Battery', 0.1, '#6fd14a']]);
  const side = mat(0x111111), face = mat(0xffffff, { map: t });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.151, 0.065, 0.094), [side, side, face, side, side, side]));   // label on +Y
  g.add(at(box([0.008, 0.012, 0.004], mat(0xb03030)), 0.06, 0, 0.049)); g.add(at(box([0.008, 0.012, 0.004], mat(0x222222)), -0.06, 0, 0.049));
  return g;
}

// Stock AGM 12 V 4.5 Ah with the red/white connector and warning label (photo n2).
export function stockBattery() {
  const g = new THREE.Group();
  const t = label('agm', 256, 256, '#141414', '#fff', [['⚠ WARNING', 0.16, '#fff', 800], ['', 0.1], ['12V 4.5Ah', 0.16], ['AGM', 0.14]]);
  g.add(labelled([0.07, 0.09, 0.10], 0x161616, t));
  g.add(at(box([0.012, 0.008, 0.01], mat(0xd02020)), 0.015, 0.02, 0.055));
  g.add(at(box([0.012, 0.008, 0.01], mat(0xf0f0f0)), -0.015, 0.02, 0.055));
  return g;
}

export function stockEcu() {
  const t = label('ecu', 256, 256, '#121212', '#ddd', [['JR1630RX-12V', 0.14], ['2.4G RX + controller', 0.1], ['DC12V 20A max', 0.1]]);
  return labelled([0.08, 0.12, 0.04], 0x121212, t);
}

// --- sensors --------------------------------------------------------------------------
// RPLIDAR A2M4-R2 (DFR0445 box, photo 2026-10-28) — NOT the A1M8 the order log names.
// Ø76 x 41 mm round puck, red band at the base. Origin = scan centre (est 28 mm above the base).
export function lidarA2() {
  const g = new THREE.Group(), dark = mat(0x26282c, { roughness: 0.3 });
  g.add(at(cyl(0.038, 0.016, mat(0x1a1b1e), 'z', 48), 0, 0, -0.02));                                 // fixed base
  g.add(at(cyl(0.0383, 0.003, mat(0xa01818, { roughness: 0.3 }), 'z', 48), 0, 0, -0.011));           // red band
  const rotor = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.024, 48), dark);
  dome.rotation.x = Math.PI / 2; rotor.add(at(dome, 0, 0, 0.002));
  rotor.add(at(box([0.004, 0.03, 0.012], mat(0x0a0a0a, { metalness: 0.5, roughness: 0.1 })), 0.035, 0, 0.0));   // optical window
  rotor.add(at(labelled([0.03, 0.012, 0.0005], 0x26282c, label('rplidar', 256, 96, '#26282c', '#9aa0a6', [['RPLIDAR', 0.6]])), 0, 0, 0.0142));
  g.add(rotor);
  g.userData.rotor = rotor;
  return g;
}

export function webcam() {
  const g = new THREE.Group(), b = mat(0x1b1c1f, { roughness: 0.35 });
  g.add(box([0.028, 0.09, 0.028], b));
  g.add(at(cyl(0.011, 0.004, mat(0x30343a, { metalness: 0.6 }), 'x'), 0.0155, 0, 0));
  g.add(at(cyl(0.007, 0.002, mat(0x0a1530, { metalness: 0.8, roughness: 0.05 }), 'x'), 0.0175, 0, 0));
  g.add(at(box([0.03, 0.03, 0.004], b), -0.004, 0, -0.016));                                         // clip foot
  return g;
}

// Drive-hub magnet carrier: Ø77.9 / Ø63.9 PETG ring, 18 axial Ø5x2 magnets. Axis along Y.
export function magnetRing() {
  const g = new THREE.Group();
  const shape = new THREE.Shape(); shape.absarc(0, 0, 0.03895, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.03195, 0, Math.PI * 2, true); shape.holes.push(hole);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false, curveSegments: 48 }), mat(0x1e3f8a));
  body.geometry.translate(0, 0, -0.003); body.rotation.x = Math.PI / 2;
  g.add(body);
  const m = mat(0xcfd3d8, { metalness: 0.9, roughness: 0.2 });
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, d = cyl(0.0025, 0.002, m, 'x', 12);
    d.rotation.set(0, -a, Math.PI / 2);   // disc face points radially
    g.add(at(d, 0.0379 * Math.cos(a), 0, 0.0379 * Math.sin(a)));
  }
  return g;
}

// Two TO-92 latches 6.80 mm apart in one printed bracket, faces down at the ring.
export function hallBracket() {
  const g = new THREE.Group();
  g.add(at(box([0.03, 0.012, 0.008], mat(0x1e3f8a)), 0, 0, 0.004));
  for (const s of [1, -1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 16, 1, false, 0, Math.PI), mat(0x111111));
    t.rotation.x = Math.PI / 2; g.add(at(t, s * 0.0034, 0, -0.002));
  }
  return g;
}

// Kingpin magnet cap (Ø21.7 x 12.7 PETG, Ø4 diametric magnet) + AS5600 above on a bracket.
export function steeringSensor() {
  const g = new THREE.Group();
  g.add(at(cyl(0.01085, 0.0127, mat(0x1e3f8a)), 0, 0, 0));
  g.add(at(cyl(0.002, 0.0017, mat(0xcfd3d8, { metalness: 0.9 })), 0, 0, 0.0065));
  const s = as5600(); s.rotation.x = Math.PI; g.add(at(s, 0, 0, 0.0095));           // chip faces down at the magnet
  g.add(at(box([0.004, 0.03, 0.03], mat(0x1e3f8a)), 0.014, -0.012, 0.022));          // bracket to chassis
  return g;
}

// --- human interface ----------------------------------------------------------------------
export function estop() {
  const g = new THREE.Group();
  g.add(at(box([0.06, 0.06, 0.004], mat(0xf2c200)), 0, 0, 0));                             // yellow PETG plate (ISO 13850)
  g.add(at(cyl(0.013, 0.006, mat(0xb8bcc0, { metalness: 0.8, roughness: 0.3 })), 0, 0, 0.005));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.02, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd01818, { roughness: 0.35 }));
  head.rotation.x = Math.PI / 2; head.scale.set(1, 0.45, 1); g.add(at(head, 0, 0, 0.009));
  g.add(at(cyl(0.012, 0.03, mat(0x111111)), 0, 0, -0.017));
  for (const s of [1, -1]) g.add(at(box([0.02, 0.012, 0.018], mat(0xdfe6ea, { transparent: true, opacity: 0.6 })), 0, s * 0.008, -0.04));   // NC blocks, split
  return g;
}

export function receiver() {
  const g = new THREE.Group();
  const t = label('ia6b', 256, 140, '#141414', '#eee', [['FS-iA6B', 0.3, '#6fd14a'], ['2.4GHz 6CH · i-BUS', 0.14]]);
  g.add(labelled([0.047, 0.026, 0.015], 0x141414, t));
  g.add(at(header(7, 3, true), 0.016, 0, 0.004));
  // Two antenna leads leave the rear end and splay 90° apart, as FlySky asks them to be mounted.
  const ant = mat(0x222222), len = 0.09;
  for (const s of [1, -1]) {
    const th = Math.PI + s * Math.PI / 4, a = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, len, 6), ant);
    a.rotation.z = th - Math.PI / 2;                                  // cylinder +Y -> direction th in the XY plane
    g.add(at(a, -0.0235 + Math.cos(th) * len / 2, s * 0.004 + Math.sin(th) * len / 2, 0.004));
  }
  return g;
}

// Laptop placed with the KEYBOARD toward the vehicle's rear and the hinge forward, so the
// open screen faces -X: someone walking behind the car reads it. Lean is kept small because
// the mast post stands ~3 cm in front of the hinge.
export function laptop(lean = 8 * Math.PI / 180) {
  const g = new THREE.Group(), D = 0.23, W = 0.33, T = 0.018, H = 0.21;
  const shell = mat(0x2b2e33, { metalness: 0.5, roughness: 0.35 });
  const kb = label('kbd', 512, 360, '#202327', '#555b63', [['▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭', 0.12], ['▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭', 0.12], ['▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭ ▭', 0.12], ['▭ ▭ ▭ ▭ ▭▭▭▭▭ ▭ ▭ ▭', 0.12], ['', 0.1], ['▭▭▭▭', 0.18]]);
  const base = new THREE.Mesh(new THREE.BoxGeometry(D, W, T), [shell, shell, shell, shell, mat(0xffffff, { map: kb }), shell]);
  base.material[4].map.rotation = Math.PI / 2; base.material[4].map.center.set(0.5, 0.5);
  g.add(base);
  const screen = label('screen', 640, 400, '#0d1117', '#c9d1d9', [['rviz2 — /map  /scan  /tf', 0.1, '#58a6ff'], ['', 0.06],
    ['· · · ·  ·  · · · · ·  · ·', 0.1, '#ff4d4d'], ['   ▲ MITT', 0.12, '#3fb950'], ['· ·   · · ·  ·', 0.1, '#ff4d4d'], ['', 0.06],
    ['/mitt/dbw/status 50 Hz · mode AUTONOMOUS', 0.08, '#8b949e']]);
  const lid = box([0.006, W, H], shell);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.02, H - 0.02), mat(0xffffff, { map: screen, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 0.35 }));
  disp.rotation.set(Math.PI / 2, -Math.PI / 2, 0);   // faces -X, reads upright from behind the car
  lid.add(at(disp, -0.0032, 0, 0));
  const hinge = at(new THREE.Group(), D / 2 - 0.004, 0, T / 2);
  hinge.add(at(lid, 0, 0, H / 2));
  hinge.rotation.y = lean;                       // top leans forward, away from the viewer behind
  g.add(hinge);
  return g;
}

// --- stock drivetrain -----------------------------------------------------------------
// Sealed gearbox + RS-3x0 can. The white lobed output hub faces +Y (the wheel) when side = +1.
// Photos 2026-11-08: drive gearboxes are blue-grey, the steering one black; lobe count unverified.
export function gearbox(side = 1, can = 'RS-390', housing = 0x2a2a2a, hubD = 0.0628) {
  const g = new THREE.Group();
  g.add(box([0.075, 0.035, 0.075], mat(housing)));
  const c = cyl(0.0145, 0.045, mat(0xb8bcc2, { metalness: 0.8, roughness: 0.3 }), 'x');
  g.add(at(c, 0.05, -side * 0.004, 0.02));
  g.add(at(cyl(hubD / 2, 0.012, mat(0xf2f2f2, { roughness: 0.5 }), 'y', 6), 0, side * 0.023, 0));   // lobed hub, crest dia
  g.add(at(labelled([0.03, 0.001, 0.012], 0xb8bcc2, label(`can${can}`, 256, 96, '#b8bcc2', '#222', [[can, 0.5]])), 0.05, -side * 0.004 + 0.0146, 0.02));
  return g;
}

export function coilSpring() {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 7; pts.push(new THREE.Vector3(0.016 * Math.cos(a), 0.016 * Math.sin(a), -0.05 + i / 120 * 0.1)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.0025, 6), mat(0x222222, { metalness: 0.6 })));
  g.add(cyl(0.007, 0.11, mat(0xb8bcc2, { metalness: 0.8 })));
  return g;
}

// Translucent printed enclosure (PETG deep blue) for the power / logic boxes.
export function enclosure([x, y, z]) {
  const g = new THREE.Group();
  const shell = box([x, y, z], mat(0x2a55b0, { transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.3 }));
  g.add(shell);
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry), new THREE.LineBasicMaterial({ color: 0x7aa0ff })));
  return g;
}
