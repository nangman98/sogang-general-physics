"""37장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch37/make_figs.py -> chapters/ch37/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 37.1.5, 37.2.2, 37.6.1을 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def halo(x, y, s, anchor='middle', c=INK, size=None):
    """흰 테두리를 두른 글자. 선 위에 얹어도 읽힌다."""
    return text(x, y, s, anchor, c, size).replace('<text ', '<text stroke="#ffffff" stroke-width="5" paint-order="stroke" ')


def dbl(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return line(mx, my, x1, y1, c, w, 'ink') + line(mx, my, x2, y2, c, w, 'ink')


def clock(cx, cy, r, ang):
    """눈금 없는 시계. ang는 바늘 각도(도, 12시에서 시계 방향)."""
    a = math.radians(ang)
    return circle(cx, cy, r, '#ffffff', INK, 1.4) + line(cx, cy, cx + 0.75 * r * math.sin(a), cy - 0.75 * r * math.cos(a), INK, 2) + dot(cx, cy, 2.5)


DT = 'Δ' + it('t')
DT0 = 'Δ' + it('t', '0')

# 1. 시간 팽창: 기차의 광원 B에서 위 거울로 쏜 빛이 돌아오는 경로. (a) 기차에서 본 수직 왕복, (b) 역에서 본 비스듬한 경로 L(교재 그림 37.1.5)
YM, YB = 58, 250
b = [box(70, YM - 8, 80, 8), box(96, YB, 28, 12, LIGHT),
     line(104, YB - 2, 104, YM + 3, CRIMSON, 2.5, 'c'), line(116, YM + 2, 116, YB - 3, CRIMSON, 2.5, 'c'),
     dbl(58, YM, 58, YB), halo(48, (YM + YB) / 2 + 6, it('D'), 'end', size=19),
     text(110, YB + 32, it('B'), size=17),
     clock(110, 344, 20, 120), text(140, 350, DT0, 'start', size=18),
     text(110, 400, '기차에서', size=15, c=NOTE)]
XL, XR, XM = 262, 538, 400
b += [line(XL - 30, YB + 12, XR + 30, YB + 12, GRAY, 1.2),
      box(XM - 40, YM - 8, 80, 8), box(XL - 14, YB, 28, 12, LIGHT), box(XR - 14, YB, 28, 12, LIGHT),
      line(XL + 4, YB - 2, XM - 2, YM + 3, CRIMSON, 2.5, 'c'), line(XM + 2, YM + 3, XR - 4, YB - 2, CRIMSON, 2.5, 'c'),
      line(XM, YM + 2, XM, YB, GRAY, 1.2, dash='5 4'), halo(XM + 10, (YM + YB) / 2 + 24, it('D'), 'start', size=19),
      halo((XL + XM) / 2 - 14, (YM + YB) / 2 - 6, it('L'), 'end', size=19),
      halo((XM + XR) / 2 + 14, (YM + YB) / 2 - 6, it('L'), 'start', size=19),
      dbl(XL, YB + 30, XR, YB + 30), text(XM, YB + 52, f'{it("v")}Δ{it("t")}', size=18),
      line(470, 96, 540, 96, VEL, 3, 'v'), text(505, 86, V('v'), c=VEL, size=19),
      clock(XL, 344, 20, 0), text(XL - 28, 350, it('C', '1'), 'end', size=17),
      clock(XR, 344, 20, 120), text(XR - 28, 350, it('C', '2'), 'end', size=17),
      text(XM, 350, DT, size=18),
      text(XM, 400, '역에서', size=15, c=NOTE)]
svg(OUT, 'f1_light_clock', 600, 414, b)


# 2. 길이 수축: 위는 Sally의 기준틀에서 속력 v로 지나가는 우주선(수축된 길이 L0/γ), 아래는 우주선의 기준틀(고유 길이 L0)에서 Sally가 반대로 움직인다(교재 그림 37.2.2 a, c)
def ship(x0, x1, y, h=28):
    """뒤 C가 x0, 앞 B가 x1인 우주선 옆모습."""
    nose = h * 0.9
    return (f'<path d="M{f1(x0)},{f1(y - h / 2)} L{f1(x1 - nose)},{f1(y - h / 2)} Q{f1(x1)},{f1(y - h / 2)} {f1(x1)},{f1(y)} '
            f'Q{f1(x1)},{f1(y + h / 2)} {f1(x1 - nose)},{f1(y + h / 2)} L{f1(x0)},{f1(y + h / 2)} Z" '
            f'fill="{LIGHT}" stroke="{INK}" stroke-width="1.5"/>')


Y1, Y2 = 118, 290
C1, B1 = 190, 370
C2, B2 = 120, 480
b = [line(30, Y1, 570, Y1, GRAY, 1, dash='5 4'), ship(C1, B1, Y1),
     dot(300, Y1 - 52, 5), text(300, Y1 - 64, it('A'), size=17),
     text(C1, Y1 + 36, it('C'), size=17), text(B1, Y1 + 36, it('B'), size=17),
     line(B1 + 8, Y1, B1 + 76, Y1, VEL, 3, 'v'), text(B1 + 44, Y1 - 12, V('v'), c=VEL, size=19),
     dbl(C1, Y1 + 50, B1, Y1 + 50), text((C1 + B1) / 2, Y1 + 42, it('L', '0') + '/' + it('γ'), size=18),
     text(B1 + 22, Y1 + 56, '수축된 길이', 'start', size=15, c=NOTE)]
b += [line(30, Y2, 570, Y2, GRAY, 1, dash='5 4'), ship(C2, B2, Y2),
      dot(300, Y2 - 52, 5), text(300, Y2 - 64, it('A'), size=17),
      line(292, Y2 - 52, 232, Y2 - 52, VEL, 3, 'v'), text(262, Y2 - 64, V('v'), c=VEL, size=19),
      text(C2, Y2 + 36, it('C'), size=17), text(B2, Y2 + 36, it('B'), size=17),
      dbl(C2, Y2 + 50, B2, Y2 + 50), text((C2 + B2) / 2, Y2 + 42, it('L', '0'), size=18),
      text(B2 + 22, Y2 + 56, '고유 길이', 'start', size=15, c=NOTE)]
svg(OUT, 'f2_length_contraction', 600, 370, b)

# 3. 운동 에너지: 상대론 식 K = mc²(γ − 1)과 고전 식 K = ½mv²를 v에 따라 그린 곡선, v = c에서 점근선(교재 그림 37.6.1)
X0, Y0, XC, S = 70, 330, 450, 100
pts_r, pts_c = [], []
for i in range(0, 1000):
    bt = i / 1000 * 0.966
    pts_r.append((X0 + (XC - X0) * bt, Y0 - S * (1 / math.sqrt(1 - bt * bt) - 1)))
for i in range(0, 101):
    bt = i / 100
    pts_c.append((X0 + (XC - X0) * bt, Y0 - S * 0.5 * bt * bt))
b = [*axes(X0, Y0, 530, 30, it('v'), it('K'), 19),
     line(XC, Y0, XC, 34, GRAY, 1.2, dash='5 4'), text(XC, Y0 + 24, it('c'), size=19),
     poly(pts_c, GRAY, 2.5, dash='7 5'), poly(pts_r, CRIMSON, 2.8),
     text(XC - 40, 118, f'{it("K")} = {it("mc")}²({it("γ")} − 1)', 'end', CRIMSON, 18),
     halo(XC + 8, Y0 - S * 0.5 - 18, f'{it("K")} = ½{it("mv")}²', 'start', size=18)]
svg(OUT, 'f3_kinetic_energy', 560, 360, b)
