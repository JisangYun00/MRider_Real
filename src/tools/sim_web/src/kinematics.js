// Pure vehicle maths — no three.js, so node can test it (test/kinematics.test.mjs).

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Move `cur` toward `target` at most `rate * dt` — the steering servo's slew limit.
export const slew = (cur, target, rate, dt) => cur + clamp(target - cur, -rate * dt, rate * dt);

// Bicycle model, exact arc integration about the rear-axle centre (base_link).
export function bicycleStep(s, v, delta, L, dt) {
  const w = v * Math.tan(delta) / L;
  if (Math.abs(w) < 1e-9) return { x: s.x + v * dt * Math.cos(s.yaw), y: s.y + v * dt * Math.sin(s.yaw), yaw: s.yaw };
  const yaw = s.yaw + w * dt, R = v / w;
  return { x: s.x + R * (Math.sin(yaw) - Math.sin(s.yaw)), y: s.y - R * (Math.cos(yaw) - Math.cos(s.yaw)), yaw };
}

export const turnRadius = (L, delta) => L / Math.tan(Math.abs(delta));

// Ideal Ackermann road-wheel angles for a bicycle angle `delta` (+ = left).
// The real car gets these from a fixed linkage, so treat them as the target shape.
export function ackermann(delta, L, track) {
  if (Math.abs(delta) < 1e-9) return { left: 0, right: 0 };
  const R = L / Math.tan(delta);
  return { left: Math.atan(L / (R - track / 2)), right: Math.atan(L / (R + track / 2)) };
}

// The real steering linkage, top view, kingpins at (0, +-ky). Each steering arm (length `arm`)
// reaches `dx` forward and leans inward to the tie rod (length `rod`). Given the left road-wheel
// angle (+ = left), returns the right one the rigid tie rod forces, plus both rod ends.
export function linkage(thL, { ky, arm, rod, dx }) {
  const iy = ky - rod / 2;                                  // inward lean of each arm at rest
  const EL = [dx * Math.cos(thL) + iy * Math.sin(thL), ky + dx * Math.sin(thL) - iy * Math.cos(thL)];
  const K = [0, -ky], d = Math.hypot(EL[0] - K[0], EL[1] - K[1]);
  const a = (arm * arm - rod * rod + d * d) / (2 * d), h = Math.sqrt(Math.max(0, arm * arm - a * a));
  const ux = (EL[0] - K[0]) / d, uy = (EL[1] - K[1]) / d, px = K[0] + a * ux, py = K[1] + a * uy;
  const rest = [dx, -ky + iy];                              // pick the circle intersection nearest rest
  const ER = [[px - h * uy, py + h * ux], [px + h * uy, py - h * ux]]
    .reduce((b, c) => (Math.hypot(c[0] - rest[0], c[1] - rest[1]) < Math.hypot(b[0] - rest[0], b[1] - rest[1]) ? c : b));
  return { right: Math.atan2(ER[1] - K[1], ER[0] - K[0]) - Math.atan2(iy, dx), EL, ER };
}

// Mass-weighted centre of mass height from [{mass, z}].
export const comHeight = (items) => items.reduce((a, p) => a + p.mass * p.z, 0) / items.reduce((a, p) => a + p.mass, 0);

// Static rollover threshold: lateral acceleration (m/s^2) at which the inner wheels lift.
export const tipAccel = (track, h, g = 9.81) => g * (track / 2) / h;
