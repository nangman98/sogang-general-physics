"""27장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch27/make_figs.py -> chapters/ch27/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 27.1.4, 27.1.5, 27.2.2, 27.4.1, 27.4.2를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
EMF = it('ℰ')


def bat(x, y):
    """세로로 놓은 전지 기호. 위가 + 극(긴 선), 아래가 − 극(짧고 굵은 선). 도선은 (x, y-6), (x, y+6)에 잇는다."""
    return [line(x - 18, y - 6, x + 18, y - 6, INK, 2), line(x - 9, y + 6, x + 9, y + 6, INK, 5),
            text(x - 22, y - 10, '+', 'end', size=15)]


def cap(x, y, w=36):
    """세로 도선 위의 축전기 기호. 도선은 (x, y-6), (x, y+6)에 잇는다."""
    return [line(x - w / 2, y - 6, x + w / 2, y - 6, INK, 3), line(x - w / 2, y + 6, x + w / 2, y + 6, INK, 3)]


def res(x0, y0, x1, y1, n=6, amp=8):
    """(x0, y0)에서 (x1, y1)까지 가로나 세로로 놓은 저항 기호(지그재그)."""
    L = math.hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / L, (y1 - y0) / L
    pts = [(x0, y0)]
    for k in range(2 * n):
        s = (k + 0.5) / (2 * n) * L
        a = amp if k % 2 == 0 else -amp
        pts.append((x0 + ux * s - uy * a, y0 + uy * s + ux * a))
    return poly(pts + [(x1, y1)], INK, 1.8)


def wire(*pts):
    return poly(pts, INK, 1.8)


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


# 1. 단일 고리 회로: 내부 저항 r인 실제 전지와 저항 R의 회로, 점 a에서 시계 방향으로 돌며 만나는 전위(교재 그림 27.1.4)
b = [f'<rect x="28" y="72" width="64" height="160" fill="none" stroke="{GRAY}" stroke-width="1.2" stroke-dasharray="5 4"/>',
     wire((60, 82), (60, 50), (280, 50), (280, 110)), res(60, 96, 60, 148), wire((60, 82), (60, 96)), wire((60, 148), (60, 174)),
     *bat(60, 180), wire((60, 186), (60, 250), (280, 250), (280, 190)), res(280, 110, 280, 190),
     dot(60, 82, 4), dot(60, 220, 4), text(48, 88, 'b', 'end', size=17), text(48, 226, 'a', 'end', size=17),
     text(76, 128, it('r'), 'start', size=18), text(76, 186, EMF, 'start', size=19), text(298, 156, it('R'), 'start', size=19),
     line(140, 34, 200, 34, INK, 2, 'ink'), text(170, 24, it('i'), size=18),
     line(200, 266, 140, 266, INK, 2, 'ink'), text(170, 290, it('i'), size=18)]
O, VA, VE, VB = (340, 250), 222, 80, 112
P = [(350, VA), (380, VA), (380, VE), (402, VE), (440, VB), (552, VB), (592, VA), (632, VA)]
b += [line(O[0], O[1], 645, O[1], INK, 1.5, 'ink'), line(O[0], O[1], O[0], 36, INK, 1.5, 'ink'), text(O[0] - 8, 44, it('V'), 'end', size=18),
      poly(P, CRIMSON, 2.5),
      line(372, VE, 372, VA, GRAY, 1.2, dash='3 3'), text(364, 158, EMF, 'end', size=19),
      line(402, VE, 466, VE, GRAY, 1.2, dash='3 3'), *dim(458, VE, 458, VB), text(466, 102, it('ir'), 'start', size=17),
      line(552, VB, 618, VB, GRAY, 1.2, dash='3 3'), line(592, VA, 618, VA, GRAY, 1.2, dash='3 3'),
      *dim(612, VB, 612, VA), text(620, 172, it('iR'), 'start', size=17),
      text(352, VA - 10, it('V', 'a'), 'start', size=17), text(522, VB - 10, it('V', 'b'), size=17),
      text(350, O[1] + 22, 'a', size=17), text(440, O[1] + 22, 'b', size=17), text(632, O[1] + 22, 'a', size=17),
      text(170, 315, '(a)', size=16), text(495, 315, '(b)', size=16)]
svg(OUT, 'f1_single_loop', 670, 325, b)

# 2. 저항 연결: 기전력 ℰ인 전지에 병렬로 이은 저항 셋과 직렬로 이은 저항 셋(교재 그림 27.2.2a, 27.1.5a)
b = [*bat(45, 150), wire((45, 144), (45, 60), (285, 60)), wire((45, 156), (45, 240), (285, 240)),
     text(70, 156, EMF, 'start', size=19), line(66, 44, 104, 44, INK, 2, 'ink'), text(85, 34, it('i'), size=18)]
for j, x in enumerate((125, 205, 285), 1):
    b += [wire((x, 60), (x, 118)), res(x, 118, x, 182), wire((x, 182), (x, 240)),
          text(x + 16, 157, it('R', str(j)), 'start', size=18),
          line(x - 12, 70, x - 12, 104, INK, 1.5, 'ink'), text(x - 18, 96, it('i', str(j)), 'end', size=16)]
b += [dot(x, y, 3.5) for x in (125, 205) for y in (60, 240)]
XS = 545
b += [*bat(385, 150), wire((385, 144), (385, 40), (XS, 40), (XS, 63)), wire((385, 156), (385, 260), (XS, 260), (XS, 237)),
      text(410, 156, EMF, 'start', size=19), line(430, 26, 480, 26, INK, 2, 'ink'), text(455, 16, it('i'), size=18)]
for j, y in enumerate((85, 150, 215), 1):
    b += [res(XS, y - 22, XS, y + 22), text(XS + 16, y + 6, it('R', str(j)), 'start', size=18)]
b += [wire((XS, 107), (XS, 128)), wire((XS, 172), (XS, 193)),
      text(165, 290, '(a)', size=16), text(465, 290, '(b)', size=16)]
svg(OUT, 'f2_resistors', 620, 300, b)

# 3. RC 회로: 스위치 S를 a에 닫으면 충전되고 b에 닫으면 방전되는 회로(교재 그림 27.4.1)와 충전 중 전하 q(t)(교재 그림 27.4.2a)
b = [*bat(50, 160), wire((50, 154), (50, 58), (110, 58)), dot(110, 58, 4), dot(110, 92, 4), wire((110, 92), (110, 250)),
     dot(150, 75, 4), line(150, 75, 113, 60, INK, 2.2), text(104, 50, 'a', 'end', size=17), text(100, 98, 'b', 'end', size=17),
     text(148, 102, 'S', size=17), wire((150, 75), (195, 75)), res(195, 75, 265, 75), wire((265, 75), (320, 75), (320, 154)),
     *cap(320, 160), wire((320, 166), (320, 250), (50, 250), (50, 166)), dot(110, 250, 3.5),
     text(230, 56, it('R'), size=19), text(346, 166, it('C'), 'start', size=19), text(72, 166, EMF, 'start', size=19)]
O, TAU, QF = (410, 250), 45, 170
P = [(O[0] + t, O[1] - QF * (1 - math.exp(-t / TAU))) for t in range(0, 221, 4)]
b += [*axes(O[0], O[1], 650, 40, it('t'), it('q')), line(O[0], O[1] - QF, 640, O[1] - QF, GRAY, 1.2, dash='5 4'), poly(P, CRIMSON, 2.5),
      text(O[0] - 8, O[1] - QF + 6, it('C') + EMF, 'end', size=18),
      line(O[0] + TAU, O[1], O[0] + TAU, O[1] - QF * (1 - math.exp(-1)), GRAY, 1.2, dash='3 3'),
      line(O[0] + TAU, O[1], O[0] + TAU, O[1] + 6, INK, 1.5), text(O[0] + TAU, O[1] + 24, it('τ'), size=18),
      text(185, 290, '(a)', size=16), text(530, 290, '(b)', size=16)]
svg(OUT, 'f3_rc', 680, 300, b)
