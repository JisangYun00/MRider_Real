import assert from 'node:assert/strict';
import { bicycleStep, turnRadius, ackermann, slew, comHeight, tipAccel } from '../src/kinematics.js';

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

assert.equal(slew(0, 1, 1, 0.1), 0.1);
assert.equal(slew(0.95, 1, 1, 0.1), 1);
assert.equal(comHeight([{ mass: 1, z: 0 }, { mass: 1, z: 1 }]), 0.5);
assert.ok(Math.abs(tipAccel(0.46, 0.23) - 9.81) < 1e-9);

// every wire in the diagram lands on a real pin, and every step renders
const { schematicSVG, _nets, _blocks } = await import('../src/schematic.js');
const pins = new Set(_blocks.flatMap((bk) => bk.pins.map((pn) => `${bk.id}.${pn[0]}`)));
for (const n of _nets) for (const end of [n[0], n[1]]) assert.ok(pins.has(end), `unknown pin ${end}`);
for (let st = 0; st <= 9; st++) assert.ok(schematicSVG(st).startsWith('<svg'));
console.log('kinematics + schematic ok');
