// 실측 tab: what to measure before the printed parts can be designed, one step at a time.
// Order groups the work by what has to come apart (nothing → front kingpin → left rear wheel off → wheel on),
// so each wheel comes off once. `also` = extra parts kept visible in the "실측할 부분만 보기" view.
// Values and parameter names: resources/mrider cad/*.scad and docs/order-log.md V3/V4 (origin/main 343f09a).
// Diagrams are schematic, not to scale. hardware/chassis/measure/build.mjs prints the same content as a PDF.

const ARROW = 'mdArr';   // unique marker id — the circuit tab's SVG lives in the same document
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200" font-family="sans-serif" font-size="12">
<defs><marker id="${ARROW}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#d9480f"/></marker></defs>
<rect width="340" height="200" fill="#fff"/>${body}</svg>`;
const dim = (x1, y1, x2, y2, label, lx, ly, c = '#d9480f') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.8" marker-start="url(#${ARROW})" marker-end="url(#${ARROW})"/>`
  + `<text x="${lx}" y="${ly}" fill="${c}" font-weight="bold" text-anchor="middle">${label}</text>`;
// `o` may carry its own fill; a second fill attribute would be ignored, so the default only goes in without one.
const txt = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o.includes('fill=') ? '' : 'fill="#222" '}${o}>${s.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`;
const GRAY = 'fill="#9aa5b1" stroke="#333"', WHITE = 'fill="#fff" stroke="#333"';

const magnet = (d, t) => svg(`
  ${txt(90, 22, '위에서', 'text-anchor="middle"')}${txt(260, 22, '옆에서', 'text-anchor="middle"')}
  <circle cx="90" cy="95" r="48" ${GRAY}/>
  ${dim(42, 160, 138, 160, `지름 ${d}`, 90, 182)}
  <rect x="210" y="80" width="96" height="28" ${GRAY}/>
  ${dim(210, 130, 306, 130, '지름', 258, 150)}${dim(320, 80, 320, 108, '두께', 320, 72)}
  ${txt(258, 190, `두께 ${t}`, 'text-anchor="middle" fill="#d9480f" font-weight="bold"')}`);

// six-lobe hub inside the fixed nose ring, end view
const hubEnd = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="62" ${GRAY}/>`
  + `<circle cx="${cx}" cy="${cy}" r="30" ${WHITE}/>`
  + [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${cx + 30 * Math.cos(i * Math.PI / 3)}" cy="${cy + 30 * Math.sin(i * Math.PI / 3)}" r="11" ${WHITE}/>`).join('')
  + `<circle cx="${cx}" cy="${cy}" r="30" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="3" fill="#333"/>`;

const D = {
  lidar: svg(`
    ${txt(10, 18, '옆에서')}
    <rect x="70" y="140" width="120" height="22" ${GRAY}/>
    <rect x="80" y="62" width="100" height="78" fill="#3a3f45" stroke="#333"/>
    <rect x="80" y="92" width="100" height="10" fill="#c92a2a"/>
    <line x1="60" y1="97" x2="215" y2="97" stroke="#c92a2a" stroke-dasharray="4 3"/>${txt(160, 88, '스캔면', 'fill="#c92a2a"')}
    ${dim(50, 62, 50, 162, '', 0, 0)}${txt(10, 115, '전체')}${txt(10, 130, '높이')}
    ${dim(205, 97, 205, 162, '', 0, 0)}${txt(212, 125, '바닥→')}${txt(212, 140, '스캔면')}
    <path d="M190 151 h22" stroke="#1971c2" stroke-width="3" marker-end="url(#${ARROW})"/>${txt(150, 185, '케이블 방향?', 'fill="#1971c2"')}
    ${txt(268, 18, '바닥')}
    <rect x="255" y="40" width="70" height="70" ${GRAY}/>
    ${[[265, 50], [315, 50], [265, 100], [315, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" ${WHITE}/>`).join('')}
    ${dim(265, 122, 315, 122, '구멍 간격', 290, 140)}${txt(250, 165, '구멍 개수 ·')}${txt(250, 180, '나사 굵기')}`),
  camera: svg(`
    ${txt(10, 18, '앞에서')}
    <rect x="50" y="60" width="150" height="56" ${GRAY}/>
    <circle cx="125" cy="88" r="16" fill="#222"/><circle cx="125" cy="88" r="6" fill="#4dabf7"/>
    <circle cx="125" cy="116" r="5" ${WHITE}/>${txt(60, 150, '바닥에 삼각대 나사(1/4")가 있나?')}
    ${dim(50, 44, 200, 44, '가로', 125, 36)}
    ${dim(215, 88, 215, 116, '', 0, 0)}${txt(222, 98, '바닥→')}${txt(222, 113, '렌즈 중심')}
    ${dim(30, 60, 30, 116, '', 0, 0)}${txt(4, 92, '높이')}
    <path d="M200 70 h40" stroke="#1971c2" stroke-width="3" marker-end="url(#${ARROW})"/>${txt(238, 66, '케이블', 'fill="#1971c2"')}
    ${txt(60, 175, '+ 깊이(앞뒤 두께), 기본 클립 모양')}`),
  profile: svg(`
    ${txt(10, 18, '기둥 끝을 정면에서')}
    <rect x="110" y="40" width="120" height="120" ${GRAY}/>
    <rect x="152" y="40" width="36" height="26" fill="#fff"/><rect x="152" y="134" width="36" height="26" fill="#fff"/>
    <rect x="110" y="82" width="26" height="36" fill="#fff"/><rect x="204" y="82" width="26" height="36" fill="#fff"/>
    <circle cx="170" cy="100" r="13" ${WHITE}/>
    ${dim(110, 180, 230, 180, '바깥 (20?)', 170, 197)}
    ${dim(152, 30, 188, 30, '홈 입구 (~6)', 170, 22)}
    <line x1="180" y1="94" x2="262" y2="70" stroke="#333"/>${txt(250, 64, '가운데 구멍 지름')}`),
  hex: svg(`
    ${txt(10, 18, '볼트 머리를 위에서')}
    <polygon points="${[0, 1, 2, 3, 4, 5].map((i) => `${120 + 60 * Math.cos(Math.PI / 2 + i * Math.PI / 3)},${100 - 60 * Math.sin(Math.PI / 2 + i * Math.PI / 3)}`).join(' ')}" ${GRAY}/>
    ${dim(68, 100, 172, 100, 'HEAD_AF', 120, 92, '#2b8a3e')}${txt(120, 125, '✔ 평평한 면 사이', 'text-anchor="middle" fill="#2b8a3e" font-weight="bold"')}
    <line x1="120" y1="40" x2="120" y2="160" stroke="#c92a2a" stroke-dasharray="4 3"/>${txt(126, 180, '✘ 모서리 사이 아님', 'fill="#c92a2a"')}
    ${txt(200, 70, '캘리퍼 턱을')}${txt(200, 86, '마주 보는 평평한')}${txt(200, 102, '면 두 개에 대고')}${txt(200, 126, '세 방향 재서')}${txt(200, 142, '가장 큰 값')}`),
  stack: svg(`
    ${txt(10, 18, '볼트를 옆에서')}
    <rect x="40" y="168" width="200" height="22" fill="#ced4da" stroke="#333"/>${txt(245, 184, '바퀴 쪽 받침')}
    <rect x="70" y="156" width="140" height="12" fill="#adb5bd" stroke="#333"/>${txt(245, 166, '← 와셔')}
    <rect x="95" y="104" width="90" height="52" ${GRAY}/>${txt(140, 135, '육각 머리', 'text-anchor="middle"')}
    <rect x="125" y="92" width="30" height="12" ${GRAY}/>${txt(165, 90, '작은 돌기')}
    <line x1="60" y1="156" x2="290" y2="156" stroke="#2b8a3e" stroke-dasharray="4 3"/>
    ${dim(228, 92, 228, 156, 'STACK_H', 270, 128, '#2b8a3e')}
    ${dim(80, 104, 80, 156, 'HEAD_H', 44, 134)}
    ${txt(150, 60, '기준선 = 와셔 윗면 (와셔 두께는 빼기)', 'text-anchor="middle" fill="#2b8a3e" font-weight="bold"')}`),
  hubNose: svg(`
    ${txt(10, 18, '바퀴를 뗀 뒷바퀴 축, 정면에서')}
    ${hubEnd(110, 108)}
    <line x1="160" y1="70" x2="215" y2="55" stroke="#333"/>${txt(218, 52, '회색 원통 = 노즈')}${txt(218, 68, '안 돎 → 브래킷 자리', 'fill="#555"')}
    <line x1="122" y1="100" x2="215" y2="120" stroke="#333"/>${txt(218, 122, '흰 돌기 = 허브')}${txt(218, 138, '바퀴와 돎 → 자석 링', 'fill="#555"')}
    ${txt(30, 192, '손가락을 대고 축을 돌려 보기: 돌면 허브, 가만히 있으면 노즈')}`),
  nose: svg(`
    ${txt(10, 18, '노즈 바깥 지름')}
    ${hubEnd(110, 108)}
    ${dim(48, 182, 172, 182, 'N1', 110, 198)}
    <line x1="48" y1="108" x2="48" y2="186" stroke="#d9480f" stroke-dasharray="3 3"/><line x1="172" y1="108" x2="172" y2="186" stroke="#d9480f" stroke-dasharray="3 3"/>
    ${txt(200, 70, 'N1 < 78 mm')}${txt(200, 86, '→ 팔이 바깥으로', 'fill="#555"')}
    ${txt(200, 118, 'N1 > 78 mm')}${txt(200, 134, '→ 팔이 안쪽으로', 'fill="#555"')}
    ${txt(200, 166, '(78 = 자석 링 지름)', 'fill="#555"')}`),
  radial: svg(`
    ${txt(10, 18, '축에서 가장 가까운 장애물까지')}
    <circle cx="110" cy="108" r="22" ${WHITE}/><circle cx="110" cy="108" r="3" fill="#333"/>
    <circle cx="110" cy="108" r="70" fill="none" stroke="#2b8a3e" stroke-dasharray="5 4"/>${txt(30, 192, '초록 점선 = 반지름 46 mm (링 + 센서 자리)', 'fill="#2b8a3e"')}
    <rect x="196" y="40" width="60" height="120" fill="#868e96" stroke="#333"/>${txt(262, 96, '차체·')}${txt(262, 112, '서스펜션')}${txt(262, 128, '등')}
    ${dim(110, 108, 196, 108, 'RADIAL_ROOM', 150, 98)}`),
  axialOff: svg(`
    ${txt(10, 18, '바퀴를 뗀 상태, 옆에서')}
    <rect x="20" y="40" width="110" height="130" ${GRAY}/>${txt(40, 110, '기어박스')}
    <rect x="130" y="70" width="45" height="70" fill="#868e96" stroke="#333"/>${txt(136, 160, '노즈')}
    <rect x="175" y="82" width="55" height="46" ${WHITE}/>${txt(184, 110, '허브')}
    <line x1="10" y1="105" x2="330" y2="105" stroke="#333" stroke-dasharray="8 4"/>
    ${dim(130, 56, 175, 56, '노즈 길이', 152, 46)}
    ${dim(175, 150, 230, 150, '허브가 나온 길이', 220, 172)}`),
  axialOn: svg(`
    ${txt(10, 18, '바퀴를 끼운 상태, 옆에서')}
    <rect x="20" y="40" width="110" height="130" ${GRAY}/>${txt(40, 110, '기어박스')}
    <rect x="130" y="70" width="45" height="70" fill="#868e96" stroke="#333"/>
    <rect x="175" y="82" width="55" height="46" ${WHITE}/>
    <rect x="210" y="20" width="40" height="170" fill="#343a40" stroke="#111"/>${txt(258, 110, '바퀴')}
    ${dim(130, 56, 175, 56, 'N2', 152, 46)}${txt(100, 196, 'N2 = 바퀴를 끼워도 보이는 노즈 길이')}
    ${dim(175, 152, 210, 152, 'AXIAL', 192, 172)}`),
};

export const MSTEPS = [
  // --- 지금 바로: 부품만 손에 들고 -----------------------------------------------------------
  { group: '지금 바로 (부품만 손에)', at: 'ring', title: '엔코더 자석 크기',
    why: '자석 링에 박을 원판 자석입니다. 링 구멍에 억지로 끼워 넣는 구조라 0.1 mm 차이도 중요합니다.',
    tools: '캘리퍼 (버니어 캘리퍼스)',
    do: ['자석 3개를 하나씩 떼어 냅니다.', '각각 지름과 두께를 잽니다.', '세 값 중 가장 큰 값을 적습니다.'],
    warn: '자석이 쇠 캘리퍼 턱에 달라붙습니다. 천천히 대고, 자석끼리 다시 붙지 않게 떨어뜨려 두세요.',
    out: 'drive_encoder_carrier.scad → MAG_D (지금 5.0) · MAG_T (지금 2.0)', svg: magnet('MAG_D', 'MAG_T') },
  { group: '지금 바로 (부품만 손에)', at: 'as5600', title: 'AS5600 자석 크기',
    why: '조향각 센서용 작은 자석입니다. 킹핀 캡의 자석 자리가 이 크기로 파입니다.',
    tools: '캘리퍼',
    do: ['AS5600 키트에 든 원판 자석을 꺼냅니다.', '지름과 두께를 잽니다.', '원작자 값(4.04 × 1.63)과 0.1 mm 넘게 다르면 기록합니다.'],
    warn: '얇고 잘 깨집니다. 캘리퍼로 세게 조이지 마세요.',
    out: 'steering_magnet_cap.scad → MAG_D (지금 4.04) · MAG_T (지금 1.63)', svg: magnet('MAG_D', 'MAG_T') },
  { group: '지금 바로 (부품만 손에)', at: 'lidar', title: 'LiDAR (RPLIDAR A2)',
    why: '기둥 꼭대기 캡 위에 올라갑니다. 캡 윗면 구멍과, 스캔면이 가리지 않는 높이가 이 값으로 정해집니다. mrider 문서는 A1M8 기준이라 우리 A2로 다시 재야 합니다.',
    tools: '캘리퍼, 자',
    do: ['뒤집어서 바닥 나사 구멍 개수를 셉니다.', '나사 굵기를 확인합니다 (구멍에 맞는 볼트를 대 보거나 설명서 확인).', '구멍 중심과 중심 사이 간격을 잽니다.', '바닥부터 꼭대기까지 전체 높이를 잽니다.', '바닥부터 회전하는 창의 가운데(스캔면)까지 높이를 잽니다.', '케이블이 어느 방향으로 나오는지, 커넥터가 차지하는 공간을 봅니다.'],
    warn: '사진을 위아래·옆에서 한 장씩 찍어 두면 설계할 때 편합니다.',
    out: 'hardware/cad/lidar_cap.scad → LIDAR_HOLE_R (29.5 반영됨)', svg: D.lidar },
  { group: '지금 바로 (부품만 손에)', at: 'camera', title: '카메라',
    why: '붐 끝 마운트에 고정됩니다. 삼각대 나사가 있으면 볼트 하나로 끝나고, 없으면 감싸는 클립을 설계해야 합니다.',
    tools: '캘리퍼, 자',
    do: ['본체 가로 · 높이 · 깊이를 잽니다 (렌즈 튀어나온 부분 포함).', '바닥에 1/4" 삼각대 나사 구멍이 있는지 봅니다.', '바닥부터 렌즈 중심까지 높이를 잽니다.', '케이블이 나오는 방향을 봅니다.', '기본으로 달린 클립(모니터 걸이)의 모양을 사진으로 남깁니다.'],
    warn: '',
    out: 'hardware/cad/camera_mount.scad → TRIPOD_D (1/4" 반영됨)', svg: D.camera },
  { group: '지금 바로 (부품만 손에)', at: 'mast', title: '2020 프로파일 기둥 끝',
    why: 'LiDAR 캡이 기둥 끝에 끼워집니다. 너무 빡빡하면 안 들어가고, 헐거우면 흔들립니다.',
    tools: '캘리퍼',
    do: ['기둥(500 mm) 끝을 정면으로 봅니다.', '바깥 가로 · 세로를 잽니다 (20.0인지).', '가운데 구멍 지름을 잽니다.', '홈 입구 폭을 잽니다 (약 6).'],
    warn: '자른 쪽 끝은 버(거스러미)가 있을 수 있습니다. 공장 쪽 끝을 재세요.',
    out: 'LiDAR 캡 설계 (끼움 치수)', svg: D.profile },

  // --- 앞바퀴 킹핀: 바퀴는 그대로 -----------------------------------------------------------
  { group: '앞바퀴 킹핀 (바퀴 그대로)', at: 'as5600', also: ['wheelFL'], title: '킹핀 볼트 머리 크기 (HEAD_AF)',
    why: '자석 캡이 이 육각 머리에 씌워집니다. 원작자 차는 13.3이었는데 우리 차는 다를 수 있습니다.',
    tools: '캘리퍼',
    do: ['앞바퀴 위쪽, 바퀴를 꺾으면 같이 도는 볼트 머리를 찾습니다 (왼쪽 앞바퀴).', '캘리퍼 턱을 마주 보는 평평한 면 두 개에 댑니다.', '방향을 바꿔 세 번 재고 가장 큰 값을 적습니다.'],
    warn: '모서리와 모서리 사이를 재면 안 됩니다 (그림의 빨간 점선). 그 값은 약 15% 더 큽니다.',
    out: 'steering_magnet_cap.scad → HEAD_AF (지금 13.3, 원작자 차)', svg: D.hex },
  { group: '앞바퀴 킹핀 (바퀴 그대로)', at: 'as5600', also: ['wheelFL'], title: '킹핀 볼트 머리 높이 (STACK_H)',
    why: '캡 안쪽 소켓 깊이입니다. 지금 값 8.0은 임시값이라, 이 값이 없으면 캡을 출력할 수 없습니다.',
    tools: '캘리퍼 (끝의 깊이 막대 사용)',
    do: ['볼트 아래 와셔의 윗면을 찾습니다 — 이게 기준선입니다.', '와셔 윗면부터 볼트 꼭대기 작은 돌기 끝까지 높이를 잽니다 → STACK_H.', '육각 부분만의 높이도 잽니다 → HEAD_H.', '볼트 위로 10 cm쯤 비어 있는지 눈으로 봅니다.'],
    warn: '와셔까지 포함해서 재면 안 됩니다. 원작자가 그렇게 10.0을 쟀다가 틀렸습니다. 너무 얕으면 캡이 흔들리고, 너무 깊으면 돌지 않는 부분에 닿습니다.',
    out: 'steering_magnet_cap.scad → STACK_H (지금 8.0 임시) · HEAD_H (지금 5.3)', svg: D.stack },

  // --- 왼쪽 뒷바퀴를 떼고 ---------------------------------------------------------------------
  { group: '왼쪽 뒷바퀴 떼고', at: 'drive_gb_l', title: '허브와 노즈 구별하기',
    why: '다음 단계들은 이 두 부분을 헷갈리면 전부 틀립니다. 자석 링은 허브에, 센서 브래킷은 노즈에 붙습니다.',
    tools: '손가락',
    do: ['왼쪽 뒷바퀴를 뗍니다.', '축 끝을 정면에서 봅니다.', '손가락을 대고 축을 손으로 돌려 봅니다.', '같이 도는 흰 돌기 = 허브, 가만히 있는 회색 원통 = 노즈.'],
    warn: '앞쪽 가운데의 조향 모터 출력부도 비슷하게 생겼습니다. 그건 재지 마세요 — 뒷바퀴 축입니다.',
    out: '숫자 없음 — 다음 단계 준비', svg: D.hubNose, fig: 'drive-encoder-bracket-mount' },
  { group: '왼쪽 뒷바퀴 떼고', at: 'drive_gb_l', title: '노즈 바깥 지름 (N1)',
    why: '센서 브래킷이 노즈를 감싸 물립니다. 이 값이 78 mm(자석 링)보다 작은지 큰지에 따라 브래킷 모양이 정반대가 됩니다. 문서에도 72–75와 85–90 두 추정만 있어서 꼭 재야 합니다.',
    tools: '캘리퍼',
    do: ['회색 원통(노즈)의 바깥 지름을 잽니다.', '방향을 바꿔 세 번 잽니다.', '세 값을 모두 적습니다.'],
    warn: '흰 허브를 재면 안 됩니다 (허브는 이미 62.63으로 잼). 사진으로 어림잡지 말고 캘리퍼로 재세요.',
    out: 'hardware/cad/hall_bracket.scad → NOSE_D (75 반영됨) · 체크리스트 5번 N1', svg: D.nose, fig: 'nose-diameter-decides' },
  { group: '왼쪽 뒷바퀴 떼고', at: 'ring', also: ['drive_gb_l'], title: '링 둘레 공간 (RADIAL_ROOM)',
    why: '자석 링(반지름 39)과 센서(+7)가 들어갈 자리가 있는지입니다. 원작자도 아직 안 잰 값입니다. 넣으면 scad가 자동으로 들어가는지 검사합니다.',
    tools: '자, 종이',
    do: ['허브 끝에서 바깥으로 8 mm 폭 안을 봅니다 (링이 들어갈 자리).', '축 중심에서 가장 가까운 장애물(차체, 서스펜션, 볼트 등)까지 거리를 잽니다.', '쉬운 확인: 지름 92 mm 원을 종이에 오려 허브에 대 보고 걸리는 데가 없으면 OK.'],
    warn: '46 mm보다 작으면 링이나 센서가 닿습니다. 그 경우 설계를 바꿔야 하니 바로 알려 주세요.',
    out: 'drive_encoder_carrier.scad → RADIAL_ROOM (지금 -1 = 안 잼)', svg: D.radial },
  { group: '왼쪽 뒷바퀴 떼고', at: 'drive_gb_l', title: '노즈 · 허브 길이 (옆에서)',
    why: '센서가 자석 줄 한가운데를 보게 하려면, 노즈 끝면에서 링까지 축 방향 거리를 알아야 합니다.',
    tools: '캘리퍼 (깊이 막대), 자',
    do: ['옆에서 봅니다.', '노즈 길이: 기어박스 몸통에서 노즈 끝면까지.', '허브가 나온 길이: 노즈 끝면에서 흰 허브 끝까지.'],
    warn: '',
    out: '홀센서 브래킷 설계 (센서 위치)', svg: D.axialOff },

  // --- 바퀴를 다시 끼우고 ---------------------------------------------------------------------
  { group: '바퀴 다시 끼우고', at: 'drive_gb_l', also: ['wheelRL', 'ring'], title: '바퀴 끼운 상태의 틈 (N2 · AXIAL_GAP)',
    why: '바퀴가 노즈 일부를 가립니다. 브래킷이 잡을 수 있는 길이(N2)와, 링이 들어갈 틈(AXIAL_GAP)은 바퀴를 끼운 상태에서만 알 수 있습니다.',
    tools: '자, 얇은 막대(빨대 등)',
    do: ['바퀴를 다시 끼웁니다.', 'N2: 바퀴를 끼워도 보이는 노즈 길이를 잽니다.', 'AXIAL_GAP: 노즈 끝면에서 바퀴 안쪽 면까지 틈을 잽니다 (링 폭 6 mm + 양쪽 1 mm가 들어가야 함).'],
    warn: '손이 안 들어가면 시험 링(gauge)을 출력해 끼워 보는 것으로 대신해도 됩니다.',
    out: '체크리스트 5번 N2 · drive_encoder_carrier.scad → AXIAL_GAP (지금 8.0, 원작자 차)', svg: D.axialOn },
];

// Last page: every value on one sheet, in the order it is taken.
export const MSUMMARY = [
  ['엔코더 자석 지름 · 두께', 'carrier MAG_D · MAG_T', '5.0 · 2.0'],
  ['AS5600 자석 지름 · 두께', 'cap MAG_D · MAG_T', '4.04 · 1.63'],
  ['LiDAR 구멍 · 높이 · 스캔면 · 케이블', 'lidar_cap LIDAR_HOLE_R', 'M3 ×4, 반지름 29.5'],
  ['카메라 크기 · 삼각대 나사 · 렌즈 높이', 'camera_mount TRIPOD_D', '1/4"-20'],
  ['2020 끝 바깥 · 홈 · 가운데 구멍', 'lidar_cap · camera_mount', '20 · 5.3/8.5 · 4.2'],
  ['킹핀 볼트 머리 (평평한 면 사이)', 'cap HEAD_AF', '13.1 (실측 12.9–13.0, 출력 맞춤)'],
  ['와셔 윗면 → 볼트 꼭대기 · 육각 높이', 'cap STACK_H · HEAD_H', '8.0 임시 · 5.3'],
  ['노즈 바깥 지름', 'hall_bracket NOSE_D', '75'],
  ['축 → 가장 가까운 장애물', 'carrier · hall_bracket RADIAL_ROOM', '> 46 (확인)'],
  ['노즈 길이 · 허브 나온 길이', 'hall_bracket NOSE_L', '2.8 · 11.6'],
  ['바퀴 끼운 노즈 길이 · 링 틈', 'hall_bracket · carrier AXIAL_GAP', '8.0 (실측)'],
];
