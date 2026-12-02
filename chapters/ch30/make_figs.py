"""30장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch30/make_figs.py -> chapters/ch30/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 30.1.4(30.1.5a의 유도 자기장 표시 포함), 30.2.1, 30.6.1(30.6.3a의 전류 곡선 모양 포함)을 본떠 새로 그렸다.
공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


def bx(cx, cy, k=5, c=BFLD):
    """종이 면으로 들어가는 자기장(×)."""
    return line(cx - k, cy - k, cx + k, cy + k, c, 1.5) + line(cx - k, cy + k, cx + k, cy - k, c, 1.5)


def path(d, c=INK, w=2, m=None, dash=None):
    mk = f' marker-end="url(#m-{m})"' if m else ''
    ds = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}"{ds}{mk}/>'


def resistor(x0, x1, y, amp=8, n=6):
    """가로 방향 저항(지그재그)."""
    pts = [(x0, y)] + [(x0 + (x1 - x0) * (k + 0.5) / n, y + (amp if k % 2 else -amp)) for k in range(n)] + [(x1, y)]
    return poly(pts, INK, 2)


def coil_v(x, y0, y1, n=5):
    """세로 방향 인덕터(오른쪽으로 불룩한 고리 n개)."""
    r = (y1 - y0) / (2 * n)
    return path(f'M{f1(x)},{f1(y0)} ' + ' '.join(f'a{f1(r)},{f1(r)} 0 0 1 0,{f1(2 * r)}' for _ in range(n)), INK, 2)


def battery_v(x, ytop, ybot, yc):
    """세로 도선 위 전지. 위쪽 긴 판이 +."""
    return [line(x, ytop, x, yc - 6), line(x - 18, yc - 6, x + 18, yc - 6, INK, 2),
            line(x - 9, yc + 6, x + 9, yc + 6, INK, 4), line(x, yc + 6, x, ybot)]


# 1. 렌츠 법칙: N극을 아래로 한 막대자석이 도체 고리로 다가올 때 아래로 늘어나는 선속, 고리의 유도 전류 i와 위를 향하는 유도 자기장 B_ind(교재 그림 30.1.4, 30.1.5a)
MX, MT, MB = 210, 28, 168
CY, RX, RY = 304, 132, 36
b = []
for k, o0 in enumerate((-24, -12, 0, 12, 24)):
    o1 = o0 * 5.2
    q0, q1, q2 = (MX + o0, MB), (MX + o0 * 1.6, (MB + 400) / 2 - 20), (MX + o1, 400)
    bz = lambda t: tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * e for a, c, e in zip(q0, q1, q2))
    b += [path(f'M{q0[0]},{q0[1]} Q{q1[0]},{q1[1]} {q2[0]},{q2[1]}', BFLD, 1.6), line(*bz(0.22), *bz(0.26), BFLD, 1.6, 'b')]
b += [box(MX - 30, MT, 60, MB - MT, LIGHT), line(MX - 30, (MT + MB) / 2, MX + 30, (MT + MB) / 2, INK, 1.5),
      text(MX, MT + 44, 'S', size=20, weight=700), text(MX, MB - 26, 'N', size=20, weight=700),
      line(MX + 58, 54, MX + 58, 120, VEL, 3, 'v'), text(MX + 68, 98, V('v'), 'start', size=19),
      text(MX - 112, 382, V('B'), 'end', size=19)]
b += [f'<ellipse cx="{MX}" cy="{CY}" rx="{RX}" ry="{RY}" fill="none" stroke="{INK}" stroke-width="3.5"/>',
      line(MX - 10, CY + RY, MX + 14, CY + RY, INK, 3.5, 'ink'), line(MX + 10, CY - RY, MX - 14, CY - RY, INK, 3.5, 'ink'),
      text(MX + 30, CY + RY + 26, it('i'), size=19),
      line(MX + 92, CY + 20, MX + 92, CY - 62, BFLD, 4, 'b'), text(MX + 102, CY - 44, V('B', 'ind'), 'start', size=19)]
svg(OUT, 'f1_lenz', 420, 410, b)

# 2. 유도와 에너지 전달: 종이 면으로 들어가는 균일한 자기장 밖으로 고리를 속도 v로 끌어낼 때 시계 방향 유도 전류 i, 자기장 안 세 변이 받는 힘 F1, F2, F3, 끄는 힘 F(교재 그림 30.2.1)
FX0, FX1, FY0, FY1 = 24, 236, 40, 300
LX0, LX1, LY0, LY1 = 136, 420, 86, 254
b = [f'<rect x="{FX0}" y="{FY0}" width="{FX1 - FX0}" height="{FY1 - FY0}" fill="none" stroke="{GRAY}" stroke-width="1.2" stroke-dasharray="5 4"/>']
for gx in range(FX0 + 18, FX1, 26):
    for gy in range(FY0 + 18, FY1, 26):
        near = [(LX0 - 92, 100, LX0, 146), (176, LY0 - 52, 232, LY0), (176, LY1, 232, LY1 + 52)]
        if any(x0 - 8 <= gx <= x1 + 8 and y0 - 8 <= gy <= y1 + 8 for x0, y0, x1, y1 in near):
            continue
        if abs(gy - LY0) > 9 and abs(gy - LY1) > 9 and abs(gx - LX0) > 9:
            b += [bx(gx, gy)]
b += [box(LX0, LY0, LX1 - LX0, LY1 - LY0, 'none').replace('stroke-width="1.5"', 'stroke-width="3.5"'),
      line(300, LY0, 330, LY0, INK, 3.5, 'ink'), line(LX1, 160, LX1, 186, INK, 3.5, 'ink'),
      line(330, LY1, 300, LY1, INK, 3.5, 'ink'), line(LX0, 186, LX0, 160, INK, 3.5, 'ink'),
      text(316, LY0 - 12, it('i'), size=19),
      line(LX0, 132, LX0 - 54, 132, FORCE, 3.5, 'f'), text(LX0 - 58, 124, V('F', '1'), 'end', size=19),
      line(190, LY0, 190, LY0 - 46, FORCE, 3.5, 'f'), text(198, LY0 - 32, V('F', '2'), 'start', size=19),
      line(190, LY1, 190, LY1 + 46, FORCE, 3.5, 'f'), text(198, LY1 + 40, V('F', '3'), 'start', size=19),
      line(LX1, 220, LX1 + 62, 220, FORCE, 3.5, 'f'), text(LX1 + 66, 226, V('F'), 'start', size=19),
      line(LX1 - 70, LY1 + 32, LX1 - 10, LY1 + 32, VEL, 3, 'v'), text(LX1 - 40, LY1 + 56, V('v'), size=19),
      *dim(LX1 - 26, LY0 + 4, LX1 - 26, LY1 - 4), text(LX1 - 34, (LY0 + LY1) / 2 + 6, it('L'), 'end', size=19),
      *dim(LX0, 20, FX1, 20), text((LX0 + FX1) / 2, 14, it('x'), size=19),
      line(LX0, 24, LX0, LY0 - 4, GRAY, 1, dash='3 3'), line(FX1, 24, FX1, FY0, GRAY, 1, dash='3 3'),
      text(FX0 + 6, FY1 + 24, V('B'), 'start', size=19)]
svg(OUT, 'f2_pull', 520, 340, b)

# 3. RL 회로: 기전력, 스위치 S의 접점 a와 b, 저항 R, 인덕터 L(교재 그림 30.6.1)과 스위치를 a에 닫은 뒤의 전류 i(t)(교재 그림 30.6.3a의 모양)
YT, YB, XB, XS, XL = 64, 244, 40, 112, 290
b = [*battery_v(XB, YT, YB, 156), text(XB - 24, 150, '+', 'end', size=18), text(XB + 22, 168, it('ℰ'), 'start', size=23),
     line(XB, YT, XS, YT), dot(XS, YT, 4.5), text(XS - 4, YT - 12, it('a'), size=20),
     dot(XS, YT + 40, 4.5), text(XS - 12, YT + 46, it('b'), 'end', size=20), line(XS, YT + 40, XS, YB),
     line(XS, YT, 152, YT - 2, INK, 2.5), dot(152, YT, 4.5), text(136, YT - 16, 'S', size=19),
     line(152, YT, 180, YT), resistor(180, 236, YT), text(208, YT - 18, it('R'), size=21), line(236, YT, XL, YT),
     line(XL, YT, XL, 108), coil_v(XL, 108, 200, 5), text(XL + 28, 160, it('L'), 'start', size=21), line(XL, 200, XL, YB),
     line(XB, YB, XL, YB),
     line(248, YT + 16, 276, YT + 16, INK, 2, 'ink'), text(262, YT + 38, it('i'), size=20)]
O = (378, 250)
TAU, W, H = 46, 210, 150
cur = [(O[0] + t, O[1] - H * (1 - math.exp(-t / TAU))) for t in range(0, W + 1, 3)]
b += [*axes(O[0], O[1], O[0] + W + 16, O[1] - H - 40, it('t'), it('i'), 21),
      line(O[0], O[1] - H, O[0] + W, O[1] - H, GRAY, 1.2, dash='5 4'), text(O[0] - 8, O[1] - H + 6, it('ℰ') + '/' + it('R'), 'end', size=19),
      poly(cur, INK, 2.8),
      line(O[0] + TAU, O[1], O[0] + TAU, O[1] - H * (1 - math.exp(-1)), GRAY, 1.2, dash='3 3'),
      line(O[0], O[1] - H * (1 - math.exp(-1)), O[0] + TAU, O[1] - H * (1 - math.exp(-1)), GRAY, 1.2, dash='3 3'),
      text(O[0] + TAU, O[1] + 24, it('τ', 'L'), size=20)]
svg(OUT, 'f3_rl', 620, 290, b)
