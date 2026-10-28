import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { V, PARTS, STEPS } from './config.js';
import { buildVehicle, sidePhotoPlane } from './vehicle.js';
import { CSTEPS, PINS, LEGEND, MODES } from './circuit.js';
import { schematicSVG, focusBox, SCH_W, _nets } from './schematic.js';
import { layoutSVG } from './layout.js';
import { bicycleStep, turnRadius, ackermann, slew, comHeight, tipAccel } from './kinematics.js';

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
Object.assign(labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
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
makeVehicle(0xf2f2f2);
$('color').onclick = () => { makeVehicle((colorIdx ^= 1) ? 0x141414 : 0xf2f2f2); setMode(mode); };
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
  const here = PARTS.filter((p) => p.step === n);
  if (n === 2) here.unshift({ name: '마스트 2020 프로파일', ref: '#14b', src: 'meas' });
  setHtml($('step-parts'), here.map((p) => `<li>${esc(p.name)} <small>${esc(p.ref)}</small>${srcTag(p.src)}</li>`).join(''));
  updateStats();
}
$('step').oninput = applyStep;
$('explode').onchange = applyStep;

// --- stats: the numbers that decide whether the build is safe -------------------
const MAST_KG = 0.53;   // 2020 profile ~0.5 kg/m x 1.065 m, est
function updateStats() {
  const n = mode === 'asm' ? +$('step').value : STEPS.length - 1;
  const fitted = PARTS.filter((p) => p.step >= 2 && p.step <= n).map((p) => ({ mass: p.mass, z: p.pos[2] }));
  const items = [{ mass: V.mass_body, z: 0.18 }, ...fitted, ...(n >= 2 ? [{ mass: MAST_KG, z: V.rim_z + 0.29 }] : [])];
  const h = comHeight(items), m = items.reduce((a, i) => a + i.mass, 0);
  const RL = turnRadius(V.wheelbase, V.steer_left), RR = turnRadius(V.wheelbase, V.steer_right);
  const R = Math.min(RL, RR), aTip = tipAccel(V.track, h);   // tighter side is the tip-over case
  const deg = (a) => (a * 180 / Math.PI).toFixed(1);
  const lidarZ = PARTS.find((p) => p.id === 'lidar').pos[2];
  setHtml($('stats'), `
    <h1>제원 / 검증</h1>
    <table>
    <tr><td>휠베이스 ${srcTag('meas')}</td><td>${(V.wheelbase * 1000).toFixed(0)} mm</td></tr>
    <tr><td>윤거 ${srcTag('meas')}</td><td>${(V.track * 1000).toFixed(0)} mm</td></tr>
    <tr><td>바퀴 반경 ${srcTag('meas')}</td><td>${(V.wheel_r * 1000).toFixed(1)} mm</td></tr>
    <tr><td>유효 조향각 좌 / 우 ${srcTag('meas')}</td><td>${deg(V.steer_left)}° / ${deg(V.steer_right)}°</td></tr>
    <tr><td><b>최소 회전반경 좌 / 우</b> <small>(뒷차축)</small></td><td><b>${RL.toFixed(2)} / ${RR.toFixed(2)} m</b></td></tr>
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
const keys = new Set();
addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'KeyR') Object.assign(st, { x: 0, y: 0, yaw: 0, v: 0, delta: 0 }); });
addEventListener('keyup', (e) => keys.delete(e.code));

function setMode(m) {
  mode = m;
  for (const t of ['asm', 'drive', 'circuit']) { $('tab-' + t).classList.toggle('on', m === t); $(t).style.display = m === t ? '' : 'none'; }
  $('hud').style.display = m === 'drive' ? 'block' : 'none';
  if (m !== 'drive') { Object.assign(st, { x: 0, y: 0, yaw: 0, v: 0, delta: 0 }); trailN = 0; trailGeo.setDrawRange(0, 0); }
  $('schem').style.display = m === 'circuit' ? 'block' : 'none';      // circuit = flat diagram, not the car
  $('stats').style.display = m === 'circuit' ? 'none' : '';
  applyStep();
  if (m === 'circuit') showCircuitStep(cstep);
  if (m === 'drive') setView('iso');
}
for (const t of ['asm', 'drive', 'circuit']) $('tab-' + t).onclick = () => setMode(t);

// --- circuit mode ----------------------------------------------------------------
let cstep = 0;
function showCircuitStep(i) {
  cstep = Math.max(0, Math.min(CSTEPS.length - 1, i));
  const c = CSTEPS[cstep];
  setHtml($('schem'), schematicSVG(cstep, c.parts));
  scrollToFocus(c.parts);
  const kinds = [...new Set(_nets.filter((n) => n[3] === cstep).map((n) => n[2]))];
  setHtml($('c-body'), `
    <h2>${esc(c.title)}</h2>
    <div class="why">${esc(c.why)}</div>
    <h3>작업</h3><ol>${c.do.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
    <h3>확인 (계측)</h3><ul class="checks">${c.check.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    ${kinds.length ? `<div class="legend">${kinds.map((k) => `<span><i style="background:#${LEGEND[k].c.toString(16).padStart(6, '0')}"></i>${esc(LEGEND[k].t)}</span>`).join('')}</div>` : ''}`);
  $('c-fig').onclick = () => showFig(`/svg/${c.fig}.svg`);
  $('c-pos').textContent = `${cstep + 1} / ${CSTEPS.length}`;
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
$('fig').onclick = () => { $('fig').style.display = 'none'; };
const showFig = (src) => { $('fig-img').src = src; $('fig').style.display = 'flex'; };
$('view-plan').onclick = () => showFig('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(layoutSVG()));
setHtml($('modes'), `<table class="pins"><tr><td><b>상태</b></td><td><b>접촉기</b></td><td><b>모터 선택</b></td><td><b>구동 주체</b></td></tr>${MODES.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`);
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
  const a = ackermann(st.delta, V.wheelbase, V.track);
  veh.wheels.steer[0].rotation.z = a.left; veh.wheels.steer[1].rotation.z = a.right;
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
const pointer = new THREE.Vector2(), pick = new THREE.Raycaster();
addEventListener('pointermove', (e) => {
  pointer.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
  pick.setFromCamera(pointer, camera);
  const hit = pick.intersectObject(veh.car, true).find((h) => h.object.visible && (h.object.userData.part || (h.object.userData.kind && mode === 'circuit')));
  const tip = $('tip');
  if (!hit) { tip.style.display = 'none'; return; }
  if (hit.object.userData.kind) {
    setHtml(tip, `<b>${esc(LEGEND[hit.object.userData.kind].t)}</b> — ${esc(CSTEPS[hit.object.userData.step].title)}`);
    Object.assign(tip.style, { display: 'block', left: e.clientX + 14 + 'px', top: e.clientY + 14 + 'px' });
    return;
  }
  const p = hit.object.userData.part;
  setHtml(tip, `<b>${esc(p.name)}</b> ${p.ref ? `<small>${esc(p.ref)}</small>` : ''}${srcTag(p.src)}${p.size ? `<br>${p.size.map((s) => (s * 1000).toFixed(0)).join(' × ')} mm` : ''}${p.mass ? ` · ${(p.mass * 1000).toFixed(0)} g` : ''}`);
  Object.assign(tip.style, { display: 'block', left: e.clientX + 14 + 'px', top: e.clientY + 14 + 'px' });
});

// --- loop ------------------------------------------------------------------------
function resize() { renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === 'drive') { obstacles.visible = true; stepDrive(dt); }
  else {
    veh.car.position.set(0, 0, 0); veh.car.rotation.z = 0;
    scanPts.visible = false; trailLine.visible = false;
    obstacles.visible = false;          // the room only matters when driving
    for (const o of topParts()) if (o.userData.target) o.position.lerp(o.userData.target, Math.min(1, dt * 8));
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
