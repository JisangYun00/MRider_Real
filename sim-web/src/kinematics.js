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

// Mass-weighted centre of mass height from [{mass, z}].
export const comHeight = (items) => items.reduce((a, p) => a + p.mass * p.z, 0) / items.reduce((a, p) => a + p.mass, 0);

// Static rollover threshold: lateral acceleration (m/s^2) at which the inner wheels lift.
export const tipAccel = (track, h, g = 9.81) => g * (track / 2) / h;
