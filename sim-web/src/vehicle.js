// MITT body, wheels and fitted parts — all in base_link (rear axle on ground, X fwd, Z up).
// Body detail follows the product photos and the black car photographed 2026-10-28 (부품리스트/).
import * as THREE from 'three';
import { V, PARTS, INNER } from './config.js';
import * as P from './parts.js';
import { mat, box, at, cyl } from './parts.js';
import { label, tread, chequer, slats, mesh, floorMat } from './textures.js';

// Side silhouette traced off the product side photo, as [X, Z]. Fore-aft points are
// expressed from the axle or the overhang they belong to, so a re-measured wheelbase
// stretches the cabin rather than the hood.
export function profile() {
  const L = V.wheelbase, F = L + V.front_overhang, R = -V.rear_overhang, r = V.wheel_r;
  const pts = [[F - 0.028, 0.121]];
  const arch = (cx, zFront, zRear) => {
    const ra = 0.125, a0 = Math.asin((zFront - r) / ra), a1 = Math.PI - Math.asin((zRear - r) / ra);
    for (let i = 0; i <= 16; i++) { const a = a0 + (a1 - a0) * i / 16; pts.push([cx + ra * Math.cos(a), r + ra * Math.sin(a)]); }
  };
  arch(L, 0.121, 0.077);              // front arch: bumper -> sill
  arch(0, 0.077, 0.131);              // rear arch: sill -> rear bumper
  pts.push([R + 0.005, 0.131], [R, V.beltline_z],
    [L - 0.16, V.beltline_z], [L - 0.13, 0.353],             // cowl
    [L - 0.11, 0.389], [L - 0.07, 0.392], [L - 0.056, 0.348], // windscreen frame
    [L - 0.032, 0.345], [F - 0.03, 0.323], [F - 0.005, 0.299], [F, 0.17]);
  return pts;
}

// Keep the part of polygon `pts` with p[axis] >= v (keepGreater) or <= v. Sutherland–Hodgman.
function clip(pts, axis, v, keepGreater) {
  const inside = (p) => keepGreater ? p[axis] >= v : p[axis] <= v;
  const cut = (a, b) => { const t = (v - a[axis]) / (b[axis] - a[axis]); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; };
  const out = [];
  pts.forEach((cur, i) => {
    const prev = pts[(i + pts.length - 1) % pts.length];
    if (inside(cur)) { if (!inside(prev)) out.push(cut(prev, cur)); out.push(cur); } else if (inside(prev)) out.push(cut(prev, cur));
  });
  return out;
}

// Extrude an [X, Z] outline across Y, centred on y0, edges rounded by `bev` without
// growing past the outline (bevelOffset = -bevelSize), so dimensions stay true.
function extrude(pts, width, m, y0 = 0, bev = 0.006) {
  const bt = Math.min(bev, width / 4);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))),
    { depth: width - 2 * bt, bevelEnabled: bev > 0, bevelThickness: bt, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3 });
  g.translate(0, 0, bt);
  g.rotateX(Math.PI / 2);              // shape Y -> world Z, extrusion -> world -Y
  g.translate(0, y0 + width / 2, 0);
  return new THREE.Mesh(g, m);
}

// A straight rod between two points.
function rod(a, b, rad, m) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), c = cyl(rad, va.distanceTo(vb), m, 'y', 12);
  c.position.copy(va).add(vb).multiplyScalar(0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return c;
}

// Rounded tyre (lathe) with tread; axis Y.
function tyre(R, w) {
  const ri = R * 0.66, hw = w / 2, rs = 0.012, pts = [new THREE.Vector2(ri, -hw)];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(R - rs + rs * Math.cos(a), -hw + rs + rs * Math.sin(a))); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(R - rs + rs * Math.cos(a), hw - rs + rs * Math.sin(a))); }
  pts.push(new THREE.Vector2(ri, hw));
  const t = tread().clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mat(0xffffff, { map: t, roughness: 0.9, side: THREE.DoubleSide }));
}

// The road wheels on our cars are plain black discs with a centre cap (photo n4) —
// the five-spoke design in the product shots is only on the spare.
function roadWheel() {
  const g = new THREE.Group(), R = V.wheel_r, w = V.wheel_w;
  g.add(tyre(R, w));
  const disc = mat(0x101010, { roughness: 0.25, metalness: 0.2 });
  g.add(cyl(R * 0.67, w * 0.92, disc, 'y', 40));
  for (const s of [1, -1]) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(R * 0.5, 0.0025, 6, 40), mat(0x262626));
    groove.rotation.x = Math.PI / 2; g.add(at(groove, 0, s * w * 0.46, 0));
    g.add(at(cyl(R * 0.2, 0.006, disc, 'y', 32), 0, s * w * 0.48, 0));
    g.add(at(cyl(0.008, 0.008, mat(0xc0c4c8, { metalness: 0.9, roughness: 0.2 }), 'y', 6), 0, s * w * 0.52, 0));   // nut
  }
  return g;
}

function spokedWheel() {
  const g = new THREE.Group(), R = V.spare_r, w = 0.06;
  g.add(tyre(R, w));
  const rim = mat(0x111111, { roughness: 0.2, metalness: 0.3 });
  g.add(cyl(R * 0.62, w * 0.5, mat(0x1c1c1c), 'y', 32));
  for (let i = 0; i < 5; i++) { const s = box([R * 1.18, w * 0.6, 0.016], rim); s.rotation.y = i * Math.PI * 2 / 5; g.add(s); }
  g.add(cyl(R * 0.18, w * 0.7, rim, 'y', 24));
  return g;
}

const BUILD = {
  stockBattery: P.stockBattery, stockEcu: P.stockEcu, coilSpring: P.coilSpring, gearbox: P.gearbox,
  lidarA2: P.lidarA2, webcam: P.webcam, bno085: P.bno085, hallBracket: P.hallBracket, magnetRing: P.magnetRing,
  steeringSensor: P.steeringSensor, mdds30: P.mdds30, estop: P.estop, laptop: P.laptop, lifepo4: P.lifepo4,
  relay: P.relay, ubec: P.ubec, teensy: P.teensy, pololu2806: P.pololu2806, receiver: P.receiver,
  xt60: P.xt60, fuse: P.bladeFuse, perf: P.perfboard,
  lid: () => box([V.lid.fa, V.lid.lat, V.lid.t], mat(0xd9b98a, { roughness: 0.8 })),
  tray: () => box([0.235, 0.48, 0.012], mat(0xd9b98a, { roughness: 0.8 })),
};

export function buildVehicle(bodyColor = 0xf2f2f2) {
  const car = new THREE.Group(), dark = bodyColor < 0x404040;
  const paint = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06 });
  const trim = mat(0x2d2f32, { roughness: 0.7 }), black = mat(0x0f0f10, { roughness: 0.4 });
  const L = V.wheelbase, F = L + V.front_overhang, R = -V.rear_overhang, hw = V.body_w / 2, r = V.wheel_r;
  const Pf = profile(), b = V.bay;
  const parts = {};

  // --- shell -------------------------------------------------------------------
  const body = new THREE.Group();
  for (const s of [1, -1]) body.add(extrude(Pf, 0.03, paint, s * (hw - 0.015)));
  body.add(extrude(clip(Pf, 0, V.footwell_front, true), V.body_w, paint, 0, 0.016));            // nose + hood, rounded edges
  body.add(extrude(clip(clip(Pf, 0, L - 0.16, true), 1, 0.24, true), V.body_w - 0.004, paint));  // dash + windscreen frame
  body.add(extrude(clip(Pf, 0, R + 0.05, false), V.body_w, paint, 0, 0.012));                   // tail
  body.add(extrude(clip(Pf, 1, 0.155, false), V.body_w + 0.012, trim, 0, 0.004));                // two-tone lower trim
  // fender flares
  for (const s of [1, -1]) for (const cx of [0, L]) {
    const g = new THREE.TorusGeometry(0.128, 0.011, 8, 32, Math.PI + 0.36);
    g.rotateZ(-0.18); g.rotateX(Math.PI / 2);
    body.add(at(new THREE.Mesh(g, trim), cx, s * (hw + 0.002), r));
  }

  // --- interior: floor, bay rim deck, bay walls, dash face, steering ------------
  const inner = dark ? mat(0x121212, { roughness: 0.7 }) : mat(0xe4e4e4, { roughness: 0.6 });
  const floorM = dark ? mat(0xffffff, { map: floorMat() }) : inner;
  const x0 = R + 0.05, floorL = V.footwell_front - x0;
  body.add(at(box([floorL, V.body_w - 0.06, 0.02], floorM), x0 + floorL / 2, 0, 0.09));
  const bx0 = b.x - b.fa / 2, backL = bx0 - x0;
  body.add(at(box([backL, V.body_w - 0.06, 0.012], inner), bx0 - backL / 2, 0, V.rim_z));
  for (const s of [1, -1]) {
    const w = (V.body_w - 0.06 - b.lat) / 2;
    body.add(at(box([b.fa, w, 0.012], inner), b.x, s * (b.lat / 2 + w / 2), V.rim_z));
    body.add(at(box([b.fa, 0.006, b.depth], inner), b.x, s * b.lat / 2, V.rim_z - b.depth / 2));
    body.add(at(box([0.006, b.lat, b.depth], inner), b.x + s * b.fa / 2, 0, V.rim_z - b.depth / 2));
  }
  body.add(at(box([b.fa, b.lat, 0.006], inner), b.x, 0, V.rim_z - b.depth));
  const dashFace = label('dash', 512, 128, '#111', '#bbb', [['◉  ◉  ▭ USB  ◎  ◉  ◉', 0.4, '#9aa'], ['MP3  ·  LIGHT  ·  HI/LO  ·  POWER', 0.2, '#888', 500]]);
  const df = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.065), mat(0xffffff, { map: dashFace }));
  df.rotation.set(Math.PI / 2, -Math.PI / 2, 0);   // faces the driver (-X)
  body.add(at(df, L - 0.162, 0, 0.29));
  const sw = new THREE.Group();
  sw.add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 40), black));
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, -Math.PI / 6]) { const s = box([0.09, 0.016, 0.008], black); s.rotation.z = a; s.position.set(0.045 * Math.cos(a), 0.045 * Math.sin(a), 0); sw.add(s); }
  sw.add(labelledHub());
  sw.rotation.y = -0.55; body.add(at(sw, L - 0.2, 0, 0.41));
  body.add(rod([L - 0.14, 0, 0.3], [L - 0.2, 0, 0.405], 0.012, black));

  // --- front ---------------------------------------------------------------------
  const plate = (key, text, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: label(key, 512, 96, '#0d0d0d', '#e8e8e8', [[text, 0.6]]) }));
  const faceX = (m, x, y, z) => { m.rotation.set(Math.PI / 2, Math.PI / 2, 0); return at(m, x, y, z); };   // plane facing +X
  const faceNegX = (m, x, y, z) => { m.rotation.set(Math.PI / 2, -Math.PI / 2, 0); return at(m, x, y, z); };
  const glass = mat(0x0b0f14, { roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.85 });
  body.add(at(box([0.035, 0.40, 0.05], glass), L - 0.09, 0, 0.375));                                   // tinted windscreen
  body.add(at(box([0.014, 0.25, 0.03], black), F + 0.004, 0, 0.27));                                   // upper grille bar
  body.add(faceX(new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.028), mat(0xffffff, { map: slats('grille', 3) })), F + 0.0115, 0, 0.27));
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.009, 24), mat(0xc8ccd0, { metalness: 0.8, roughness: 0.25 }));
  logo.scale.set(1.8, 1, 1); body.add(faceX(logo, F + 0.0118, 0.04, 0.27));
  const defender = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.018), mat(0xffffff, { map: label('defender', 1024, 80, 'rgba(0,0,0,0)', dark ? '#9aa0a6' : '#4a4e52', [['D  E  F  E  N  D  E  R', 0.8]]), transparent: true }));
  defender.rotation.set(Math.PI / 2, Math.PI / 2, 0); defender.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -0.5);   // on the hood lip, facing forward-up
  body.add(at(defender, F - 0.012, 0, 0.312));
  const lamp = mat(0xe8f4ff, { emissive: 0xbfdcff, emissiveIntensity: 1.2 });
  for (const s of [1, -1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.004, 8, 28), lamp);
    ring.rotation.y = Math.PI / 2; body.add(at(ring, F + 0.004, s * 0.175, 0.272));
    body.add(at(cyl(0.015, 0.004, mat(0x18324f, { metalness: 0.7, roughness: 0.1 }), 'x'), F + 0.002, s * 0.175, 0.272));
    body.add(at(box([0.006, 0.02, 0.012], lamp), F + 0.003, s * 0.212, 0.28));                         // DRL tab
    body.add(at(box([0.01, 0.03, 0.012], mat(0x222222, { emissive: 0x666666, emissiveIntensity: 0.3 })), F + 0.009, s * 0.19, 0.19));   // fog
    // hood chequer plates (front corners) and side vents
    // hood vents: long black chequer strips running from each front corner diagonally back (white-car photos)
    const cq = box([0.15, 0.03, 0.003], mat(0xffffff, { map: chequer() }));
    cq.rotation.set(0, 0.1, -s * 0.5); body.add(at(cq, F - 0.085, s * 0.165, 0.334));
    const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.085), mat(0xffffff, { map: slats('vent', 8) }));
    vent.rotation.x = -s * Math.PI / 2; body.add(at(vent, L - 0.135, s * (hw + 0.001), 0.27));   // faces outward
    // door seam, handle, mirror
    body.add(at(box([0.002, 0.003, 0.165], trim), L - 0.17, s * (hw + 0.0005), 0.245));
    body.add(at(box([0.036, 0.008, 0.009], black), 0.12, s * (hw + 0.004), 0.29));
    body.add(at(box([0.035, 0.03, 0.045], black), L - 0.15, s * (hw + 0.04), 0.375));
    body.add(at(box([0.012, 0.04, 0.008], black), L - 0.15, s * (hw + 0.017), 0.355));
  }
  body.add(at(box([0.018, V.body_w - 0.01, 0.075], trim), F - 0.006, 0, 0.16));                         // lower bumper
  body.add(faceX(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.032), mat(0xffffff, { map: mesh() })), F + 0.0035, 0, 0.14));
  body.add(faceX(plate('lrF', 'LAND ROVER', 0.11, 0.022), F + 0.0036, 0, 0.183));

  // --- rear ----------------------------------------------------------------------------
  for (const s of [1, -1]) {
    body.add(at(box([0.006, 0.036, 0.14], black), R - 0.003, s * 0.205, 0.28));
    for (const z of [0.31, 0.268]) body.add(at(box([0.004, 0.024, 0.026], mat(0x8a0d0d, { emissive: 0x3a0000, roughness: 0.2 })), R - 0.006, s * 0.205, z));
    body.add(at(box([0.004, 0.06, 0.008], mat(0xb33a2a, { emissive: 0x200000 })), R - 0.016, s * 0.17, 0.135));
  }
  body.add(at(box([0.024, V.body_w - 0.01, 0.07], trim), R - 0.004, 0, 0.14));
  body.add(faceNegX(plate('lrR', 'LAND ROVER', 0.11, 0.022), R - 0.0165, 0, 0.165));
  car.add(body);
  // spare: two screws, comes off in step 6 to make room for the laptop
  const spare = spokedWheel(); spare.rotation.z = Math.PI / 2; car.add(at(spare, V.spare_x, 0, V.spare_z));
  car.add(underside(L, r));

  // the stock seat — only in step 0, it is what comes off
  const seat = new THREE.Group();
  seat.add(at(box([0.22, 0.36, 0.05], black), b.x, 0, V.rim_z + 0.03));
  seat.add(at(box([0.04, 0.30, 0.24], black), b.x - 0.13, 0, V.rim_z + 0.16));
  car.add(seat);

  // --- wheels + steering linkage ---------------------------------------------------
  const wheels = { rear: [], front: [], steer: [] };
  for (const s of [1, -1]) {
    const rw = roadWheel(); car.add(at(rw, 0, s * V.track / 2, r)); wheels.rear.push(rw);
    const pivot = at(new THREE.Group(), L, s * V.track / 2, r);
    const fw = roadWheel(); pivot.add(fw); car.add(pivot);
    const knuckle = mat(0x151515, { metalness: 0.6, roughness: 0.45 }), dy = s * (V.kingpin_y - V.track / 2);
    pivot.add(rod([0, dy, 0.025], [0, dy, 0], 0.006, knuckle));                                     // cranked stub axle
    pivot.add(rod([0, dy, 0], [0, -s * 0.004, 0], 0.006, knuckle));
    pivot.add(rod([0, dy, 0.012], [0.05, dy - s * 0.02, 0.012], 0.004, knuckle));                    // steering arm -> tie rod
    wheels.front.push(fw); wheels.steer.push(pivot);
  }
  car.add(rod([L - 0.04, V.track / 2 - 0.04, 0.1], [L - 0.04, -V.track / 2 + 0.04, 0.1], 0.004, mat(0x888888, { metalness: 0.7 })));   // link bar

  // --- mast: 2020 profile, as cut in 02-mechanical 2.7.2 --------------------------------
  const M = V.mast, z0 = V.rim_z + V.lid.t, alu = mat(0xc4c8ce, { metalness: 0.75, roughness: 0.3 }), p = M.profile;
  const mast = new THREE.Group();
  mast.add(at(box([M.rail_fa, p, p], alu), b.x, 0, z0 + p / 2));
  for (const s of [1, -1]) mast.add(at(box([p, M.stub_lat, p], alu), b.x, s * (p / 2 + M.stub_lat / 2), z0 + p / 2));
  mast.add(at(box([p, p, M.post], alu), b.x, 0, z0 + p + M.post / 2));
  mast.add(at(box([M.boom, p, p], alu), b.x + p / 2 + M.boom / 2, 0, z0 + p + M.boom_z));
  mast.add(at(cyl(0.022, 0.01, mat(0x1e3f8a)), b.x, 0, z0 + p + M.post + 0.005));                         // printed LiDAR cap
  const nah = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.12), mat(0xffffff, { map: label('nah', 64, 420, '#e0b800', '#111', [['N', 0.12], ['O', 0.12], ['T', 0.12], ['', 0.04], ['H', 0.12], ['A', 0.12], ['N', 0.12], ['D', 0.12], ['L', 0.12], ['E', 0.12]]) }));
  nah.rotation.set(Math.PI / 2, -Math.PI / 2, 0); mast.add(at(nah, b.x - p / 2 - 0.0005, 0, z0 + p + 0.15));
  mast.userData = { part: { name: '마스트 2020 프로파일 (기둥 500, 붐 150, 레일 165, 스텁 125×2)', ref: '#14b', src: 'meas' }, step: 2 };
  mast.traverse((o) => { o.userData.part = mast.userData.part; });
  car.add(mast);
  parts.mast = mast;

  // --- fitted parts ------------------------------------------------------------------------
  for (const pt of PARTS) {
    const o = pt.model === 'enclosure' ? P.enclosure(pt.size) : BUILD[pt.model](...(pt.args || []));
    if (pt.id === 'camera') o.rotation.y = -V.mast.cam_pitch;
    if (pt.rot) o.rotation.set(...pt.rot);
    at(o, ...pt.pos);
    o.userData = { ...o.userData, part: pt, step: pt.step };   // keep builder data (the LiDAR rotor)
    o.traverse((c) => { c.userData.part = pt; });
    for (const c of INNER[pt.id] || []) {
      const ci = BUILD[c.model](...(c.args || []));
      if (c.rot) ci.rotation.set(...c.rot);
      at(ci, ...c.at);
      const info = { ...c, ref: pt.ref, src: pt.src };
      ci.traverse((m) => { m.userData.part = info; });
      o.add(ci);
      parts[c.id] = ci;
    }
    car.add(o);
    parts[pt.id] = o;
  }
  for (const pt of PARTS) parts[pt.id].userData.home = parts[pt.id].position.clone();
  mast.userData.home = mast.position.clone();
  car.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { car, body, seat, spare, wheels, parts };
}

// What the underside photos show (2026-10-28): square steel tubes at the front, a kingpin
// housing above-inboard of each front wheel with a cranked stub axle dropping into the hub,
// a tie rod ahead of the axle with a slot in the middle for the steering crank pin, and a
// full-width steel rear axle. All placed from photos — est.
function underside(L, r) {
  const g = new THREE.Group(), steel = mat(0x151515, { metalness: 0.6, roughness: 0.45 }), ky = V.kingpin_y;
  g.add(at(box([0.02, 2 * ky, 0.02], steel), L - 0.02, 0, 0.125));                                   // lower cross tube
  g.add(at(box([0.02, 2 * ky + 0.04, 0.02], steel), L - 0.06, 0, 0.21));                             // upper cross tube
  for (const s of [1, -1]) {
    g.add(at(box([0.02, 0.02, 0.1], steel), L - 0.02, s * (ky - 0.02), 0.17));                       // uprights into the body
    g.add(at(cyl(0.013, 0.05, mat(0x1b1b1b)), L, s * ky, 0.15));                                     // kingpin housing
  }
  g.add(rod([L + 0.05, 0.15, 0.115], [L + 0.05, -0.15, 0.115], 0.006, steel));                       // tie rod
  g.add(at(box([0.03, 0.012, 0.006], steel), L + 0.05, 0, 0.115));                                   // centre slot
  g.add(rod([L + 0.05, 0, 0.17], [L + 0.05, 0.028, 0.17], 0.004, steel));                            // crank arm off the hub
  g.add(rod([L + 0.05, 0.028, 0.17], [L + 0.05, 0.004, 0.115], 0.004, steel));                       // crank pin into the slot
  g.add(rod([0, -V.track / 2 - 0.035, r], [0, V.track / 2 + 0.035, r], 0.006, mat(0x8a8d90, { metalness: 0.8 })));   // rear axle
  return g;
}

function labelledHub() {
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 24), [mat(0x111111), mat(0xffffff, { map: label('hub', 256, 256, '#111', '#ccc', [['DEFENDER', 0.18]]) }), mat(0x111111)]);
  hub.rotation.x = Math.PI / 2;
  return hub;
}

// Image-plane overlay of the product side photo, placed so its rear axle and ground line
// coincide with base_link. Scale = the same 1.017 px/mm the overhangs were measured at.
export function sidePhotoPlane(texture) {
  const pxPerM = 1017, W = 1000 / pxPerM, H = 1000 / 1015;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = Math.PI / 2;          // normal -> -Y, image up -> +Z
  m.scale.x = -1;                      // the photo is the car's LEFT side: front on the left
  m.position.set((770 - 500) / pxPerM, -0.33, (733 - 500) / 1015);  // rear axle px 770, ground px 733
  return m;
}
