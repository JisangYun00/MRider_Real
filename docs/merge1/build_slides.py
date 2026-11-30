# Chassis & Measurement slides (윤지상) for the team's mid-term deck.
#   python build_slides.py <deck.pptx> <out.pptx>
# <deck.pptx> = the team deck "중간 발표자료 (한슬라).pptx": the Chassis slides replace its placeholder slide
# ("…채워주십쇼"), the 3D-print problem goes onto "잘 안되고 있는것", and two Chassis rows go into the
# "각 Track에서 받아야 할 것" table. Any other deck on the lab template (references/Template.pptx) gets the
# Chassis slides appended instead. Always build from the original deck — a second pass would add them twice.
# Style follows the teammates' slides: "<Track> 진행상황 (n/N)" titles, (Done)/(Doing) tags, body bullets,
# the template's own caption bar. Needs python-pptx (+ Pillow).
# Figures: figs/*.png from render_all.sh. Numbers: vehicle1.yaml (upstream badde75), hardware/cad/build.sh,
# hardware/cad/hall_bracket.scad, docs/1115_Jisang_Progress.md, the web twin's stats (src/tools/sim_web).
import copy
import os
import sys

from pptx import Presentation  # pyright: ignore[reportMissingImports]
from pptx.dml.color import RGBColor  # pyright: ignore[reportMissingImports]
from pptx.enum.dml import MSO_THEME_COLOR  # pyright: ignore[reportMissingImports]
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE  # pyright: ignore[reportMissingImports]
from pptx.enum.text import MSO_ANCHOR  # pyright: ignore[reportMissingImports]
from pptx.oxml.ns import qn  # pyright: ignore[reportMissingImports]
from pptx.util import Cm, Pt  # pyright: ignore[reportMissingImports]

HERE = os.path.dirname(os.path.abspath(__file__))
FIG = os.path.join(HERE, 'figs')
X0, W0 = 1.98, 29.93                                       # template content box, cm
TABLE_STYLE = '{0E3FDE45-AF77-4B5C-9715-49D594BDF05E}'   # the template's own example table style
# Theme colours, as the teammates use them: (Done) accent3 green, (Doing) accent1 blue; red = a limit.
TAG = {'done': MSO_THEME_COLOR.ACCENT_3, 'doing': MSO_THEME_COLOR.ACCENT_1, 'red': MSO_THEME_COLOR.ACCENT_6}
# Part colour = function group, used in the renders (render_all.sh) and the legend; captions stay template navy.
GROUP = [('구동축 encoder', RGBColor(0xFF, 0xB2, 0x01)), ('조향 각도 센서', RGBColor(0x00, 0x51, 0x95)),
         ('센서 마운트', RGBColor(0x76, 0x76, 0x76))]


def runs(par, spec, size=None):
    """spec: a str, or a list of str / (str, style). style: 'b' (bold) or a TAG key (theme colour)."""
    for item in [spec] if isinstance(spec, str) else spec:
        text, style = (item, None) if isinstance(item, str) else item
        r = par.add_run()
        r.text = text
        if size:
            r.font.size = Pt(size)
        if style == 'b':
            r.font.bold = True
        elif style:
            r.font.color.theme_color = TAG[style]


def body(slide, items, box=None):
    """items: [(level, spec)] into the layout's body placeholder (its ■ ▶ ● bullets and sizes)."""
    ph = next(p for p in slide.placeholders if p.placeholder_format.idx == 1)
    if box:
        ph.left, ph.top, ph.width, ph.height = (Cm(v) for v in box)
    tf = ph.text_frame
    for i, (lvl, spec) in enumerate(items):
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        par.level = lvl
        runs(par, spec)


def caption(slide, ref, text, x, y, w):
    """The template's caption bar, cloned from the deck so fill, effect and font match exactly."""
    el = copy.deepcopy(ref)
    slide.shapes._spTree.append(el)
    sp = slide.shapes[-1]
    sp.left, sp.top, sp.width = Cm(x), Cm(y), Cm(w)
    par = sp.text_frame.paragraphs[0]
    for r in par.runs[1:]:
        r._r.getparent().remove(r._r)
    par.runs[0].text = text


def legend(slide, x, y):
    """One colour square per function group — the parts' render colours."""
    for k, (name, rgb) in enumerate(GROUP):
        sq = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Cm(x), Cm(y + k * 0.8), Cm(0.5), Cm(0.5))
        sq.fill.solid()
        sq.fill.fore_color.rgb = rgb
        sq.line.fill.background()
        sq.shadow.inherit = False
        tb = slide.shapes.add_textbox(Cm(x + 0.7), Cm(y - 0.12 + k * 0.8), Cm(5.5), Cm(0.7))
        tb.text_frame.margin_left = tb.text_frame.margin_top = 0
        runs(tb.text_frame.paragraphs[0], name, size=12)


def picture(slide, name, x, y, w, h):
    """Fit figs/<name> inside the box, centred, aspect kept."""
    from PIL import Image  # pyright: ignore[reportMissingImports]
    path = os.path.join(FIG, name)
    iw, ih = Image.open(path).size
    k = min(w / iw, h / ih)
    slide.shapes.add_picture(path, Cm(x + (w - iw * k) / 2), Cm(y + (h - ih * k) / 2), Cm(iw * k), Cm(ih * k))


def table(slide, rows, widths, x, y, size=14, row_h=0.9):
    """rows[0] = header. A cell is a spec (see runs), or a list of specs for several lines."""
    shape = slide.shapes.add_table(len(rows), len(widths), Cm(x), Cm(y), Cm(sum(widths)), Cm(row_h * len(rows)))
    tbl = shape.table
    tbl._tbl.tblPr.find(qn('a:tableStyleId')).text = TABLE_STYLE
    for j, w in enumerate(widths):
        tbl.columns[j].width = Cm(w)
    for i, row in enumerate(rows):
        tbl.rows[i].height = Cm(row_h)
        for j, spec in enumerate(row):
            cell = tbl.cell(i, j)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.margin_top = cell.margin_bottom = Cm(0.08)
            tf = cell.text_frame
            tf.word_wrap = True
            lines = spec if isinstance(spec, list) and spec and isinstance(spec[0], list) else [spec]
            for k, line in enumerate(lines):
                par = tf.paragraphs[0] if k == 0 else tf.add_paragraph()
                runs(par, [(line, 'b')] if i == 0 and isinstance(line, str) else line, size=size)


def add_rows(tbl, rows):
    """Append rows to an existing table, each cloned from its last row so the formatting carries over."""
    for texts in rows:
        tr = copy.deepcopy(tbl._tbl.tr_lst[-1])
        tbl._tbl.append(tr)
        for tc, text in zip(tr.tc_lst, texts, strict=True):
            ps = tc.txBody.findall(qn('a:p'))
            for p in ps[1:]:
                tc.txBody.remove(p)
            rs = ps[0].findall(qn('a:r'))
            for r in rs[1:]:
                ps[0].remove(r)
            rs[0].find(qn('a:t')).text = text


def chassis_slides(prs, ref_cap):
    """Add the Chassis section at the end of prs; return the new slides in order."""
    layout = next(lay for lay in prs.slide_layouts if lay.name == '1_Body slide - middle size')
    out = []

    def slide(title):
        s = prs.slides.add_slide(layout)
        s.shapes.title.text = title
        out.append(s)
        return s

    n = 6
    s = slide('Chassis & Measurement 요구사항')
    body(s, [
        (0, [('(Done)', 'done'), ' 측정값 vehicle1.yaml 기록']),
        (1, 'Wheelbase · track width · wheel radius, 값마다 측정 방법과 신뢰도'),
        (0, [('(Done)', 'done'), ' 조향 모터']),
        (1, '순정 RS-380 기어모터 재사용 → 추가 장착 불필요'),
        (0, [('(Doing)', 'doing'), ' 조향 각도 센서 · 구동축 encoder 장착']),
        (1, '3D 프린트 부품 재출력 중'),
        (0, [('(Doing)', 'doing'), ' 센서 마운트 · 장비판 장착']),
        (1, '카메라 · LiDAR 위치를 차체 앞쪽 판으로 변경'),
        (0, [('(Doing)', 'doing'), ' 전복 여유 확인']),
        (1, '시뮬레이션 예측 완료, 장비를 실은 상태로 실측 예정'),
    ])

    s = slide(f'Chassis & Measurement 진행상황 (1/{n})')
    body(s, [(0, 'vehicle1.yaml 측정값 (11/23 커밋)'), (1, 'Simulation · Software가 사용')], box=(X0, 2.38, W0, 2.4))
    table(s, [
        ['항목', '측정값', 'upstream 추정', '측정 방법', '신뢰도'],
        ['Wheelbase', [('0.533 m', 'b')], '0.63 m', '앞뒤 차축 중심 사이, 줄자', [['높음 (±3 mm)'], ['측면 사진 축척과 0.2 % 일치']]],
        ['Track width', [('0.435 m', 'b')], '0.46 m', '앞바퀴 중심 사이, 줄자', [['중간 (±5 mm)'], ['바퀴 폭 65 mm라 중심 잡기 어려움']]],
        ['Wheel radius', [('0.101 m', 'b')], '0.09 m', [['바닥에서 뒷차축 중심 높이'], ['장비를 실어도 같은 값']],
         [['높음 (±2 mm)'], ['둘레로 구한 값과 1.7 mm 차이']]],
        ['최소 회전반경', [('2.10 m', 'b')], [('1.6 m', 'red')], [['최대 조향으로 원 주행'], ['지름 ÷ 2, 큰 쪽(좌회전)']],
         [['중간'], ['좌회전 2회 측정 차이 0.21 m']]],
    ], [4.4, 3.2, 4.4, 7.8, 10.13], X0, 5.0, size=16, row_h=2.0)

    s = slide(f'Chassis & Measurement 진행상황 (2/{n})')
    body(s, [(0, '3D 프린트 부품 7개: 원설계 2개 + 새 설계 5개'), (1, 'PETG, 레이어 0.2 mm, 외벽 4, 채움 40 %')],
         box=(X0, 2.38, W0, 2.4))
    parts = [('encoder_ring_iso.png', '자석 링 (원설계)'), ('hall_bracket_iso.png', '홀센서 링'),
             ('steering_cap_af13.0_iso.png', '킹핀 캡 (원설계)'), ('holder1_iso.png', '홀더 1 – 기둥'),
             ('holder2_iso.png', '홀더 2 – 센서 받침'), ('cam-lidar-mount_iso.png', '센서 판'), ('lidar_cap_iso.png', 'LiDAR 판')]
    cw, gap = 7.0, 0.643                                       # 4 columns across the content box
    for i, (f, cap) in enumerate(parts):
        x, y = X0 + (i % 4) * (cw + gap), 4.8 + (i // 4) * 6.4
        picture(s, f, x + 0.4, y, cw - 0.8, 4.9)
        caption(s, ref_cap, cap, x, y + 5.05, cw)
    legend(s, X0 + 3 * (cw + gap) + 0.8, 4.8 + 6.4 + 1.6)       # the 8th cell

    s = slide(f'Chassis & Measurement 진행상황 (3/{n})')
    picture(s, 'encoder_ring_iso.png', X0 + 0.5, 2.8, 10.0, 5.6)
    caption(s, ref_cap, '자석 링 (Ø78.02, 자석 18개)', X0, 8.6, 11.0)
    picture(s, 'hall_bracket_iso.png', X0 + 0.5, 9.6, 10.0, 5.6)
    caption(s, ref_cap, '홀센서 링 (노즈 Ø75에 끼움)', X0, 15.4, 11.0)
    body(s, [
        (0, '구동축 encoder: 속도 · 주행 거리 측정'),
        (1, '자석 링 (원설계): 구동 허브 Ø62.63 mm에 끼움'),
        (1, '홀센서 링 (새 설계): 돌지 않는 기어박스 노즈에 끼움'),
        (2, '홀센서 2개, 6.80 mm 간격'),
        (2, '1회전 36 카운트 (17.9 mm), 방향 구분'),
        (2, '끼우는 순서: 홀센서 링 → 자석 링 → 바퀴'),
        (0, [('노즈가 2.8 mm로 짧음', 'red'), ' → 고정 보강 중']),
    ], box=(14.0, 2.38, 17.9, 15.0))

    s = slide(f'Chassis & Measurement 진행상황 (4/{n})')
    for i, (f, cap) in enumerate([('steering_cap_af13.0_low.png', '킹핀 캡 (아래에서 본 육각 소켓)'),
                                  ('holder1_iso.png', '홀더 1 – 차체 고정'), ('holder2_iso.png', '홀더 2 – 센서 받침')]):
        x = X0 + i * 10.265
        picture(s, f, x + 1.0, 2.6, 7.4, 4.6)
        caption(s, ref_cap, cap, x, 7.4, 9.4)
    body(s, [
        (0, '조향 각도 센서: Merge 1 조향 시연(오차 1° 이하)에 필요'),
        (1, '킹핀 캡 (원설계): 킹핀 볼트 머리에 씌움 → 자석이 바퀴와 같이 회전'),
        (1, 'AS5600: 캡 위에서 자석 방향을 읽어 실제 조향각 측정'),
        (1, '홀더 1 + 2: 높이와 좌우를 조절해 센서를 자석 중심에 맞춤'),
        (0, '조향 모터: 순정 RS-380 기어모터 재사용'),
    ], box=(X0, 8.6, W0, 8.8))

    s = slide(f'Chassis & Measurement 진행상황 (5/{n})')
    picture(s, 'cam-lidar-mount_iso.png', X0, 2.9, 12.5, 6.4)
    caption(s, ref_cap, '센서 판 (120 × 80 mm)', X0, 9.5, 12.5)
    picture(s, 'lidar_cap_iso.png', X0 + 2.5, 10.6, 7.5, 5.2)
    caption(s, ref_cap, 'LiDAR 판', X0, 16.0, 12.5)
    body(s, [
        (0, '카메라 · LiDAR 위치 변경'),
        (1, '마스트 위 → 차체 앞쪽 판 하나'),
        (0, '센서 판: 맨 앞에 카메라'),
        (1, '그 뒤 기둥 위에 LiDAR (카메라보다 높게)'),
        (0, 'LiDAR 판: 기둥에 끼움'),
        (1, 'RPLIDAR A2를 M3 볼트 4개로 고정'),
        (0, '장비판: 배터리 베이 뚜껑 겸용'),
        (1, '12 mm 합판, 320 × 215 mm'),
        (0, '장착 후 LiDAR 시야와 카메라 화각 확인'),
    ], box=(15.6, 2.38, 16.3, 15.0))

    s = slide(f'Chassis & Measurement 진행상황 (6/{n})')
    body(s, [(0, '전복 여유: 시뮬레이션 예측 (실측 전)'), (1, '최고 속도 1.4 m/s의 약 3배에서 전복')], box=(X0, 2.38, W0, 2.4))
    table(s, [
        ['항목', '값', '비고'],
        ['총 질량', '15.7 kg', '차체 11 kg + 장비 (노트북 2 kg 포함)'],
        ['무게중심 높이', '232 mm', [('추정', 'red'), ': 차체 무게중심 높이를 가정']],
        ['정적 전복각', [('43°', 'b')], '차를 옆으로 기울여 넘어가는 각도'],
        ['전복 속도', [('4.2 m/s', 'b')], '최소 회전반경으로 돌 때'],
    ], [8.0, 4.5, 17.43], X0, 5.0, size=18, row_h=1.5)
    body_tb = s.shapes.add_textbox(Cm(X0), Cm(13.2), Cm(W0), Cm(2.0))
    tf = body_tb.text_frame
    tf.margin_left = 0
    for k, line in enumerate(['■ 변경 전 배치(마스트 위 센서) 기준 → 앞쪽 배치는 무게중심이 낮아 여유가 더 클 것으로 예상',
                              '■ 실측 예정: 장비를 다 실은 차의 한쪽을 들어 넘어가기 직전 각도를 재고 43°와 비교']):
        runs(tf.paragraphs[0] if k == 0 else tf.add_paragraph(), line, size=16)
    return out


def find(prs, pred):
    return next((i for i, s in enumerate(prs.slides) if pred(s)), None)


def title_of(s):
    return s.shapes.title.text if s.shapes.title is not None else ''


def build(src, out):
    prs = Presentation(src)
    sld = prs.slides._sldIdLst
    ref_cap = next((sh._element for s in prs.slides for sh in s.shapes if sh.shape_type == MSO_SHAPE_TYPE.AUTO_SHAPE
                    and sh.has_text_frame and sh.text_frame.text.strip()
                    and sh._element.find('.//' + qn('a:fillRef')) is not None and sh.height < Cm(0.8)), None)
    if ref_cap is None:
        sys.exit('no template caption bar found in the deck to copy')
    ref_cap = copy.deepcopy(ref_cap)

    hole = find(prs, lambda s: 'Measur' in title_of(s) and any(sh.has_text_frame and '채워' in sh.text_frame.text for sh in s.shapes))
    new = chassis_slides(prs, ref_cap)
    if hole is None:                                          # plain template: keep only the new slides
        for el in list(sld)[:len(sld) - len(new)]:
            prs.part.drop_rel(el.get(qn('r:id')))
            sld.remove(el)
        prs.save(out)
        return

    ids = list(sld)
    moved = ids[-len(new):]
    for el in moved:
        sld.remove(el)
    for k, el in enumerate(moved):
        sld.insert(hole + 1 + k, el)
    old = list(sld)[hole]                                     # the "지상님 채워주십쇼" placeholder
    prs.part.drop_rel(old.get(qn('r:id')))
    sld.remove(old)

    i = find(prs, lambda s: '잘 안' in title_of(s))
    if i is not None:
        tf = next(p for p in prs.slides[i].placeholders if p.placeholder_format.idx == 1).text_frame
        for lvl, spec in [(0, '3D 프린트: 설계보다 작게 출력 · 필라멘트 꼬임'),
                          (1, '구멍이 약 0.3 mm 작게 출력: 킹핀 캡 소켓 13.6 → 13.3 mm, Ø4.9 구멍에 자석이 안 들어감'),
                          (1, '대응: 마진 추가(자석 구멍 Ø5.1), 크기별 시험 출력 후 맞는 값으로 재출력'),
                          (1, '영향: 조향 각도 센서 · encoder 장착 지연')]:
            par = tf.add_paragraph()
            par.level = lvl
            runs(par, spec)
        for sh in prs.slides[i].shapes:                       # move the "확인 부탁" sticky clear of the new lines
            if sh.has_text_frame and '확인 부탁' in sh.text_frame.text:
                sh.top = Cm(11.5)

    i = find(prs, lambda s: '받아야' in title_of(s))
    tbl = next((sh.table for sh in prs.slides[i].shapes if sh.has_table), None) if i is not None else None
    if tbl is not None:
        add_rows(tbl, [['Chassis → Sim · SW', 'vehicle1.yaml 측정값', '없음 (11/23 커밋)'],
                       ['Chassis → Electrical', 'AS5600 · encoder 장착 (조향 시연)', '3D 프린트 재출력']])
    prs.save(out)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: build_slides.py <deck.pptx> <out.pptx>')
    build(sys.argv[1], sys.argv[2])
    print('wrote', sys.argv[2])
