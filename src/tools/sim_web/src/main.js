import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { V, PARTS, STEPS, DESC } from './config.js';
import { buildVehicle, sidePhotoPlane } from './vehicle.js';
import { CSTEPS, PINS, LEGEND, MODES } from './circuit.js';
import { schematicSVG, focusBox, SCH_W, SCH_H, _nets, _blocks, blockRect, wireInfo, PART_OF } from './schematic.js';
import { layoutSVG } from './layout.js';
import { TERM } from './terminals.js';
import { FAB } from './fab.js';
import { MSTEPS, MSUMMARY } from './measure.js';
import { bicycleStep, turnRadius, ackermann, slew, comHeight, tipAccel, linkage, clamp } from './kinematics.js';

THREE.Object3D.DEFAULT_UP.set(0, 0, 1);   // ROS convention: Z up
const $ = (id) => document.getElementById(id);
// Every panel is a template; text from config goes through esc() first.
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const setHtml = (el, html) => el.replaceChildren(document.createRange().createContextualFragment(html));

// --- renderer / scene ---------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
Object.assign(labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none', zIndex: '1' });
document.body.appendChild(labelRenderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2f36);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;   // reflections for the clear-coat paint
scene.environmentIntensity = 0.6;
scene.add(new THREE.HemisphereLight(0xffffff, 0x404850, 0.8));
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
sun.position.set(3, 4, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
scene.add(sun, sun.target);

const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 100);
camera.position.set(1.6, 1.4, 1.1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.3, 0, 0.25);

// --- world: a looped corridor the car can actually turn in (R_min ~1.3 m) ----
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x5b6067, roughness: 1 }));
ground.receiveShadow = true; scene.add(ground);
const grid = new THREE.GridHelper(40, 40, 0x888888, 0x6a6f76); grid.rotation.x = Math.PI / 2; grid.position.z = 0.001; scene.add(grid);
const obstacles = new THREE.Group(); scene.add(obstacles);
const wallMat = new THREE.MeshStandardMaterial({ color: 0xa9b0b8 }), crateMat = new THREE.MeshStandardMaterial({ color: 0xa8743c });
const block = (x, y, sx, sy, sz, m = wallMat) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
  b.position.set(x, y, sz / 2); b.castShadow = b.receiveShadow = true; obstacles.add(b);
};
// Car starts at the origin in the bottom corridor, facing +X.
block(3, 7.5, 14, 0.1, 1); block(3, -1.5, 14, 0.1, 1); block(-4, 3, 0.1, 9, 1); block(10, 3, 0.1, 9, 1);   // outer room 14 x 9
block(3, 3, 7, 3, 1);                                                                                        // island -> 3 m corridors
block(-2.5, 6.6, 0.6, 0.6, 0.6, crateMat); block(8.6, -0.4, 0.8, 0.5, 0.4, crateMat); block(5, 6.8, 0.3, 0.3, 1.2, crateMat);
obstacles.updateMatrixWorld(true);
const obstacleBoxes = obstacles.children.map((o) => new THREE.Box3().setFromObject(o));

// --- vehicle ------------------------------------------------------------------
let colorIdx = 0, veh;
const photo = sidePhotoPlane(new THREE.TextureLoader().load('/ref/side.jpg', (t) => { t.colorSpace = THREE.SRGBColorSpace; }));
photo.visible = false;
function makeVehicle(color) {
  const pose = veh ? { p: veh.car.position.clone(), r: veh.car.rotation.z } : null;
  if (veh) scene.remove(veh.car);
  veh = buildVehicle(color);
  if (pose) { veh.car.position.copy(pose.p); veh.car.rotation.z = pose.r; }
  veh.car.add(photo);
  if (bench) scene.remove(bench);
  bench = buildBench(); bench.visible = false; scene.add(bench);   // clone parts before labels are added
  // layout labels: one per fitted part, floating just above it
  for (const p of PARTS) {
    const el = document.createElement('div');
    el.className = 'plabel'; el.textContent = p.name.split(/ [(—]/)[0];
    const l = new CSS2DObject(el);
    l.position.set(0, 0, (p.size ? p.size[2] / 2 : 0) + 0.025); l.center.set(0.5, 1);
    l.userData.isLabel = true;
    veh.parts[p.id].add(l);
  }
  showLabels($('labels').checked);
  scene.add(veh.car);
}

// --- circuit bench: the electrical parts lifted out of the car ----------------------------------
// Each circuit step pulls out only the parts it wires and lays them out close together, in columns
// that keep the diagram's left-to-right flow (power -> control -> motors). The last step (final check)
// spreads everything on the diagram's own grid. Wires leave each part on the side its pins are on and
// bridge over whatever lies between, so no wire passes through a part.
const BENCH_Z = 0.45, COL = 0.55, ROWP = 0.36, FIT = 0.2, DIAG = 0.001, PITCH = 0.028;   // columns leave room for pin names + wire lanes   // m: pitches, part footprint, per diagram unit
let bench = null, benchItems = {}, wireGroup = null, wiresAt = 0, cview = '2d';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const STRIP_MAT = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.6 });
const PIN_MAT = new THREE.MeshStandardMaterial({ color: 0xd8c27a, metalness: 0.9, roughness: 0.3 }), PIN_TIP = new THREE.SphereGeometry(0.0034, 12, 8);
const at3 = (o, p) => (o.position.copy(p), o);
function stick(a, b, r, m) {                       // cylinder from a to b
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), m);
  c.position.copy(a).add(b).multiplyScalar(0.5);
  c.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize());
  return c;
}
// The fitting on a wire's end at a real terminal (terminals.js), drawn from terminal point p out along dir.
// Returns where the bare wire starts. Insulated barrels follow the photo guide's colours: blue for the
// AWG 14 power and motor runs, red for AWG 22–18.
const TIN = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, metalness: 0.9, roughness: 0.3 });
const PLUG = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 }), USBM = new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.5, roughness: 0.4 });
const SLEEVE = { blue: new THREE.MeshStandardMaterial({ color: 0x1f5fd0, roughness: 0.5 }), red: new THREE.MeshStandardMaterial({ color: 0xd23030, roughness: 0.5 }) };
const GREEN = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.5 });
function fitting(type, p, dir, s, kind) {
  const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir), sl = SLEEVE[/^(trac|motor)/.test(kind) ? 'blue' : 'red'];
  const put = (geo, m, from, len) => {             // a part centred on the axis, from..from+len along dir (metres, scaled)
    const o = new THREE.Mesh(geo, m); o.quaternion.copy(q); o.scale.setScalar(s);
    o.position.copy(p).addScaledVector(dir, (from + len / 2) * s); wireGroup.add(o);
  };
  const cylA = (r, len) => new THREE.CylinderGeometry(r, r, len, 14), boxA = (w, len, d) => new THREE.BoxGeometry(w, len, d);
  const ring = (arc) => {                           // lug flat on the screw, normal = dir
    const o = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0009, 8, 24, arc), TIN);
    o.quaternion.setFromUnitVectors(v3(0, 0, 1), dir); o.scale.setScalar(s); o.position.copy(p); wireGroup.add(o);
  };
  let end = 0;
  switch (type) {
    case 'ring': case 'fork': ring(type === 'ring' ? Math.PI * 2 : Math.PI * 1.4); put(cylA(0.0015, 0.004), TIN, 0.0005, 0.004); put(cylA(0.0026, 0.008), sl, 0.004, 0.008); end = 0.012; break;
    case 'spade': put(boxA(0.0064, 0.009, 0.0012), TIN, -0.004, 0.009); put(cylA(0.0026, 0.008), sl, 0.005, 0.008); end = 0.013; break;
    case 'butt': put(cylA(0.0027, 0.016), sl, -0.002, 0.016); end = 0.014; break;
    case 'ferrule': put(cylA(0.0011, 0.008), TIN, -0.006, 0.008); put(cylA(0.002, 0.006), sl, 0.002, 0.006); end = 0.008; break;
    case 'servo': put(boxA(0.0026, 0.014, 0.0078), PLUG, 0, 0.014); end = 0.014; break;
    case 'pin': put(boxA(0.0026, 0.014, 0.0026), PLUG, 0, 0.014); end = 0.014; break;
    case 'microfit': put(boxA(0.0045, 0.012, 0.0075), PLUG, 0, 0.012); end = 0.012; break;
    case 'usb': put(boxA(0.0075, 0.018, 0.012), USBM, 0, 0.018); put(cylA(0.0026, 0.008), PLUG, 0.018, 0.008); end = 0.026; break;
    case 'solder': put(cylA(0.0021, 0.012), PLUG, 0, 0.012); end = 0.012; break;
    case 'term2': put(boxA(0.0076, 0.01, 0.0082), GREEN, 0, 0.01); put(cylA(0.0011, 0.004), TIN, 0.008, 0.004); end = 0.012; break;
    default: end = 0;                               // 'lead': the part's own wire, nothing added
  }
  return p.clone().addScaledVector(dir, end * s);
}
// Polyline with its corners rounded to radius r, as one curve a tube can follow.
function rounded(pts, r) {
  const q = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 1e-6), path = new THREE.CurvePath();
  let cur = q[0];
  for (let i = 1; i < q.length - 1; i++) {
    const a = q[i - 1], b = q[i], c = q[i + 1], k = Math.min(r, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
    const p1 = b.clone().add(a.clone().sub(b).setLength(k)), p2 = b.clone().add(c.clone().sub(b).setLength(k));
    if (cur.distanceTo(p1) > 1e-6) path.add(new THREE.LineCurve3(cur, p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, b, p2)); cur = p2;
  }
  path.add(new THREE.LineCurve3(cur, q[q.length - 1]));
  return path;
}
function buildBench() {
  const g = new THREE.Group();
  benchItems = {}; wireGroup = null;
  for (const b of _blocks) {
    let o;
    if (b.id === 'f710') {                      // the dongle is not modelled in the car
      o = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.008), new THREE.MeshStandardMaterial({ color: 0x222222 }));
      o.userData.part = { id: 'f710', name: 'Logitech F710 USB 동글', src: 'spec' };
    } else o = veh.parts[(PART_OF[b.id] || [b.id])[0]].clone(true);
    o.position.set(0, 0, 0); o.updateMatrixWorld(true);
    // every part to about the same footprint, so a 3 cm relay reads beside a laptop (tooltips keep real mm)
    const raw = new THREE.Box3().setFromObject(o).getSize(v3());
    o.scale.multiplyScalar(clamp(FIT / Math.max(raw.x, raw.y), 0.5, 3)); o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(v3());
    const el = document.createElement('div'); el.className = 'plabel'; el.textContent = b.t;
    const label = new CSS2DObject(el); label.center.set(0.5, 1);
    o.visible = label.visible = false;
    benchItems[b.id] = { o, b, bb, label, off: v3(c.x, c.y, bb.max.z + 0.012), target: v3() };
    g.add(o, label);
  }
  return g;
}
function layoutBench() {
  const all = cstep === CSTEPS.length - 1, nets = _nets.filter((n) => all || n[3] === cstep);
  const ids = all ? _blocks.map((b) => b.id)
    : [...new Set([...CSTEPS[cstep].parts, ...nets.flatMap((n) => [n[0], n[1]].map((ref) => ref.split('.')[0]))])].filter((id) => benchItems[id]);
  const at2 = {};
  if (all) for (const id of ids) { const r = blockRect(id); at2[id] = [(r.x + r.w / 2 - SCH_W / 2) * DIAG, -(r.y + r.h / 2 - SCH_H / 2) * DIAG]; }
  else {
    const cols = [...new Set(ids.map((id) => blockRect(id).x))].sort((x, y) => x - y);   // diagram columns, left -> right
    cols.forEach((cx, ci) => {
      const col = ids.filter((id) => blockRect(id).x === cx).sort((p, q) => blockRect(p).y - blockRect(q).y);
      col.forEach((id, ri) => { at2[id] = [(ci - (cols.length - 1) / 2) * COL, -(ri - (col.length - 1) / 2) * ROWP]; });
    });
  }
  for (const [id, it] of Object.entries(benchItems)) {
    const on = ids.includes(id);
    if (on) {
      const c = it.bb.getCenter(v3());
      it.target.set(at2[id][0] - c.x, at2[id][1] - c.y, BENCH_Z - it.bb.min.z);
      if (!it.o.visible) it.o.position.copy(it.target).add(v3(0, 0, 0.3));   // new arrivals drop in from above
    }
    it.o.visible = it.label.visible = on;
    it.label.element.classList.toggle('hot', CSTEPS[cstep].parts.includes(id));
  }
  // Wires to where the parts are going; they appear once the parts have settled. A pin listed in
  // terminals.js is its real screw / blade / pigtail / header, and the wire ends in the fitting that goes
  // there (ring lug, receptacle, butt splice, servo plug); any other pin gets a metal stub on the part's
  // side face (diagram L = -x, R = +x). A wire leaves its terminal, steps clear of its part, rises to its
  // own lane above every part, runs across in two right-angle legs and comes down the same way.
  if (wireGroup) { for (const l of wireGroup.children.filter((o) => o.isCSS2DObject)) wireGroup.remove(l); bench.remove(wireGroup); }
  wireGroup = new THREE.Group();
  const boxes = Object.fromEntries(ids.map((id) => [id, benchItems[id].bb.clone().translate(benchItems[id].target)]));
  const clear = Math.max(...Object.values(boxes).map((bx) => bx.max.z)) + 0.03, stubs = {}, strips = {}, labelled = {};
  const used = new Set(nets.flatMap((n) => [n[0], n[1]]));                 // only this step's pins get a place
  const sidePins = (id, side) => benchItems[id].b.pins.filter((q) => q[1] === side && used.has(`${id}.${q[0]}`) && !TERM[id]?.[q[0]]);
  // Pins sit at least PITCH apart along a header strip on the part's side, so a small board with six
  // wires (the Pololu) does not bunch its pin names; the strip is drawn where it outgrows the part.
  const strip = (id, side) => {
    const key = id + side;
    if (strips[key]) return strips[key];
    const box = boxes[id], n = sidePins(id, side).length, d = side === 'L' ? -1 : 1;
    const len = Math.max(box.max.y - box.min.y, n * PITCH), cy = (box.min.y + box.max.y) / 2, x = d < 0 ? box.min.x : box.max.x, z = (box.min.z + box.max.z) / 2;
    if (len > box.max.y - box.min.y + 1e-6) wireGroup.add(at3(new THREE.Mesh(new THREE.BoxGeometry(0.008, len, 0.012), STRIP_MAT), v3(x + d * 0.004, cy, z)));
    return (strips[key] = { x: x + (len > box.max.y - box.min.y + 1e-6 ? d * 0.008 : 0), y0: cy + len / 2, len, z, n });
  };
  const pin = (ref, kind) => {
    if (stubs[ref]) return stubs[ref];
    const [id, pn] = ref.split('.'), b = benchItems[id].b, def = b.pins.find((q) => q[0] === pn), side = def[1];
    const t = TERM[id]?.[pn];
    if (t) {                                        // the real terminal, in the part's frame at its bench pose
      const it = benchItems[id], m = new THREE.Matrix4().compose(it.target, it.o.quaternion, it.o.scale);
      const p = v3(t[0], t[1], t[2]).applyMatrix4(m), dir = v3(...t[3]).applyQuaternion(it.o.quaternion).normalize();
      const end = fitting(t[4], p, dir, clamp(it.o.scale.x, 1, 2.5), kind);
      if (!all) {                                   // short name only (the wire's tooltip has the rest), staggered so neighbours do not stack
        const j = (labelled[id] = (labelled[id] ?? -1) + 1), sc = clamp(it.o.scale.x, 1, 2.5);
        const el = document.createElement('div'); el.className = 'pinlabel'; el.textContent = def[2].split(/ [←→(]/)[0];
        const l = new CSS2DObject(el); l.position.copy(end).addScaledVector(dir, (0.004 + (j % 3) * 0.011) * sc); l.center.set(0.5, 0.5); wireGroup.add(l);
      }
      return (stubs[ref] = { p: end, dir, box: boxes[id] });
    }
    const same = sidePins(id, side), j = same.findIndex((q) => q[0] === pn), d = side === 'L' ? -1 : 1, st = strip(id, side);
    const base = v3(st.x, st.y0 - (j + 0.5) / st.n * st.len, st.z);
    const tip = base.clone().add(v3(d * 0.014, 0, 0));
    wireGroup.add(stick(base, tip, 0.0024, PIN_MAT), at3(new THREE.Mesh(PIN_TIP, PIN_MAT), tip));
    if (!all) {
      const el = document.createElement('div'); el.className = 'pinlabel'; el.textContent = def[2];
      const l = new CSS2DObject(el); l.position.copy(tip); l.center.set(d < 0 ? 1.08 : -0.08, 0.5); wireGroup.add(l);
    }
    return (stubs[ref] = { p: tip, dir: v3(d, 0, 0), box: boxes[id] });
  };
  nets.forEach(([a, z, kind], k) => {
    const A = pin(a, kind), Z = pin(z, kind), lg = LEGEND[kind], i = _nets.indexOf(nets[k]);
    const H = clear + (k % 12) * 0.008, out = 0.018 + (k % 4) * 0.007;
    // out of the terminal along its direction, then sideways off the part if the climb would cross it, then up
    const lead = (T) => {
      const p1 = T.p.clone().addScaledVector(T.dir, out), bx = T.box, p2 = p1.clone();
      if (p1.z < bx.max.z && p1.x > bx.min.x && p1.x < bx.max.x && p1.y > bx.min.y && p1.y < bx.max.y) {
        const e = [[p1.x - bx.min.x, 'x', bx.min.x - 0.012], [bx.max.x - p1.x, 'x', bx.max.x + 0.012], [p1.y - bx.min.y, 'y', bx.min.y - 0.012], [bx.max.y - p1.y, 'y', bx.max.y + 0.012]].sort((u, w) => u[0] - w[0])[0];
        p2[e[1]] = e[2];
      }
      return [T.p, p1, p2, v3(p2.x, p2.y, H)];
    };
    const LA = lead(A), LZ = lead(Z), mx = (LA[3].x + LZ[3].x) / 2 + ((k % 5) - 2) * 0.01;
    const pts = [...LA, v3(mx, LA[3].y, H), v3(mx, LZ[3].y, H), ...LZ.reverse()];
    const m = new THREE.Mesh(new THREE.TubeGeometry(rounded(pts, 0.012), 200, Math.max(lg.r, 0.002), 8),
      new THREE.MeshStandardMaterial({ color: lg.c, emissive: lg.c, emissiveIntensity: 0.25 }));
    m.userData.wire = { i, step: nets[k][3] }; wireGroup.add(m);
    if (nets[k][4] && !all) {                         // the inline part (fuse, XT60, resistor) rides the wire's top run
      const el = document.createElement('div'); el.className = 'pinlabel inl'; el.textContent = nets[k][4];
      const l = new CSS2DObject(el); l.position.set(mx, (LA[3].y + LZ[3].y) / 2, H); wireGroup.add(l);
    }
  });
  wireGroup.visible = false; wiresAt = clock.elapsedTime + 0.6;
  frameBench(Object.values(boxes));
  bench.add(wireGroup);
}
// Point the camera at this step's parts, sized to fit, nudged right of the side panel when it is open.
function frameBench(boxes) {
  const all = boxes.reduce((u, bx) => u.union(bx), new THREE.Box3()), c = all.getCenter(v3()), sz = all.getSize(v3());
  const d = Math.max(sz.x, sz.y * 1.4, 0.5) * 0.95 + 0.25, open = !$('left').classList.contains('collapsed');
  controls.target.set(c.x - (open ? 0.22 * d : 0), c.y, BENCH_Z);
  camera.fov = 40; camera.updateProjectionMatrix();
  camera.position.set(controls.target.x, c.y - 0.75 * d, BENCH_Z + 0.95 * d);
}
function tickBench(dt) {
  for (const it of Object.values(benchItems)) {
    if (!it.o.visible) continue;
    it.o.position.lerp(it.target, Math.min(1, dt * 6));
    it.label.position.copy(it.o.position).add(it.off);
  }
  if (wireGroup && clock.elapsedTime > wiresAt) wireGroup.visible = true;
}
// Circuit 3D: the car steps aside and the bench shows this step's parts and wires.
function applyView() {
  const b3 = mode === 'circuit' && cview === '3d';
  veh.car.visible = !b3; bench.visible = b3;
  veh.body.visible = !$('hidebody').checked;
  if (b3) layoutBench(); else for (const it of Object.values(benchItems)) it.label.visible = false;
  $('schem').style.display = mode === 'circuit' && cview === '2d' ? 'block' : 'none';
  for (const v of ['2d', '3d']) $('cv-' + v).classList.toggle('on', cview === v);
}
for (const v of ['2d', '3d']) $('cv-' + v).onclick = () => {
  cview = v; applyView();
};
$('hidebody').onchange = () => applyView();
// fold either side panel down to its title bar (the stats panel is re-rendered, so delegate)
document.addEventListener('click', (e) => { const f = e.target.closest('.fold'); if (f) f.closest('.panel').classList.toggle('collapsed'); });
makeVehicle(0x141414);   // our team's car is the black one
$('color').onclick = () => { fabSel = null; makeVehicle((colorIdx ^= 1) ? 0xf2f2f2 : 0x141414); setMode(mode); };
$('photo').onchange = (e) => { photo.visible = e.target.checked; if (photo.visible) setView('side'); };

// --- views -----------------------------------------------------------------------
function setView(v) {
  const c = veh.car.position, t = new THREE.Vector3(c.x + 0.3, c.y, 0.25);
  controls.target.copy(t);
  // side/top use a narrow lens from far away — near-orthographic, so the photo overlay compares 1:1
  const yaw = veh.car.rotation.z, off = { side: [0, 15, 0], top: [0.001, 0, 18], iso: [1.4, 1.3, 1.0] }[v];
  camera.fov = v === 'side' || v === 'top' ? 8 : 40; camera.updateProjectionMatrix();
  const o = new THREE.Vector3(...off).applyAxisAngle(new THREE.Vector3(0, 0, 1), yaw);
  camera.position.copy(t).add(o);
}
$('view-side').onclick = () => setView('side');
$('view-top').onclick = () => setView('top');
$('view-iso').onclick = () => setView('iso');
function showLabels(on) { veh.car.traverse((o) => { if (o.userData.isLabel) o.visible = on; }); }
$('labels').onchange = (e) => showLabels(e.target.checked);


// --- assembly mode ---------------------------------------------------------------
const srcTag = (s) => `<span class="src ${esc(s)}">${esc(s)}</span>`;
const topParts = () => Object.values(veh.parts).filter((o) => o.userData.step !== undefined);
function applyStep() {
  const n = mode === 'asm' ? +$('step').value : STEPS.length - 1, explode = mode === 'asm' && $('explode').checked;
  veh.seat.visible = n === 0;
  veh.spare.visible = n < 6;                                          // removed for the laptop tray
  for (const o of topParts()) {
    o.visible = o.userData.step <= n;
    o.userData.target = o.userData.home.clone().add(new THREE.Vector3(0, 0, explode ? 0.12 * o.userData.step : 0));
  }
  const s = STEPS[n];
  $('step-title').textContent = `${n}. ${s.title}`;
  $('step-text').textContent = s.text;
  const here = stepItems(n).map((o) => ({ ...o.userData.part, spec: mountOf(o).spec }));
  setHtml($('step-parts'), here.map((p) => `<li>${esc(p.name)} <small>${esc(p.ref || '')}</small>${srcTag(p.src)}${p.spec ? `<br><small class="spec">${esc(p.spec)}</small>` : ''}</li>`).join(''));
  updateStats();
}
$('step').oninput = () => { stopPlay(); applyStep(); playStep(); };
$('explode').onchange = applyStep;
$('play').onclick = () => { stopPlay(); applyStep(); playStep(); };

// --- assembly playback: the step's parts fly in one at a time, from the side they are fitted from ---
const FLY = 0.35, GAP = 1.4;                 // approach distance (m), seconds between parts
let seq = [];
const calloutEl = document.createElement('div'); calloutEl.className = 'callout';
const callout = new CSS2DObject(calloutEl); callout.center.set(0, 1); callout.visible = false; scene.add(callout);
const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(), FLY, 0xffb36b, 0.045, 0.025);
arrow.visible = false; scene.add(arrow);
function stepItems(n) {
  const items = PARTS.filter((p) => p.step === n).map((p) => veh.parts[p.id]);
  if (n === 2) items.splice(1, 0, ...veh.parts.mast.userData.pieces);   // lid first, then the mast piece by piece
  return items;
}
const mountOf = (o) => o.userData.mount || { from: o.userData.part?.from || [0, 0, 1], spec: o.userData.part?.spec };
function playStep() {
  if (mode !== 'asm') return;
  const t0 = clock.elapsedTime;
  seq = stepItems(+$('step').value).map((o, i) => { o.visible = false; return { o, at: t0 + 0.3 + i * GAP }; });
}
function stopPlay() {
  for (const q of seq) q.o.visible = true;
  seq = []; callout.visible = false; arrow.visible = false;
}
function tickPlay(now) {
  let cur = null;
  for (const q of seq) {
    if (now < q.at) continue;
    cur = q;
    if (q.o.visible) continue;
    const m = mountOf(q.o), dir = new THREE.Vector3(...m.from).normalize(), p = q.o.userData.part || {};
    q.o.visible = true;
    q.o.position.copy(q.o.userData.target).addScaledVector(dir, FLY);
    q.o.parent.updateMatrixWorld(true);
    arrow.position.copy(q.o.parent.localToWorld(q.o.position.clone()));
    arrow.setDirection(dir.clone().negate()); arrow.setLength(FLY * 0.9, 0.045, 0.025); arrow.visible = true;
    setHtml(calloutEl, `<b>${esc(p.name)}</b>${p.size ? ` <small>${p.size.map((v) => (v * 1000).toFixed(0)).join(' × ')} mm</small>` : ''}${m.spec ? `<br>${esc(m.spec)}` : ''}`);
    callout.visible = true;
  }
  if (!cur) return;
  callout.position.copy(cur.o.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, 0, 0.06));
  if (cur.o.position.distanceTo(cur.o.userData.target) < 0.004) arrow.visible = false;
  if (cur === seq[seq.length - 1] && now > cur.at + GAP + 1.5) stopPlay();   // leave the last callout up a moment
}

// --- stats: the numbers that decide whether the build is safe -------------------
const MAST_KG = 0.53;   // 2020 profile ~0.5 kg/m x 1.065 m, est
function updateStats() {
  const n = mode === 'asm' ? +$('step').value : STEPS.length - 1;
  const fitted = PARTS.filter((p) => p.step >= 2 && p.step <= n).map((p) => ({ mass: p.mass, z: p.pos[2] }));
  const items = [{ mass: V.mass_body, z: 0.18 }, ...fitted, ...(n >= 2 ? [{ mass: MAST_KG, z: V.rim_z + 0.29 }] : [])];
  const h = comHeight(items), m = items.reduce((a, i) => a + i.mass, 0);
  const RL = turnRadius(V.wheelbase, V.steer_left), RR = turnRadius(V.wheelbase, V.steer_right);
  const lockIdeal = ackermann(V.steer_left, V.wheelbase, V.track), lockLink = linkage(lockIdeal.left, LK).right;
  const R = Math.min(RL, RR), aTip = tipAccel(V.track, h);   // tighter side is the tip-over case
  const deg = (a) => (a * 180 / Math.PI).toFixed(1);
  const lidarZ = PARTS.find((p) => p.id === 'lidar').pos[2];
  setHtml($('stats'), `
    <h1>제원 / 검증 <button class="fold" title="접기 / 펴기"></button></h1>
    <table>
    <tr><td>휠베이스 ${srcTag('meas')}</td><td>${(V.wheelbase * 1000).toFixed(0)} mm</td></tr>
    <tr><td>윤거 ${srcTag('meas')}</td><td>${(V.track * 1000).toFixed(0)} mm</td></tr>
    <tr><td>바퀴 반경 ${srcTag('meas')}</td><td>${(V.wheel_r * 1000).toFixed(1)} mm</td></tr>
    <tr><td>유효 조향각 좌 / 우 ${srcTag('meas')}</td><td>${deg(V.steer_left)}° / ${deg(V.steer_right)}°</td></tr>
    <tr><td><b>최소 회전반경 좌 / 우</b> <small>(뒷차축)</small></td><td><b>${RL.toFixed(2)} / ${RR.toFixed(2)} m</b></td></tr>
    <tr><td>조향 링크 타이로드 / 암 ${srcTag('meas')}</td><td>${(V.tie_rod * 1000).toFixed(0)} / ${(V.steer_arm * 1000).toFixed(0)} mm</td></tr>
    <tr><td>좌회전 끝: 바깥 바퀴 링크 / 이상 ${srcTag('est')}<br><small>킹핀 간격 ${(2 * V.kingpin_y * 1000).toFixed(0)} mm 추정에 달림</small></td><td>${deg(lockLink)}° / ${deg(lockIdeal.right)}°</td></tr>
    <tr><td>LiDAR 스캔 높이</td><td>${(lidarZ * 1000).toFixed(0)} mm</td></tr>
    <tr><td>총 질량 ${n >= 6 ? '(노트북 2 kg 포함)' : ''}</td><td>${m.toFixed(1)} kg</td></tr>
    <tr><td>무게중심 높이 ${srcTag('est')}</td><td>${(h * 1000).toFixed(0)} mm</td></tr>
    <tr><td>전복 횡가속도</td><td>${aTip.toFixed(1)} m/s²</td></tr>
    <tr><td>R<sub>min</sub>에서 전복 속도</td><td>${Math.sqrt(aTip * R).toFixed(1)} m/s</td></tr>
    </table>
    <div class="warn" style="margin-top:6px">강의 레포는 아직 wheelbase 0.63 · ±22.5° · Nav2 minimum_turning_radius 1.6 m — 실측 R<sub>min</sub> ${Math.max(RL, RR).toFixed(2)} m 보다 작아서 못 도는 경로를 계획함</div>`);
}

// --- drive mode ------------------------------------------------------------------
let mode = 'asm';
const st = { x: 0, y: 0, yaw: 0, v: 0, delta: 0, spin: 0 };
const LK = { ky: V.kingpin_y, arm: V.steer_arm, rod: V.tie_rod, dx: V.tie_dx };   // measured linkage, kingpin est
const keys = new Set();
addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'KeyR') Object.assign(st, { x: 0, y: 0, yaw: 0, v: 0, delta: 0 }); });
addEventListener('keyup', (e) => keys.delete(e.code));

function setMode(m) {
  stopPlay();
  mode = m;
  measWheel(false);
  for (const t of TABS) { $('tab-' + t).classList.toggle('on', m === t); $(t).style.display = m === t ? '' : 'none'; }
  if (m !== 'fab') fabBox.visible = false;
  fabSolo();
  $('hud').style.display = m === 'drive' ? 'block' : 'none';
  if (m !== 'drive') { Object.assign(st, { x: 0, y: 0, yaw: 0, v: 0, delta: 0 }); trailN = 0; trailGeo.setDrawRange(0, 0); }
  $('stats').style.display = m === 'circuit' ? 'none' : '';
  applyStep();
  if (m === 'circuit') showCircuitStep(cstep);
  applyView();
  if (m === 'drive') setView('iso');
  if (m === 'meas') showMeasStep(mstep);
}
const TABS = ['asm', 'drive', 'circuit', 'fab', 'meas'];
for (const t of TABS) $('tab-' + t).onclick = () => setMode(t);

// --- fab mode: everything that is printed, cut or soldered rather than bought ---------------
// Clicking an item frames its part in 3D inside an always-on-top box, so it shows through the body.
const fabBox = new THREE.BoxHelper(undefined, 0xffb36b);
fabBox.material.depthTest = false; fabBox.renderOrder = 5; fabBox.visible = false; scene.add(fabBox);
const fabAll = FAB.flatMap((g) => g.items);
setHtml($('fab'), `<div class="why">만들어야 하는 것 ${fabAll.length}개 · 설계 파일 있음 ${fabAll.filter((i) => i.file).length}개 (STL: hardware/cad/build.sh). 항목을 누르면 3D에서 그 부품을 보여줍니다.</div>
  <label><input id="fab-solo" type="checkbox" checked> 선택한 부품만 보기 (끄면 차에 달린 위치를 상자로 표시)</label>`
  + FAB.map((g, gi) => `<h2>${esc(g.group)}</h2><small>${esc(g.note)}</small>` + g.items.map((it, ii) => `
    <div class="fab-item" data-i="${gi}.${ii}"><b>${esc(it.name)}</b> ${it.file ? `<span class="src meas">${esc(it.file)}</span>` : '<span class="src est">설계 필요</span>'}
    <small>${esc(it.spec)}</small>${it.how ? `<small>출력: ${esc(it.how)}</small>` : ''}<small class="gate">먼저: ${esc(it.gate)}</small></div>`).join('')).join(''));
// Solo: hide every mesh of the car that is not part of the selection, and remember exactly which
// ones, so leaving the tab restores them without touching the step/body visibility rules.
// soloShow(null) only restores. Shared by the fab and measure tabs.
const soloHidden = new Set();
function soloShow(objs) {
  for (const m of soloHidden) m.visible = true;
  soloHidden.clear();
  if (!objs) return;
  const keep = new Set();
  for (const o of objs) o.traverse((m) => keep.add(m));
  veh.car.traverse((m) => { if ((m.isMesh || m.isLine || m.isCSS2DObject) && m.visible && !keep.has(m)) { m.visible = false; soloHidden.add(m); } });
}
let fabSel = null;
function fabSolo() {
  const solo = mode === 'fab' && fabSel && $('fab-solo').checked;
  if (fabSel) fabBox.visible = mode === 'fab' && !solo;
  soloShow(solo ? [fabSel] : null);
}
$('fab-solo').onchange = fabSolo;
$('fab').onclick = (e) => {
  const el = e.target.closest('.fab-item');
  if (!el) return;
  const [gi, ii] = el.dataset.i.split('.').map(Number), it = FAB[gi].items[ii];
  for (const x of $('fab').querySelectorAll('.fab-item')) x.classList.toggle('on', x === el);
  let o = veh.parts[it.at];
  if (it.piece) o = o.userData.pieces.find((p) => p.userData.part.name.startsWith(it.piece));
  fabSel = o; fabBox.setFromObject(o); fabSolo();
  frameOn(o);
};
function frameOn(o) {                              // point the camera at one part, close enough to read it
  const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3());
  const d = Math.max(0.35, box.getSize(new THREE.Vector3()).length() * 1.8);
  controls.target.copy(c);
  camera.fov = 40; camera.updateProjectionMatrix();
  camera.position.copy(c).add(new THREE.Vector3(1, 0.9, 0.7).setLength(d));
}

// --- measure mode: what to measure before the printed parts can be designed, step by step ----
// Same always-on-top box as the fab tab marks where on the car the step is, without hiding the car:
// here the surroundings are the point (what is in the way, what turns with what).
let mstep = 0;
// The body is hidden for the whole tab and the left rear wheel for the wheel-off steps; leaving the
// tab runs applyView(), which puts the body back, and measWheel() puts the wheel back.
const leftRear = () => veh.wheels.rear.find((w) => w.position.y > 0);
const measWheel = (off) => { leftRear().visible = !off; };
function showMeasStep(i) {
  mstep = Math.max(0, Math.min(MSTEPS.length, i));   // one page past the steps = the summary sheet
  veh.body.visible = false;
  measWheel(MSTEPS[mstep]?.group.includes('떼고'));
  $('m-pos').textContent = `${mstep + 1} / ${MSTEPS.length + 1}`;
  const s = MSTEPS[mstep];
  $('m-fig').style.display = s?.fig ? '' : 'none';
  if (!s) {
    fabBox.visible = false; soloShow(null);
    setHtml($('m-body'), `<h2>기록표 — 한 장에</h2><div class="why">잰 값을 여기 순서대로 적어 주세요. 오른쪽 칸이 지금 파일에 들어 있는 값입니다.</div>
      <table class="pins"><tr><td><b>무엇</b></td><td><b>들어갈 곳</b></td><td><b>지금</b></td></tr>${MSUMMARY.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`);
    return;
  }
  setHtml($('m-body'), `<span class="chip">${esc(s.group)}</span><h2>${esc(s.title)}</h2>
    <div class="why">${esc(s.why)}</div>
    <div class="mdiag" title="누르면 크게">${s.svg}</div>
    <h3>준비물</h3>${esc(s.tools)}
    <h3>방법</h3><ol>${s.do.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
    ${s.warn ? `<h3>주의</h3><div class="warn">${esc(s.warn)}</div>` : ''}
    <h3>값이 들어갈 곳</h3><code>${esc(s.out)}</code>`);
  const o = measObj(s.at), solo = $('m-solo').checked;
  fabBox.setFromObject(o); fabBox.visible = !solo;
  soloShow(solo ? [o, ...(s.also || []).map(measObj)] : null);
  frameOn(o);
}
// 'wheelRL' / 'wheelFL' = the left rear / front-left wheel (with its kingpin pivot); anything else is a PARTS id.
const MEAS_WHEELS = { wheelRL: () => leftRear(), wheelFL: () => veh.wheels.steer.find((p) => p.position.y > 0) };
const measObj = (k) => MEAS_WHEELS[k]?.() ?? veh.parts[k];
$('m-solo').onchange = () => showMeasStep(mstep);
$('m-prev').onclick = () => showMeasStep(mstep - 1);
$('m-next').onclick = () => showMeasStep(mstep + 1);
$('m-fig').onclick = () => showFig(`/svg/${MSTEPS[mstep].fig}.svg`);
$('m-body').onclick = (e) => {                     // enlarge the step's diagram
  const s = e.target.closest('.mdiag svg');
  if (s) showFig('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.outerHTML));
};

// --- circuit mode ----------------------------------------------------------------
let cstep = 0;
function showCircuitStep(i) {
  cstep = Math.max(0, Math.min(CSTEPS.length - 1, i));
  const c = CSTEPS[cstep];
  setHtml($('schem'), schematicSVG(cstep, c.parts));
  scrollToFocus(c.parts);
  const kinds = [...new Set(_nets.filter((n) => n[3] === cstep).map((n) => n[2]))];
  const wires = _nets.map((n, i) => n[3] === cstep ? wireInfo(i) : null).filter(Boolean);
  setHtml($('c-body'), `
    <h2>${esc(c.title)}</h2>
    <div class="why">${esc(c.why)}</div>
    <h3>작업</h3><ol>${c.do.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
    ${wires.length ? `<h3>이 단계의 선 (${wires.length})</h3><ol class="wires">${wires.map((w) => `<li><b>${esc(w.from)}</b> → <b>${esc(w.to)}</b>${w.spec ? `<br><small>${esc(w.spec)}</small>` : ''}</li>`).join('')}</ol>` : ''}
    <h3>확인 (계측)</h3><ul class="checks">${c.check.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    ${kinds.length ? `<div class="legend">${kinds.map((k) => `<span><i style="background:#${LEGEND[k].c.toString(16).padStart(6, '0')}"></i>${esc(LEGEND[k].t)}</span>`).join('')}</div>` : ''}`);
  $('c-fig').style.display = c.fig ? '' : 'none';
  $('c-fig').onclick = () => showFig(`/svg/${c.fig}.svg`);
  $('c-pos').textContent = `${cstep + 1} / ${CSTEPS.length}`;
  if (bench) applyView();
}
$('c-prev').onclick = () => showCircuitStep(cstep - 1);
$('c-next').onclick = () => showCircuitStep(cstep + 1);
function scrollToFocus(ids) {                      // when zoomed in, bring this step's boards into view
  const f = focusBox(ids), box = $('schem'), svg = box.firstChild;
  if (!f || !svg) return;
  const k = svg.clientWidth / SCH_W;
  box.scrollTo({ left: ((f.x + f.x1) / 2) * k - box.clientWidth / 2, top: ((f.y + f.y1) / 2) * k - box.clientHeight / 2, behavior: 'smooth' });
}
for (const [id, z] of [['z-fit', 1], ['z-15', 1.6], ['z-2', 2.2]]) $(id).onclick = () => { $('schem').style.setProperty('--zoom', z); scrollToFocus(CSTEPS[cstep].parts); };

// Diagram: drag to pan (hand tool), wheel to zoom about the cursor, hover a wire for its two ends.
const schem = $('schem');
let drag = null, hotWire = null;
const zoomOf = () => +schem.style.getPropertyValue('--zoom') || 1;
schem.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, l: schem.scrollLeft, t: schem.scrollTop };
  schem.setPointerCapture(e.pointerId); schem.classList.add('drag'); $('tip').style.display = 'none';
});
schem.addEventListener('pointerup', () => { drag = null; schem.classList.remove('drag'); });
schem.addEventListener('pointermove', (e) => {
  if (drag) { schem.scrollLeft = drag.l - (e.clientX - drag.x); schem.scrollTop = drag.t - (e.clientY - drag.y); return; }
  const w = e.target.closest?.('.wire');
  if (hotWire !== w) { hotWire?.classList.remove('hot'); w?.classList.add('hot'); hotWire = w; }
  if (w) showWireTip(+w.dataset.i, e); else $('tip').style.display = 'none';
});
schem.addEventListener('pointerleave', () => { hotWire?.classList.remove('hot'); hotWire = null; $('tip').style.display = 'none'; });
schem.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = schem.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
  const z0 = zoomOf(), z = clamp(z0 * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 0.6, 5), x = schem.scrollLeft + cx, y = schem.scrollTop + cy;
  schem.style.setProperty('--zoom', z);
  schem.scrollLeft = x * z / z0 - cx; schem.scrollTop = y * z / z0 - cy;      // keep the point under the cursor still
}, { passive: false });
function showWireTip(i, e) {
  const w = wireInfo(i), tip = $('tip');
  setHtml(tip, `<b>${esc(w.from)}</b><br>→ <b>${esc(w.to)}</b><br>${esc(w.kind)}${w.inline ? ' · ' + esc(w.inline) : ''}${w.spec ? `<br><small>${esc(w.spec)}</small>` : ''} <small>(${esc(CSTEPS[w.step].title)})</small>`);
  Object.assign(tip.style, { display: 'block', left: e.clientX + 14 + 'px', top: e.clientY + 14 + 'px' });
}
$('fig').onclick = () => { $('fig').style.display = 'none'; };
const showFig = (src) => { $('fig-img').src = src; $('fig').style.display = 'flex'; };
$('view-plan').onclick = () => showFig('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(layoutSVG()));
setHtml($('modes'), `<table class="pins"><tr><td><b>상태</b></td><td><b>접촉기</b></td><td><b>MUX (CH5)</b></td><td><b>구동 주체</b></td></tr>${MODES.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`);
setHtml($('pins'), `<table class="pins">${PINS.map(([p, what, s]) => `<tr><td><b>${esc(p)}</b></td><td>${esc(what)}</td><td><span class="src ${s === '문서' ? 'meas' : 'est'}">${esc(s)}</span></td></tr>`).join('')}</table>`);

function readInput() {
  let thr = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  let steer = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
  let turbo = keys.has('ShiftLeft') || keys.has('ShiftRight');
  for (const g of navigator.getGamepads?.() || []) {
    if (!g || !g.buttons[4]?.pressed) continue;     // LB deadman, same as teleop.launch.py
    const dz = (a) => (Math.abs(a) < 0.08 ? 0 : a);
    thr = -dz(g.axes[1]); steer = -dz(g.axes[2]); turbo = turbo || g.buttons[5]?.pressed;
  }
  return { thr, steer, vmax: Math.min(turbo ? 1.0 : 0.5, V.max_speed) };   // 0.5 / 1.0 m/s like teleop
}

// Footprint sampled along its edges, so a thin wall cannot slip between corners.
function collides(s) {
  const xs = [-V.rear_overhang - 0.04, V.wheelbase + V.front_overhang], hw = V.width / 2, c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  for (let i = 0; i <= 10; i++) for (const [lx, ly] of [[xs[0] + (xs[1] - xs[0]) * i / 10, hw], [xs[0] + (xs[1] - xs[0]) * i / 10, -hw], [xs[0], -hw + 2 * hw * i / 10], [xs[1], -hw + 2 * hw * i / 10]]) {
    const p = new THREE.Vector3(s.x + lx * c - ly * sn, s.y + lx * sn + ly * c, 0.1);
    if (obstacleBoxes.some((b) => b.containsPoint(p))) return true;
  }
  return false;
}

// LiDAR: 360 rays in the scan plane, 0.15-12 m, against the world only
const N_RAYS = 360, ray = new THREE.Raycaster();
ray.near = 0.15; ray.far = 12;
const scanGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N_RAYS * 3), 3));
const scanPts = new THREE.Points(scanGeo, new THREE.PointsMaterial({ color: 0xff2a2a, size: 0.09 }));
scanPts.frustumCulled = false;      // positions are rewritten every scan; the stale bounds would cull it
scanPts.layers.set(1); camera.layers.enable(1);   // overlay layer: the main view sees the scan, the front camera does not
scene.add(scanPts);
let scanT = 0;
function scan() {
  const o = veh.parts.lidar.getWorldPosition(new THREE.Vector3()), pos = scanGeo.attributes.position;
  let n = 0;
  for (let i = 0; i < N_RAYS; i++) {
    const a = st.yaw + (i / N_RAYS) * Math.PI * 2;
    ray.set(o, new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
    const hit = ray.intersectObjects(obstacles.children, false)[0];
    if (hit) pos.setXYZ(n++, hit.point.x, hit.point.y, hit.point.z);
  }
  scanGeo.setDrawRange(0, n); pos.needsUpdate = true;
}

const TRAIL_MAX = 3000;              // points, ~150 m at 5 cm spacing; oldest drop off
const trailGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TRAIL_MAX * 3), 3));
trailGeo.setDrawRange(0, 0);
const trailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0x6fc3ff }));
trailLine.frustumCulled = false;
scene.add(trailLine);
let trailN = 0;
function pushTrail(x, y) {
  const a = trailGeo.attributes.position.array;
  if (trailN === TRAIL_MAX) { a.copyWithin(0, 3); trailN--; }
  a.set([x, y, 0.01], trailN * 3);
  trailGeo.setDrawRange(0, ++trailN);
  trailGeo.attributes.position.needsUpdate = true;
}

// front camera, from the mounted part's pose
const hfov = 120 * Math.PI / 180;
const fpv = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(hfov / 2) * 0.75) * 180 / Math.PI, 4 / 3, 0.05, 50);

function stepDrive(dt) {
  const { thr, steer, vmax } = readInput();
  st.v = slew(st.v, thr * vmax, 1.0, dt);                         // 1 m/s^2 ramp (firmware throttle shaping)
  st.delta = slew(st.delta, steer * (steer > 0 ? V.steer_left : V.steer_right), V.steer_rate, dt);
  const next = bicycleStep(st, st.v, st.delta, V.wheelbase, dt);
  if (collides(next)) st.v = 0; else Object.assign(st, next);
  st.spin += st.v * dt / V.wheel_r;
  veh.car.position.set(st.x, st.y, 0); veh.car.rotation.z = st.yaw;
  // Left wheel follows the ideal shape; the right one is whatever the rigid tie rod forces.
  const ideal = ackermann(st.delta, V.wheelbase, V.track), q = linkage(ideal.left, LK), a = { left: ideal.left, right: q.right };
  const w = veh.wheels, mx = (q.EL[0] + q.ER[0]) / 2, my = (q.EL[1] + q.ER[1]) / 2;
  w.steer[0].rotation.z = a.left; w.steer[1].rotation.z = a.right;
  w.tie.position.set(V.wheelbase + mx, my, 0.115);
  w.tie.rotation.z = Math.atan2(q.EL[1] - q.ER[1], q.EL[0] - q.ER[0]) - Math.PI / 2;
  w.crank.rotation.z = Math.asin(clamp(my / w.crankR, -1, 1));            // the crank pin follows the slot
  for (const w of [...veh.wheels.rear, ...veh.wheels.front]) w.rotation.y = st.spin;
  veh.parts.ring.rotation.y = st.spin;                                // magnet ring turns with the driven hub

  const a3 = trailGeo.attributes.position.array, k = (trailN - 1) * 3;
  if (!trailN || Math.hypot(a3[k] - st.x, a3[k + 1] - st.y) > 0.05) pushTrail(st.x, st.y);
  trailLine.visible = $('trail').checked;

  if ((scanT += dt) > 0.1) { scanT = 0; if ($('lidar').checked) scan(); }
  scanPts.visible = $('lidar').checked;

  if ($('follow').checked) {           // chase cam: 2.2 m behind, 1.5 m up, eased
    const c = Math.cos(st.yaw), s = Math.sin(st.yaw), k = Math.min(1, dt * 3);
    controls.target.lerp(new THREE.Vector3(st.x + 0.6 * c, st.y + 0.6 * s, 0.3), k);
    camera.position.lerp(new THREE.Vector3(st.x - 2.2 * c, st.y - 2.2 * s, 1.5), k);
    if (camera.fov !== 40) { camera.fov = 40; camera.updateProjectionMatrix(); }
  }
  const R = Math.abs(st.delta) > 1e-3 ? turnRadius(V.wheelbase, st.delta) : Infinity;
  const lat = st.v * st.v / R;
  setHtml($('hud'), `속도 <b>${st.v.toFixed(2)}</b> m/s (${(st.v * 3.6).toFixed(1)} km/h) · 조향 <b>${(st.delta * 180 / Math.PI).toFixed(1)}°</b>
    (좌 ${(a.left * 180 / Math.PI).toFixed(1)}° / 우 ${(a.right * 180 / Math.PI).toFixed(1)}°) · R <b>${isFinite(R) ? R.toFixed(2) + ' m' : '∞'}</b> · 횡가속 ${lat.toFixed(2)} m/s²`);
}

// --- hover tooltip ---------------------------------------------------------------
// Names the nearest thing actually under the cursor. Hidden ancestors (unbuilt steps) and
// see-through shells (boxes, ghosted lid) are skipped so you can point through them.
const pointer = new THREE.Vector2(), pick = new THREE.Raycaster();
const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
const glass = (m) => [].concat(m.material).every((mt) => mt.transparent && mt.opacity < 0.3);
addEventListener('pointermove', (e) => {
  const tip = $('tip');
  if (e.target !== renderer.domElement) { if (!schem.contains(e.target)) tip.style.display = 'none'; return; }
  pointer.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
  pick.setFromCamera(pointer, camera);
  const hit = pick.intersectObjects([veh.car, bench], true).find((h) => h.object.isMesh && shown(h.object) && !glass(h.object));
  const d = hit?.object.userData;
  if (d?.wire) { showWireTip(d.wire.i, e); return; }
  if (!d?.part) { tip.style.display = 'none'; return; }
  const p = d.part;
  setHtml(tip, `<b>${esc(p.name)}</b> ${p.ref ? `<small>${esc(p.ref)}</small>` : ''}${srcTag(p.src)}${p.size ? `<br>${p.size.map((s) => (s * 1000).toFixed(0)).join(' × ')} mm` : ''}${p.mass ? ` · ${(p.mass * 1000).toFixed(0)} g` : ''}${p.spec ? `<br><small class="spec">${esc(p.spec)}</small>` : ''}${DESC[p.id] ? `<div class="desc">${esc(DESC[p.id])}</div>` : ''}`);
  Object.assign(tip.style, { display: 'block', left: e.clientX + 14 + 'px', top: e.clientY + 14 + 'px' });
});

// --- loop ------------------------------------------------------------------------
function resize() { renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (bench.visible) tickBench(dt);
  if (mode === 'drive') { obstacles.visible = true; stepDrive(dt); }
  else {
    veh.car.position.set(0, 0, 0); veh.car.rotation.z = 0;
    scanPts.visible = false; trailLine.visible = false;
    obstacles.visible = false;          // the room only matters when driving
    for (const o of [...topParts(), ...veh.parts.mast.userData.pieces]) if (o.userData.target) o.position.lerp(o.userData.target, Math.min(1, dt * 3.5));
    tickPlay(clock.elapsedTime);
  }
  veh.parts.lidar.userData.rotor.rotation.z += dt * Math.PI * 2 * 10;    // A2 scans at ~10 Hz
  controls.update();
  sun.target.position.copy(veh.car.position); sun.position.copy(veh.car.position).add(new THREE.Vector3(3, 4, 6));

  const W = innerWidth, H = innerHeight;
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  const showCam = mode === 'drive' && $('cam').checked;
  $('inset-label').style.display = showCam ? 'block' : 'none';
  if (showCam) {
    const c = veh.parts.camera;
    c.updateWorldMatrix(true, false);
    fpv.position.copy(c.getWorldPosition(new THREE.Vector3()));
    fpv.lookAt(c.localToWorld(new THREE.Vector3(1, 0, 0)));   // the camera box's +X is its optical axis
    const w = 320, h = 240;
    renderer.setScissorTest(true); renderer.setScissor(W - w - 10, 10, w, h); renderer.setViewport(W - w - 10, 10, w, h);
    renderer.render(scene, fpv);
  }
  requestAnimationFrame(frame);
}
applyStep();
showCircuitStep(0);
window.__sim = { renderer, camera, controls, scene, ground, grid, scanPts, obstacles, get veh() { return veh; }, st, setMode, setView, showCircuitStep };
frame();
