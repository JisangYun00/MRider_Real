import assert from 'node:assert/strict';
import { bicycleStep, turnRadius, ackermann, slew, comHeight, tipAccel, linkage } from '../src/kinematics.js';

const L = 0.63, d = 22.5 * Math.PI / 180;
// R_min matches the course number (software.md: 0.63 / tan 22.5 = 1.52 m)
assert.ok(Math.abs(turnRadius(L, d) - 1.521) < 1e-3);

// Driving a full circle at full lock returns to the start
let s = { x: 0, y: 0, yaw: 0 };
const R = turnRadius(L, d), v = 0.5, T = 2 * Math.PI * R / v, n = 2000;
for (let i = 0; i < n; i++) s = bicycleStep(s, v, d, L, T / n);
assert.ok(Math.hypot(s.x, s.y) < 1e-6, 'circle closes');
// ...and its centre is to the left of the rear axle (left turn)
s = bicycleStep({ x: 0, y: 0, yaw: 0 }, v, d, L, T / 2);
assert.ok(Math.abs(s.y - 2 * R) < 1e-6 && Math.abs(s.x) < 1e-6, 'half circle lands 2R to the left');

// Ackermann: on a left turn the inner (left) wheel steers more
const a = ackermann(d, L, 0.46);
assert.ok(a.left > d && a.right < d);
assert.deepEqual(ackermann(0, L, 0.46), { left: 0, right: 0 });

// Steering linkage (measured 290 mm rod, 55 mm arms): straight at rest, rod length kept, both wheels turn the same way
const lk = { ky: 0.17, arm: 0.055, rod: 0.29, dx: Math.sqrt(0.055 ** 2 - (0.17 - 0.145) ** 2) };
assert.ok(Math.abs(linkage(0, lk).right) < 1e-9, 'straight at rest');
for (const th of [-0.27, -0.1, 0.1, 0.27]) {
  const q = linkage(th, lk);
  assert.ok(Math.abs(Math.hypot(q.EL[0] - q.ER[0], q.EL[1] - q.ER[1]) - lk.rod) < 1e-9, 'tie rod stays 290 mm');
  assert.ok(Math.sign(q.right) === Math.sign(th), 'both wheels turn the same way');
}

assert.equal(slew(0, 1, 1, 0.1), 0.1);
assert.equal(slew(0.95, 1, 1, 0.1), 1);
assert.equal(comHeight([{ mass: 1, z: 0 }, { mass: 1, z: 1 }]), 0.5);
assert.ok(Math.abs(tipAccel(0.46, 0.23) - 9.81) < 1e-9);

// every wire in the diagram lands on a real pin, and every step renders
const { schematicSVG, _nets, _blocks } = await import('../src/schematic.js');
const pins = new Set(_blocks.flatMap((bk) => bk.pins.map((pn) => `${bk.id}.${pn[0]}`)));
for (const n of _nets) for (const end of [n[0], n[1]]) assert.ok(pins.has(end), `unknown pin ${end}`);
const { CSTEPS } = await import('../src/circuit.js');
for (let st = 0; st < CSTEPS.length; st++) assert.ok(schematicSVG(st).startsWith('<svg'));
for (const n of _nets) assert.ok(n[3] >= 0 && n[3] < CSTEPS.length, `wire ${n[0]} → ${n[1]} names step ${n[3]}`);

// the 3D wiring view draws every diagram block on a real 3D part, and every wire has a tooltip
const { PART_OF, wireInfo } = await import('../src/schematic.js');
const { PARTS, INNER } = await import('../src/config.js');
const ids = new Set([...PARTS.map((p) => p.id), ...Object.values(INNER).flat().map((c) => c.id)]);
for (const bk of _blocks) for (const pid of PART_OF[bk.id] || [bk.id]) assert.ok(ids.has(pid), `no 3D part for diagram block ${bk.id}`);
_nets.forEach((_, i) => assert.ok(wireInfo(i).from && wireInfo(i).to));
// every wired pin lands on a real terminal in the 3D wiring (a typo would silently fall back to a side stub)
const { TERM } = await import('../src/terminals.js');
const ENDS = new Set(['ring', 'fork', 'spade', 'butt', 'ferrule', 'servo', 'pin', 'microfit', 'usb', 'solder', 'term2', 'lead']);
for (const n of _nets) for (const ref of [n[0], n[1]]) {
  const [id, pn] = ref.split('.'), t = TERM[id]?.[pn];
  assert.ok(t, `wired pin ${ref} has no 3D terminal`);
  assert.ok(ENDS.has(t[4]) && t[3].length === 3, `terminal ${ref} has a bad end or direction`);
}
console.log('kinematics + schematic ok');
