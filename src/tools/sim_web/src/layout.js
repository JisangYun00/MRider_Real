// 2D layout drawing (plan + side elevation) generated from config.js — numbers, not art.
import { V, PARTS } from './config.js';
import { profile } from './vehicle.js';
import { turnRadius } from './kinematics.js';

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const S = 600;                                         // px per metre
const STEP_COLOR = ['#9aa0a6', '#7a7f86', '#d9b98a', '#3fb950', '#58a6ff', '#ff4d4d', '#c084fc'];
const mm = (m) => Math.round(m * 1000);

export function layoutSVG() {
  const L = V.wheelbase, F = L + V.front_overhang, R = -V.rear_overhang, hw = V.body_w / 2, r = V.wheel_r;
  const X0 = 270, top = { oy: 290 }, side = { oy: 1120 };
  const px = (x) => X0 + (x - R + 0.05) * S;
  const ty = (y) => top.oy - y * S, sz = (z) => side.oy - z * S;
  const out = [];
  const rect = (x, y, w, h, fill, extra = '') => out.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${extra}/>`);
  const text = (x, y, s, size = 13, fill = '#222', anchor = 'middle', weight = 400) => out.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${esc(s)}</text>`);
  const line = (x1, y1, x2, y2, stroke = '#444', w = 1, dash = '') => out.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`);
  const dim = (x1, y1, x2, y2, label, off) => {           // dimension line with ticks and a label
    line(x1, y1, x2, y2, '#c0392b', 1.2);
    for (const [x, y] of [[x1, y1], [x2, y2]]) line(x - (y1 === y2 ? 0 : 6), y - (y1 === y2 ? 6 : 0), x + (y1 === y2 ? 0 : 6), y + (y1 === y2 ? 6 : 0), '#c0392b', 1.2);
    if (y1 === y2) text((x1 + x2) / 2, y1 + off, label, 13, '#c0392b', 'middle', 600);
    else text(x1 + off, (y1 + y2) / 2 + 4, label, 13, '#c0392b', off < 0 ? 'end' : 'start', 600);
  };

  // ---- plan view (X right = forward, Y up = left) ---------------------------------------------
  text(X0, 40, '평면도 (위에서) — 앞 →', 18, '#111', 'start', 700);
  rect(px(R), ty(hw), (F - R) * S, 2 * hw * S, '#f4f4f4', 'stroke="#555" stroke-width="1.5" rx="18"');
  const b = V.bay;
  rect(px(b.x - b.fa / 2), ty(b.lat / 2), b.fa * S, b.lat * S, 'none', 'stroke="#888" stroke-dasharray="6 4"');
  text(px(b.x), ty(-b.lat / 2) + 16, `배터리 베이 ${mm(b.lat)}×${mm(b.fa)}`, 11, '#666');
  rect(px(b.x + b.fa / 2 + 0.01), ty(hw - 0.03), (V.footwell_front - b.x - b.fa / 2 - 0.01) * S, (2 * hw - 0.06) * S, 'none', 'stroke="#aaa" stroke-dasharray="2 4"');
  text(px((b.x + V.footwell_front) / 2 + 0.05), ty(hw - 0.03) + 14, '풋웰', 11, '#888');
  for (const [x, s] of [[0, 1], [0, -1], [L, 1], [L, -1]]) rect(px(x - r), ty(s * V.track / 2 + V.wheel_w / 2), 2 * r * S, V.wheel_w * S, '#222', 'rx="6"');
  // mast base (cross) + post
  const M = V.mast, p = M.profile;
  rect(px(b.x - M.rail_fa / 2), ty(p / 2), M.rail_fa * S, p * S, '#b8bcc2');
  rect(px(b.x - p / 2), ty(p / 2 + M.stub_lat), p * S, (2 * M.stub_lat + p) * S, '#b8bcc2');
  rect(px(b.x + p / 2), ty(p / 2), M.boom * S, p * S, '#c8ccd0', 'stroke="#888" stroke-dasharray="3 2"');

  // ---- side view (X right, Z up) ------------------------------------------------------------
  text(X0, 560, '측면도 (왼쪽에서) — 앞 →', 18, '#111', 'start', 700);
  line(px(R) - 40, sz(0), px(F) + 60, sz(0), '#999', 1);
  out.push(`<polygon points="${profile().map(([x, z]) => `${px(x).toFixed(1)},${sz(z).toFixed(1)}`).join(' ')}" fill="#f4f4f4" stroke="#555" stroke-width="1.5"/>`);
  for (const x of [0, L]) out.push(`<circle cx="${px(x)}" cy="${sz(r)}" r="${r * S}" fill="#222"/>`);
  const zLid = V.rim_z + V.lid.t;
  rect(px(b.x - b.fa / 2), sz(V.rim_z), b.fa * S, b.depth * S, 'none', 'stroke="#888" stroke-dasharray="6 4"');
  rect(px(b.x - M.rail_fa / 2), sz(zLid + p), M.rail_fa * S, p * S, '#b8bcc2');
  rect(px(b.x - p / 2), sz(zLid + p + M.post), p * S, M.post * S, '#b8bcc2');
  rect(px(b.x + p / 2), sz(zLid + p + M.boom_z + p / 2), M.boom * S, p * S, '#b8bcc2');

  // ---- parts, numbered ---------------------------------------------------------------------
  const legend = [];
  PARTS.forEach((pt, i) => {
    const n = i + 1, [x, y, z] = pt.pos, [sx, sy, szz] = pt.size, c = STEP_COLOR[pt.step];
    const zb = pt.id === 'laptop' ? z - 0.009 : z - szz / 2;          // laptop pos is the base, the screen rises from it
    rect(px(x - sx / 2), ty(y + sy / 2), sx * S, sy * S, c, 'fill-opacity="0.45" stroke="#333" stroke-width="0.8"');
    rect(px(x - sx / 2), sz(zb + szz), sx * S, szz * S, c, 'fill-opacity="0.45" stroke="#333" stroke-width="0.8"');
    for (const [cx, cy] of [[px(x), ty(y)], [px(x), sz(zb + szz / 2)]]) {
      out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9" fill="${c}" stroke="#111" stroke-width="1"/>`);
      text(cx, cy + 4, n, 11, '#111', 'middle', 700);
    }
    legend.push([n, pt, c]);
  });

  // ---- dimensions -----------------------------------------------------------------------------
  dim(px(0), ty(-hw) + 40, px(L), ty(-hw) + 40, `휠베이스 ${mm(L)}`, 18);
  dim(px(R), ty(-hw) + 80, px(F), ty(-hw) + 80, `전장 ${mm(F - R)} (사진 기준, 사양 980)`, 18);
  dim(px(F) + 50, ty(V.track / 2), px(F) + 50, ty(-V.track / 2), `윤거 ${mm(V.track)}`, 10);
  dim(px(R) - 30, ty(hw), px(R) - 30, ty(-hw), `차폭 ${mm(2 * hw)}`, -8);
  const lid = PARTS.find((q) => q.id === 'lidar'), cam = PARTS.find((q) => q.id === 'camera'), lap = PARTS.find((q) => q.id === 'laptop');
  dim(px(F) + 50, sz(0), px(F) + 50, sz(lid.pos[2]), `LiDAR 스캔면 ${mm(lid.pos[2])}`, 10);
  dim(px(F) + 160, sz(0), px(F) + 160, sz(cam.pos[2]), `카메라 ${mm(cam.pos[2])} (12° 하향)`, 10);
  dim(px(R) - 30, sz(0), px(R) - 30, sz(lap.pos[2] - 0.009 + lap.size[2]), `노트북 화면 상단 ${mm(lap.pos[2] - 0.009 + lap.size[2])}`, -8);
  dim(px(R) - 120, sz(0), px(R) - 120, sz(V.rim_z), `베이 테두리 ${mm(V.rim_z)} (추정)`, -8);

  // ---- legend --------------------------------------------------------------------------------
  const LX = 1180;
  text(LX, 40, '부품 (번호 = 3D 툴팁과 같은 config 항목)', 16, '#111', 'start', 700);
  legend.forEach(([n, pt, c], i) => {
    const y = 72 + i * 25;
    out.push(`<circle cx="${LX + 10}" cy="${y - 4}" r="9" fill="${c}" stroke="#111"/>`);
    text(LX + 10, y, n, 11, '#111', 'middle', 700);
    text(LX + 26, y, `${pt.name.split(/ [(—]/)[0]}  ${pt.ref}  [${pt.src}]`, 14, '#222', 'start');
  });
  const y0 = 72 + legend.length * 25 + 20;
  text(LX, y0, '조립 단계 색', 14, '#111', 'start', 700);
  ['순정', '베이', '뚜껑·마스트', '센서', '구동 전자부', 'E-stop', '노트북'].forEach((t, i) => {
    rect(LX + (i % 4) * 110, y0 + 12 + Math.floor(i / 4) * 24, 14, 14, STEP_COLOR[i], 'fill-opacity="0.6" stroke="#333"');
    text(LX + 20 + (i % 4) * 110, y0 + 24 + Math.floor(i / 4) * 24, `${i} ${t}`, 12, '#222', 'start');
  });
  const y1 = y0 + 90, RL = turnRadius(L, V.steer_left), RR = turnRadius(L, V.steer_right);
  text(LX, y1, '핵심 치수', 14, '#111', 'start', 700);
  [`휠베이스 ${mm(L)} · 윤거 ${mm(V.track)} · 바퀴 반경 ${mm(r * 10) / 10}  [실측]`,
    `최소 회전반경 좌 ${RL.toFixed(2)} / 우 ${RR.toFixed(2)} m  [실측]`,
    `뚜껑 ${mm(V.lid.lat)}×${mm(V.lid.fa)}×${mm(V.lid.t)} · 마스트 기둥 ${mm(M.post)} · 붐 ${mm(M.boom)}`,
    '노트북: 키보드 뒤 · 힌지 앞 · 화면이 후방을 향함',
    '스페어타이어 제거 (나사 2개) → 트레이 공간',
    '추정값은 config.js 에서 실측으로 교체'].forEach((t, i) => text(LX, y1 + 24 + i * 22, t, 14, '#333', 'start'));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1180" width="1800" height="1180" font-family="Apple SD Gothic Neo, Noto Sans KR, Arial, sans-serif"><rect width="1800" height="1180" fill="#fff"/>${out.join('')}</svg>`;
}
