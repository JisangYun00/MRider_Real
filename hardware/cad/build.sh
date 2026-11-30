#!/usr/bin/env bash
# 출력용 STL 만들기 — upstream scad(resources/mrider/cad)는 고치지 않고, 우리 값은 -D 로만 넘긴다.
#   hardware/cad/build.sh                       시험 링 여러 개 + 자석 링 + 킹핀 캡(시험용 여러 개) + 우리 설계 3개
#   RING_DELTA=-1.2 HEAD_AF=13.0 hardware/cad/build.sh
#                                               맞은 시험 링 · 맞은 캡 값을 본품(encoder_ring · steering_cap)에 반영
#
# 우리 프린터 (11/16 출력물 실측): 구멍이 설계보다 작게 나온다 — 캡 육각 13.6 → 약 13.3. 링 구멍은 캘리퍼 값이
# 63.0–63.8로 흔들려 숫자 대신 끼워 보고 판단했다: 시험 링 0 을 한쪽으로 밀 때 반대쪽 틈 1.5 mm 이하 → 그대로 OK.
# 킹핀 볼트 머리는 다시 재니 12.9–13.0 (처음 13.3 은 잘못 잰 값) → 캡은 HEAD_AF 13.0–13.1 로 다시 뽑는다.
# 크기를 조금씩 다르게 뽑아 맞는 것을 고른다:
#   encoder_gauge_<d>.stl   설계 구멍 = 64.02 + d (출력은 약 1 mm 작게). 손으로 끝까지 들어가고 살짝만 덜그럭이는 것.
#   steering_cap_af<a>.stl  볼트 머리를 a 로 보고 만든 캡 (소켓 = a + 0.3, 출력은 약 0.3 작게). 손으로 끼워지고 안 흔들리는 것.
# 고른 d 를 RING_DELTA, a 를 HEAD_AF 로 주고 다시 돌린 뒤 encoder_ring.stl · steering_cap.stl 을 뽑는다.
# 자석 링 구멍은 HUB_D 를 옮겨서 바꾼다 — BORE_CLEAR 를 줄이면 scad 의 assert(BORE_CLEAR > HUB_TOL) 가 막는다.
#
# 재료: PETG, 0.2 mm 레이어, 외벽 4, 채움 40 %, 서포트 없음. 링은 눕혀서(축이 수직), 캡은 자석 면이 바닥.
set -euo pipefail
cd "$(dirname "$0")"
CAD=../../resources/mrider/cad
OUT=stl
mkdir -p "$OUT"
command -v openscad > /dev/null || { echo "openscad 가 없다: sudo apt install openscad" >&2; exit 1; }

GAUGES=${GAUGES:-"0"}                 # 정해짐: 시험 링 0 이 맞음 (11/16)
CAP_TRY=${CAP_TRY:-"13.0"}            # 11/27: 13.1 이 출력해 보니 살짝 큼 → 13.0 시험 중. 맞으면 HEAD_AF 를 13.0 으로
RING_DELTA=${RING_DELTA:-0}
HEAD_AF=${HEAD_AF:-13.1}              # 볼트 머리 12.9–13.0 + 프린터가 구멍을 약 0.3 작게 뽑는 것을 맞춘 값
HUB_D=$(awk "BEGIN { print 62.82 + $RING_DELTA }")   # scad 기본 HUB_D 62.82 + 시험 링 결과
SLOT_W=${SLOT_W:-5.4}                 # open-top magnet slot width (encoder_ring_slot.scad); coupon tries ±0.2
MAG_CLEAR=${MAG_CLEAR:-0.1}           # 자석 구멍 = 5.0 + 이 값. scad 기본 -0.1(Ø4.9)은 우리 프린터에서 자석이 안 들어감 (11/27) → Ø5.1

rm -f "$OUT"/encoder_gauge_*.stl "$OUT"/steering_cap_af*.stl
for d in $GAUGES; do
    openscad -q -o "$OUT/encoder_gauge_${d}.stl" -D 'PART="gauge"' -D "GAUGE_DELTA=$d" "$CAD/drive_encoder_carrier.scad"
done
for a in $CAP_TRY; do
    openscad -q -o "$OUT/steering_cap_af${a}.stl" -D "HEAD_AF=$a" "$CAD/steering_magnet_cap.scad"
done
openscad -q -o "$OUT/encoder_ring.stl" -D 'PART="ring"' -D "HUB_D=$HUB_D" -D "MAG_CLEAR=$MAG_CLEAR" "$CAD/drive_encoder_carrier.scad"
openscad -q -o "$OUT/steering_cap.stl" -D "HEAD_AF=$HEAD_AF" "$CAD/steering_magnet_cap.scad"
# our own designs, next to this script
for p in hall_bracket lidar_cap camera_mount; do
    openscad -q -o "$OUT/$p.stl" "$p.scad"
done
# magnet ring with open-top slots, cut from the encoder_ring.stl just built (magnets would not enter the
# bridged Ø5.1 pockets, 11/29). Coupon first: 3 slot widths, then set SLOT_W to the one that fits.
openscad -q -o "$OUT/encoder_ring_slot_coupon.stl" -D 'PART="coupon"' -D "SLOT_W=$SLOT_W" encoder_ring_slot.scad
openscad -q -o "$OUT/encoder_ring_slot.stl" -D "SLOT_W=$SLOT_W" encoder_ring_slot.scad

ls -l "$OUT"
echo "본품: 자석 링 HUB_D = $HUB_D (RING_DELTA = $RING_DELTA) · 자석 구멍 Ø$(awk "BEGIN { print 5.0 + $MAG_CLEAR }") · 킹핀 캡 HEAD_AF = $HEAD_AF"
