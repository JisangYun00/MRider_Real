# MRider-Real — 실차 조립 시뮬레이터

대호토이즈 **랜드로버 디펜더 12V 유아전동차**(#1058, 98 × 56 × 47 cm)를 MRider 방식의
드라이브-바이-와이어 차량으로 개조하기 위한 작업 공간이다.

- `src/tools/sim_web/` — **브라우저에서 도는 시뮬레이터.** 조립 순서(부품이 장착 방향에서 날아와 조립), 주행, 회로 결선도와 3D 배선, 배치도
- `hardware/chassis/` — 샤시 규격, 실측 기록, 차에서 확인할 것 체크리스트(PDF)
- 원설계는 [jrkwon/mrider](https://github.com/jrkwon/mrider) (`resources/mrider/` 에 git 서브모듈)

ROS 2 · Gazebo · GPU 드라이버가 필요 없다. **macOS · Ubuntu · Windows 모두 Node.js 하나로 실행된다.**

| 조립 — 완성 상태 | 후방 — 노트북 화면이 뒤를 향함 |
|---|---|
| ![조립](docs/screenshots/01-assembly.png) | ![후방](docs/screenshots/02-rear-laptop.png) |
| **분해도** | **회로 — 보드를 펼친 결선도** |
| ![분해도](docs/screenshots/03-exploded.png) | ![회로](docs/screenshots/06-circuit.png) |
| **조립 재생 — 마스트가 조각별로 조립** | **회로 3D 배선 — 그 단계 부품만 꺼내 연결** |
| ![조립 재생](docs/screenshots/10-assembly-play.png) | ![3D 배선](docs/screenshots/09-wiring-3d.png) |

---

## 1. 실행하기

### 1-1. Node.js 설치 (한 번만)

버전 **18 이상**이 필요하다(20 LTS 이상 권장). 설치돼 있는지 먼저 확인한다.

```bash
node -v      # v18.x 이상이면 1-2로
```

| OS | 설치 |
|---|---|
| macOS | `brew install node` |
| Ubuntu 22.04 | `curl -fsSL https://deb.nodesource.com/setup_20.x \| sudo -E bash -` → `sudo apt install -y nodejs` |
| Windows | https://nodejs.org 에서 LTS 설치 |

> Ubuntu 기본 `apt install nodejs`는 v12라서 **동작하지 않는다.** 위의 NodeSource 경로를 쓴다.

### 1-2. 받아서 실행

```bash
git clone --recurse-submodules <이 저장소 주소> MRider-Real
cd MRider-Real
bringup/sim_web.sh   # 처음엔 npm install 까지 (three.js, vite — 1분 이내)
```

브라우저가 자동으로 열린다. 안 열리면 터미널에 뜬 `http://localhost:5173/` 을 **Chrome 또는 Firefox로 연다.**
끄려면 터미널에서 `Ctrl + C`. 아래 `npm` 명령은 모두 `src/tools/sim_web/` 에서 실행한다.

### 1-3. 같은 네트워크의 다른 사람에게 보여주기

```bash
bringup/sim_web.sh --host
```

`Network: http://192.168.x.x:5173/` 주소를 같은 와이파이의 다른 노트북·태블릿에서 연다.

### 1-4. 서버 없이 파일로 배포

```bash
npm run build      # src/tools/sim_web/dist/ 생성
npx vite preview   # dist 를 http://localhost:4173 으로 확인
```

`dist/` 폴더를 아무 정적 웹서버(GitHub Pages 등)에 올리면 된다.

### 1-5. 테스트

```bash
npm test           # 조향 기구학 + 결선도의 모든 선이 실제 핀에 연결되는지 검사
```

---

## 2. 화면 사용법

왼쪽 패널 위의 탭 3개와 **보기** 버튼으로 움직인다. 마우스: 왼쪽 드래그 = 회전, 오른쪽 드래그 = 이동, 휠 = 확대.
- **마우스를 올리면** 커서 바로 아래 물체의 이름 · 주문기록 번호(#) · 치수 · 무게 · 값의 출처 · 장착 규격, 그리고 **무엇이고 무슨 일을 하는지 한글 설명**이 뜬다
- 양쪽 패널 제목 옆 **–/+** 로 접고 편다 (화면이 가릴 때)

### 조립 탭
슬라이더로 0 → 6단계: 순정 차량 → 시트 탈거(배터리 베이) → 합판 뚜껑 + 2020 마스트 →
센서(LiDAR · 카메라 · 홀센서 · AS5600 · IMU) → 풋웰 전자부 → E-stop → 노트북(후방, 화면이 뒤를 향함).
단계를 바꾸거나 **▶ 이 단계 조립 재생**을 누르면 그 단계 부품이 **장착 방향에서 하나씩 날아와** 자리를 잡고,
화살표와 규격(길이 · 볼트 · 브래킷 수 · 방향)이 함께 뜬다. 2단계 마스트는 레일 → 스텁 → 기둥 → 붐 → 캡 순서로 조립된다.
**분해도** 체크 시 단계별로 띄워 보여준다.

### 주행 탭
| 입력 | 동작 |
|---|---|
| `W` / `S` | 전진 / 후진 (0.5 m/s, `Shift` 누르면 1.0 m/s) |
| `A` / `D` | 좌 / 우 조향 (실측 한계 좌 14.4°, 우 15.4°) |
| `R` | 원점으로 |
| **Logitech F710** | 뒷면 스위치 **X 모드**, 동글 꽂고 버튼 하나 누른 뒤 **LB를 누른 채** 왼쪽 스틱 ↕ 전후, 오른쪽 스틱 ↔ 조향, RB 터보 |

LiDAR 스캔(빨간 점), 전방 카메라 화면(오른쪽 아래), 주행 궤적, 벽 충돌이 나온다.

![주행](docs/screenshots/05-drive.png)

### 회로 탭
10단계 결선 가이드. 단계마다 **이유 · 작업 순서 · 계측 체크리스트**와 함께
오른쪽에 **보드를 펼친 결선도**가 나온다.
- 보드마다 핀 이름, 저항 · 다이오드 · 커패시터 · 퓨즈를 값과 함께 표시
- 이번 단계의 선은 진하게, 이전 단계는 흐리게 — **선에 마우스를 올리면 양 끝 핀**
- 결선도는 **드래그 = 이동, 휠 = 커서 기준 확대**. `1.6×` · `2.2×` 는 그 단계의 보드로 자동 이동, `맞춤` = 전체
- **`3D 배선`** — 차를 비키고 **그 단계에서 배선하는 부품만** 공중에 꺼내 가깝게 놓는다. 부품 옆 핀 단자에 이름이 붙고,
  선은 단자에서 나와 직각으로 꺾여 반대편 단자에 꽂힌다 (부품을 통과하지 않음). 마지막 `최종 점검` 은 전체 배치
- `원본 도면` = mrider 문서의 그림, 아래 접힌 칸에 **Teensy 핀 배정표**와 **운전 모드별 제어권 표**

![회로 확대 — 센서 → Teensy 단계](docs/screenshots/07-circuit-zoom.png)

### 보기 버튼
- `측면` / `위` / `사선` — 시점
- **`배치도`** — 치수가 들어간 평면도 + 측면도 (config 값으로 자동 생성)
- `측면 제품사진 겹쳐보기` — 제품 사진을 실제 축척으로 겹쳐 모델 형상 비교
- `부품 라벨` — 3D 부품 이름표, `차체 숨기기` — 안쪽 부품에 바로 마우스, `흰/검` — 차체 색 (기본 검정 = 우리 팀 차)

| 배치도 | 측면 제품사진 겹쳐보기 |
|---|---|
| ![배치도](docs/screenshots/08-layout.png) | ![사진 겹쳐보기](docs/screenshots/04-photo-overlay.png) |

---

## 3. 치수 고치기 (실측했을 때)

**모든 숫자는 `src/tools/sim_web/src/config.js` 한 파일에 있다.** 값마다 출처 표시가 붙어 있다:

| 표시 | 뜻 |
|---|---|
| `meas` | 우리 차에서 실측 |
| `spec` | 제조사 사양 |
| `photo` | 사진에서 축척으로 잼 (±10 %) |
| `est` | 추정 — **실측해서 바꿔야 할 값** |
| `datasheet` | 부품 데이터시트 |

값을 바꾸고 저장하면 `npm run dev` 화면이 바로 갱신된다. 회전반경 · 무게중심 · 배치도도 따라 바뀐다.

현재 실측값: 휠베이스 533 mm · 윤거 435 mm · 바퀴 둘레 645 mm · 회전 지름 좌 4.09/4.30 m, 우 3.91 m ·
구동 허브 62.63 mm · 타이로드 290 mm · 조향 암 55 mm · 배터리 베이 330 × 220 mm · 구동 모터 2개.
전체 기록과 근거 사진은 [`hardware/chassis/README.md`](hardware/chassis/README.md) §5.

---

## 4. 폴더 구조

지금 단계는 **시뮬레이션으로 가능성 검증**이다. ROS 2 · 펌웨어 폴더는 그 작업이 시작될 때 만든다 ([계획](docs/plan.md)).

```
MRider-Real/
├── bringup/
│   └── sim_web.sh           사용자 진입점. 웹 시뮬레이터를 띄우고 브라우저를 연다
├── src/tools/sim_web/       웹 시뮬레이터 (three.js + vite)
│   ├── src/config.js        ← 치수 · 부품 위치 (여기만 고치면 됨)
│   ├── src/parts.js         부품 3D 모델 (Teensy, MDDS30, 릴레이 …)
│   ├── src/vehicle.js       차체 · 하부 · 마스트
│   ├── src/circuit.js       회로 단계 설명 · 핀 배정 · 모드 표
│   ├── src/schematic.js     결선도 (보드 · 핀 · 연결)
│   ├── src/layout.js        배치도 (평면 · 측면)
│   ├── src/kinematics.js    자전거 모델 · 회전반경 · 조향 링크 · 전복 (테스트 있음)
│   ├── src/main.js          화면 · 조작
│   └── public/              제품 사진 · mrider 원본 회로도 SVG
├── hardware/chassis/        샤시 규격 · 실측 기록 · checklist.pdf (원본 checklist/)
├── docs/
│   ├── plan.md              앞으로의 계획
│   ├── screenshots/         README 화면 캡처
│   ├── photos/              실물 · 부품 · 하부 사진 (2026-10-28), 1108 mrider/ = 실측 사진 (2026-11-08)
│   └── manuals/             차량 설명서 (한국어 defender.pdf, 폴란드어 QLS-8626)
├── resources/               참고 자료 (실행에 쓰지 않음, 고치지 않음)
│   ├── MRider_System_Architecture.pdf   초기 아키텍처 구상 (확정 아님)
│   ├── mrider/                          원설계 문서 · ROS 2 워크스페이스 (서브모듈)
│   └── mrider-labs-2026-fall-2026211678/ 강의 랩 (사본, git 이력 없음)
└── output/                  (커밋하지 않음) 실행 결과
```

---

## 5. 문제 해결

| 증상 | 해결 |
|---|---|
| `npm: command not found` | 1-1 Node.js 설치 |
| `npm install` 에서 엔진 오류 / 문법 오류 | `node -v` 가 18 미만 — Ubuntu 기본 nodejs 대신 NodeSource 설치 |
| 화면이 검고 패널만 보임 | 브라우저 하드웨어 가속 켜기 (Chrome: `chrome://settings/system`), `chrome://gpu` 에서 WebGL 확인 |
| `Port 5173 is in use` | 이미 켜진 서버가 있음 — 그 터미널을 쓰거나 `npm run dev -- --port 5174` |
| F710 이 반응 없음 | 뒷면 스위치 **X**, 동글 꽂은 뒤 **아무 버튼을 한 번** 눌러야 브라우저가 인식, **LB를 누른 채** 조작 |
| 수정했는데 화면이 그대로 | 브라우저 새로고침 (`Cmd/Ctrl + Shift + R`) |

---

## 6. 아직 확인이 필요한 것

- ~~**구동 모터 개수**~~ — 확인됨 2026-11-08: 뒷바퀴 양쪽에 1개씩, 2개 (`M1` 플러그 안에서 병렬). 설명서의 "390 ×1"이 틀림
- **MOSFET** — 몸체 각인도 `IRFZ44N` (2026-11-08 확인). 설계는 `IRLZ44N`(3.3 V 로직 레벨) → **다시 사야 함**
- ~~**LiDAR** 모델~~ — 확인됨 2026-11-08: RPLIDAR **A2**(DFR0445) 1대 (주문 기록의 수량 3은 팀 3개 몫)
- **메인 컴퓨터** — ThinkPad 또는 Jetson AGX Orin, 미정. 노트북이면 깊이 235 mm 를 넘으면 마스트 기둥과 간섭, Orin 이면 전원을 따로 설계 (`hardware/chassis/README.md` §5)
- **킹핀 간격 · 타이로드 위치**(앞차축 앞/뒤) — 시뮬레이터의 링크 계산(반애커먼 여부)이 이 값에 달림
- `M1` · `M2M3` 플러그 사진, 기어박스 nose 지름 · 길이, 다른 쪽 허브 · 돌기 수 — [체크리스트](hardware/chassis/checklist.pdf)
- 정지 상태 좌우 끝 조향각(앞바퀴 각각), 우측 회전 지름 재측정
- 회로 탭의 핀 2 · 3 · 15 · 21 은 upstream 신호 보드 그림 기준, `제안` · `구상` 핀(22, 23, 16 · 17)은 원설계에 없는 값 — IMU 는 upstream 이 노트북 직결로 설계

---

## 7. 공유 시 주의

- 이 저장소는 **비공개(private)로** 유지한다 — 제품 사진 · 설명서는 제조사 저작물이다.
- `*Responses*.csv`(강의 설문: 다른 학생 이름 · 학번)는 `.gitignore` 로 제외돼 있다. 커밋하지 않는다.
- `resources/mrider/` 는 jrkwon/mrider 의 `main` 을 따라가는 서브모듈이다.
  최신으로 받기: `git submodule update --remote resources/mrider` 후 커밋.
- `resources/mrider-labs-*` 는 git 이력 없이 들어 있다. 원래 이력은 작성자 컴퓨터의
  `MRider-Real-nested-git-backup/` 에 보관돼 있다.
