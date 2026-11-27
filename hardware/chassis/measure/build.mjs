// 실측 안내서 PDF — the simulator's 실측 tab, printed. Content is NOT copied: it is imported from
// src/tools/sim_web/src/measure.js, so editing the tab and re-running this keeps both in step.
//
//   node hardware/chassis/measure/build.mjs        (from the repo root; needs google-chrome)
//
// Writes measure.html next to this file and hardware/chassis/measure.pdf.
// img/step-NN.png are 3D views captured from the 실측 tab (body hidden, orange box = the part).
// shortcut: the 3D captures are taken by hand, not by this script; re-capture them if a step's part changes.
import { writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { MSTEPS, MSUMMARY } from '../../../src/tools/sim_web/src/measure.js';

const here = dirname(fileURLToPath(import.meta.url));
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const groups = [...new Set(MSTEPS.map((s) => s.group))];

const step = (s, i) => {
  const img = `img/step-${String(i + 1).padStart(2, '0')}.png`;
  return `<section class="card">
  <div class="head"><span class="no">${i + 1}</span><div><span class="chip">${esc(s.group)}</span><h2>${esc(s.title)}</h2></div></div>
  <div class="why">${esc(s.why)}</div>
  <div class="row"><div class="fig">${s.svg.replaceAll('mdArr', `mdArr${i}`)}</div>${existsSync(join(here, img)) ? `<div class="fig"><img src="${img}"><div class="cap">시뮬레이터에서 본 위치 — 주황 상자</div></div>` : ''}</div>
  <div class="row"><div class="text">
    <h3>준비물</h3><p>${esc(s.tools)}</p>
    <h3>방법</h3><ol>${s.do.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
    ${s.warn ? `<p class="warn"><b>주의</b> ${esc(s.warn)}</p>` : ''}
    <p class="out">값이 들어갈 곳: <code>${esc(s.out)}</code></p>
  </div><div class="rec"><b>잰 값</b><div class="line"></div><div class="line"></div><div class="line"></div><div class="sub">날짜 · 잰 사람</div><div class="line"></div></div></div>
</section>`;
};

const html = `<!doctype html>
<!-- 생성 파일: hardware/chassis/measure/build.mjs 가 만든다. 직접 고치지 말고 src/tools/sim_web/src/measure.js 를 고친다. -->
<html lang="ko"><head><meta charset="utf-8"><title>MRider-Real 실측 안내서</title>
<style>
  @page { size: A4; margin: 11mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Noto Sans CJK KR", "Malgun Gothic", sans-serif; font-size: 9.6pt; line-height: 1.45; color: #1f2937; margin: 0; }
  h1 { font-size: 19pt; margin: 0 0 2mm; } h2 { font-size: 13pt; margin: 0; } h3 { font-size: 10pt; margin: 2mm 0 0.8mm; color: #92400e; }
  p { margin: 0 0 1.5mm; } ol { margin: 0 0 1.5mm; padding-left: 5mm; } li { margin-bottom: 0.6mm; }
  .sub { color: #6b7280; font-size: 8.5pt; }
  .card { border: 0.4mm solid #d1d5db; border-radius: 2mm; padding: 3mm 3.5mm; margin-bottom: 4mm; page-break-inside: avoid; }
  .head { display: flex; gap: 3mm; align-items: center; margin-bottom: 1.5mm; }
  .no { font-size: 16pt; font-weight: bold; color: #fff; background: #1e3a8a; border-radius: 50%; width: 10mm; height: 10mm; display: flex; align-items: center; justify-content: center; flex: none; }
  .chip { display: inline-block; font-size: 8pt; background: #dbeafe; color: #1e3a8a; border-radius: 3mm; padding: 0 2mm; }
  .why { background: #f0fdf4; border-left: 1mm solid #16a34a; padding: 1.2mm 2.5mm; margin-bottom: 2mm; }
  .row { display: flex; gap: 4mm; align-items: flex-start; }
  .fig { flex: 0 0 68mm; } .fig svg, .fig img { width: 100%; height: 40mm; display: block; border: 0.3mm solid #e5e7eb; border-radius: 1mm; }
  .fig img { object-fit: cover; }
  .cap { font-size: 8pt; color: #6b7280; margin-top: 0.5mm; }
  .text { flex: 1 1 62%; } .rec { flex: 1 1 38%; border: 0.4mm dashed #9ca3af; border-radius: 1.5mm; padding: 2mm; margin-top: 2mm; }
  .line { border-bottom: 0.3mm solid #9ca3af; height: 6mm; }
  .warn { color: #9a3412; } .out code { background: #f3f4f6; padding: 0 1mm; border-radius: 0.8mm; font-size: 8.8pt; }
  table { border-collapse: collapse; width: 100%; } td, th { border: 0.3mm solid #d1d5db; padding: 1.5mm 2mm; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; } td.blank { width: 32mm; }
  .page { page-break-after: always; }
</style></head><body>
<div class="page">
  <h1>MRider-Real 실측 안내서</h1>
  <p class="sub">출력 부품(엔코더 자석 링 · 킹핀 자석 캡 · 홀센서 브래킷 · LiDAR 캡 · 카메라 마운트)을 설계하기 전에 재야 하는 값. 시뮬레이터 <b>실측</b> 탭과 같은 내용입니다.</p>
  <h3>순서 — 바퀴를 한 번만 떼도록 묶었습니다</h3>
  <table><tr><th>묶음</th><th>단계</th></tr>${groups.map((g) => `<tr><td>${esc(g)}</td><td>${MSTEPS.map((s, i) => s.group === g ? `${i + 1}. ${esc(s.title)}` : '').filter(Boolean).join('<br>')}</td></tr>`).join('')}</table>
  <h3>준비물</h3><p>캘리퍼(버니어 캘리퍼스, 깊이 막대 있는 것) · 자 · 종이와 가위(지름 92 mm 원) · 휴대폰 카메라 · 바퀴 뗄 공구</p>
  <h3>규칙</h3><ol><li>사진으로 어림잡지 말고 캘리퍼로 잽니다. 원작자(mrider)는 허브 지름을 사진·줄자로 쟀다가 다섯 번 고쳤습니다.</li><li>같은 곳을 세 번 재서 세 값을 모두 적습니다.</li><li>그림은 이해용이고 실제 비율이 아닙니다.</li><li>잰 값은 각 단계의 점선 칸과 마지막 기록표에 적습니다.</li></ol>
</div>
${MSTEPS.map(step).join('\n')}
<section class="card"><h2>기록표 — 한 장에</h2><p class="sub">오른쪽 "지금" 칸은 현재 파일에 들어 있는 값입니다.</p>
<table><tr><th>무엇</th><th>들어갈 곳</th><th>지금</th><th>잰 값</th></tr>${MSUMMARY.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}<td class="blank"></td></tr>`).join('')}</table></section>
</body></html>`;

const out = join(here, 'measure.html'), pdf = join(here, '..', 'measure.pdf');
writeFileSync(out, html);
execFileSync('google-chrome', ['--headless=new', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, out], { stdio: 'ignore' });
console.log('wrote', out, 'and', pdf);
