"""34장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch34/make_figs.py -> chapters/ch34/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 34.2.5a, 34.4.3a를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def ray(p0, p1, c=INK, w=2, f=0.5):
    """광선. 시작점에서 f 비율 지점에 화살촉을 둔다."""
    pm = (p0[0] + f * (p1[0] - p0[0]), p0[1] + f * (p1[1] - p0[1]))
    return [line(*p0, *pm, c, w, 'ink'), line(*pm, *p1, c, w)]


def through(p, q, x):
    """p와 q를 지나는 직선 위에서 가로 좌표가 x인 점."""
    return (x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]))


def arrow_obj(x, y0, y1, c=CRIMSON):
    """물체·상 화살표(중심축 y0에서 y1까지)."""
    return line(x, y0, x, y1, c, 4.5, 'c')


# 1. 오목 거울의 상: 곡률 중심 C 밖의 물체 O, 빛살 1(축에 나란히 들어와 F를 지남)과 2(F를 지나 들어와 축에 나란히 나감),
#    C와 F 사이에 뒤집혀 맺힌 실상 I(교재 그림 34.2.5a)
AX, VX, R, H = 190, 520, 250, 62          # 중심축 높이, 거울 꼭짓점, 곡률 반지름, 물체 높이
CX, FX, OX = VX - R, VX - R / 2, 130
mx = lambda y: CX + math.sqrt(R * R - y * y)   # 높이 y(축에서 위로)의 거울 면
Ot = (OX, AX - H)
h1 = (mx(H), AX - H)                           # 빛살 1이 거울에 닿는 점
d = (FX - OX, H)                               # 빛살 2의 방향(물체 끝 -> F)
t = (CX - OX) / d[0]
for _ in range(40):                            # 빛살 2와 거울 면의 교점(뉴턴 반복 대신 고정점 반복)
    yy = -(H - d[1] * t)
    t = (mx(yy) - OX) / d[0]
h2 = (OX + d[0] * t, AX - H + d[1] * t)
Ix = h1[0] + (h2[1] - h1[1]) * (FX - h1[0]) / (AX - h1[1])
YM = 122
YB = AX + YM + 6                               # 그림 아래 끝
e1 = through(h1, (FX, AX), 46)                 # 반사된 빛살 1의 끝(아래 끝에서 자른다)
if e1[1] > YB:
    e1 = (h1[0] + (YB - h1[1]) * (FX - h1[0]) / (AX - h1[1]), YB)
arcp = [(mx(y), AX - y) for y in [YM - 2 * YM * i / 60 for i in range(61)]]
b = [line(40, AX, VX + 30, AX, GRAY, 1.2),
     poly(arcp, INK, 4)] + [line(mx(y), AX - y, mx(y) + 12, AX - y - 8, GRAY, 1.2) for y in range(-YM + 10, YM, 16)]
b += [*ray(Ot, h1, f=0.6), *ray(h1, e1, f=0.25),
      *ray(Ot, h2, f=0.35), *ray(h2, (46, h2[1]), f=0.3),
      arrow_obj(OX, AX, AX - H), arrow_obj(Ix, AX, h2[1]),
      dot(CX, AX, 4.5), dot(FX, AX, 4.5), dot(VX, AX, 3.5),
      text(OX - 12, AX - H / 2, it('O'), 'end', size=20), text(Ix + 8, h2[1] + 22, it('I'), 'start', size=20),
      text(CX, AX - 12, it('C'), size=20), text(FX + 4, AX - 12, it('F'), size=20), text(VX + 12, AX - 8, it('c'), 'start', size=18),
      text(e1[0] - 14, e1[1], '1', size=17, c=NOTE), text(30, h2[1] + 6, '2', size=17, c=NOTE)]
svg(OUT, 'f1_mirror', 580, YB + 14, b)

# 2. 얇은 렌즈의 상: 수렴 렌즈의 초점 F1 밖의 물체 O와 세 특별한 빛살, 렌즈 반대쪽에 뒤집혀 맺힌 실상 I(교재 그림 34.4.3a)
AX, LX, F, H, P = 168, 300, 112, 64, 236
I = 1 / (1 / F - 1 / P)
Hi = -H * I / P
OX, IX = LX - P, LX + I
Ot, It = (OX, AX - H), (IX, AX - Hi)
YL, TL = 118, 11                                # 렌즈 반높이, 반두께
lens = [(LX + TL * math.sqrt(1 - (y / YL) ** 2) * s, AX - y) for s, ys in ((1, range(-YL, YL + 1, 4)), (-1, range(YL, -YL - 1, -4))) for y in ys]
XR = IX + 46
b = [line(40, AX, XR + 10, AX, GRAY, 1.2),
     poly(lens + [lens[0]], INK, 1.5, fill=LIGHT, op=0.6),
     *ray(Ot, (LX, Ot[1]), f=0.55), *ray((LX, Ot[1]), through((LX, Ot[1]), It, XR), f=0.3),
     *ray(Ot, (LX, It[1]), f=0.35), *ray((LX, It[1]), (XR, It[1]), f=0.4),
     *ray(Ot, through(Ot, It, XR), f=0.22),
     arrow_obj(OX, AX, AX - H), arrow_obj(IX, AX, It[1]),
     dot(LX - F, AX, 4.5), dot(LX + F, AX, 4.5),
     text(OX - 12, AX - H / 2, it('O'), 'end', size=20), text(IX + 10, AX + Hi / 2 * -1 + 4, it('I'), 'start', size=20),
     text(LX - F, AX + 24, it('F', '1'), size=19), text(LX + F, AX - 12, it('F', '2'), size=19),
     text((OX + LX) / 2 + 6, Ot[1] - 8, '1', size=17, c=NOTE), text(OX + 50, AX - 16, '2', size=17, c=NOTE),
     text(LX - 50, AX - H / 2 - 2, '3', size=17, c=NOTE)]
svg(OUT, 'f2_thin_lens', round(XR + 30), AX + YL + 20, b)
