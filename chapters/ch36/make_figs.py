"""36장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch36/make_figs.py -> chapters/ch36/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 36.1.4, 36.3.2, 36.4.1, 36.5.1과 36.5.2a를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
pt = lambda c, r, a: (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))


def dbl(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살표 치수선."""
    return line(x1, y1, x2, y2, c, w, 'ink').replace('/>', ' marker-start="url(#m-ink)"/>')


def ray(p0, p1, c=INK, w=2, f=0.5):
    """광선. 시작점에서 f 비율 지점에 화살촉을 둔다."""
    pm = (p0[0] + f * (p1[0] - p0[0]), p0[1] + f * (p1[1] - p0[1]))
    return [line(*p0, *pm, c, w, 'ink'), line(*pm, *p1, c, w)]


def sinc2(a):
    return 1.0 if abs(a) < 1e-9 else (math.sin(a) / a) ** 2


def j1(x, n=200):
    """1차 베셀 함수 J1(x) = (1/pi) * int_0^pi cos(t - x sin t) dt (사다리꼴 적분)."""
    h = math.pi / n
    s = sum((0.5 if k in (0, n) else 1) * math.cos(k * h - x * math.sin(k * h)) for k in range(n + 1))
    return s * h / math.pi


def airy(x):
    return 1.0 if abs(x) < 1e-9 else (2 * j1(x) / x) ** 2


# 1. 단일 슬릿 회절: 폭 a인 슬릿을 두 구역(a/2)으로 나눠 각 구역 맨 위 점에서 P1로 가는 광선 r1, r2와 경로차(교재 그림 36.1.4)
BX, CX, YT, YC, YB = 130, 440, 100, 190, 280     # 슬릿 위 끝, 가운데, 아래 끝
P1 = (CX, 34)
top, mid = (BX, YT), (BX, YC)
th = math.degrees(math.atan2(YC - P1[1], CX - BX))
d1 = math.dist(top, P1)
u = ((P1[0] - mid[0]) / math.dist(mid, P1), (P1[1] - mid[1]) / math.dist(mid, P1))
bq = (P1[0] - d1 * u[0], P1[1] - d1 * u[1])     # r2 위에서 P1까지 남은 길이가 r1과 같은 점 b
b = [line(x, 70, x, 310, CRIMSON, 2) for x in (22, 38, 54)]
b += [line(14, YC, 90, YC, INK, 1.5, 'ink'),
      line(BX, 20, BX, YT, INK, 6), line(BX, YB, BX, 350, INK, 6),
      f'<rect x="{CX - 3}" y="20" width="6" height="330" fill="#ffffff" stroke="{INK}" stroke-width="1.2"/>',
      line(BX, YC, CX, YC, GRAY, 1.2, dash='5 4'),
      *ray(top, P1, f=0.55), *ray(mid, P1, f=0.55),
      line(*top, *bq, GRAY, 1.2, dash='3 3'), line(*mid, *bq, CRIMSON, 3.5),
      arc(*mid, 66, 0, th), text(*pt(mid, 80, th / 2 - 2), it('θ'), size=19),
      dot(*top, 4), dot(*mid, 4), dot(*bq, 3.5), dot(*P1, 4), dot(CX, YC, 4),
      text(bq[0] + 2, bq[1] + 20, it('b'), size=18),
      text(CX + 12, P1[1] + 6, it('P', '1'), 'start', size=19), text(CX + 12, YC + 6, it('P', '0'), 'start', size=19),
      text(300, 52, it('r', '1'), size=18), text(330, 116, it('r', '2'), size=18),
      dbl(BX - 18, YT, BX - 18, YC), dbl(BX - 18, YC, BX - 18, YB),
      text(BX - 26, (YT + YC) / 2 + 6, it('a') + '/2', 'end', size=18), text(BX - 26, (YC + YB) / 2 + 6, it('a') + '/2', 'end', size=18),
      dbl(BX, 366, CX, 366), text((BX + CX) / 2, 360, it('D'), size=19),
      text(BX, 392, it('B'), size=18), text(CX, 392, it('C'), size=18)]
svg(OUT, 'f1_single_slit', 510, 402, b)

THR = f'<tspan {SYM}>θ</tspan><tspan dy="5" font-size="0.72em" font-family="Times New Roman, STIX Two Text, serif">R</tspan><tspan dy="-5"> </tspan>'   # 아래 첨자 R은 바로 선 글자(교재 표기)
# 2. 레일리 기준: 두 점 광원 상의 세기. 각간격이 (a) 작아 구별되지 않음, (b) 한쪽 중앙 극대가 다른 쪽 첫 극소에 놓임, (c) 충분히 큼(교재 그림 36.3.2)
X1 = 3.8317                                      # J1의 첫 영점(원형 구멍의 첫 극소)
PW, PH, GAP, Y0 = 178, 150, 16, 196
SC = PW / 16.0                                   # x 단위당 픽셀
NORM = airy(0.45 * X1 / 2) * 2                  # (a)의 합 세기 꼭대기를 높이 PH에 맞춘다
b = []
for k, (sep, lab) in enumerate(((0.45, '(a)'), (1.0, '(b)'), (1.9, '(c)'))):
    x0 = 12 + k * (PW + GAP)
    xc = x0 + PW / 2
    xs = [-8 + 16 * i / 320 for i in range(321)]
    s = sep * X1
    I1 = [airy(x + s / 2) for x in xs]
    I2 = [airy(x - s / 2) for x in xs]
    b += [line(x0, Y0, x0 + PW, Y0, INK, 1.4),
          poly([(xc + x * SC, Y0 - PH * v / NORM) for x, v in zip(xs, I1)], GRAY, 1.4, dash='5 4'),
          poly([(xc + x * SC, Y0 - PH * v / NORM) for x, v in zip(xs, I2)], GRAY, 1.4, dash='5 4'),
          poly([(xc + x * SC, Y0 - PH * (v1 + v2) / NORM) for x, v1, v2 in zip(xs, I1, I2)], CRIMSON, 2.6),
          text(xc, Y0 + 70, lab, size=16, c=NOTE)]
    if lab == '(b)':
        xa, xb = xc - s / 2 * SC, xc + s / 2 * SC
        b += [line(xa, Y0 + 4, xa, Y0 + 26, GRAY, 1), line(xb, Y0 + 4, xb, Y0 + 26, GRAY, 1),
              dbl(xa, Y0 + 18, xb, Y0 + 18), text(xc, Y0 + 40, THR, size=19)]
svg(OUT, 'f2_rayleigh', 12 + 3 * PW + 2 * GAP + 12, Y0 + 82, b)

# 3. 이중 슬릿 회절: (a) 아주 좁은 두 슬릿의 간섭 인자 cos^2(beta), (b) 폭 a인 슬릿 하나의 회절 인자, (c) 두 인자의 곱(교재 그림 36.4.1)
W, H, GAPY, XL, RAT = 470, 74, 34, 40, 5.0      # 그래프 폭, 높이, 간격, 왼쪽 끝, d/a
AM = 2.6 * math.pi                               # 가로축 끝의 alpha
xs = [-AM + 2 * AM * i / 1400 for i in range(1401)]
X = lambda a: XL + W / 2 + a / AM * W / 2
rows = [('(a)', lambda a: math.cos(RAT * a) ** 2, INK), ('(b)', sinc2, INK), ('(c)', lambda a: math.cos(RAT * a) ** 2 * sinc2(a), CRIMSON)]
b = []
for k, (lab, fn, col) in enumerate(rows):
    y0 = 20 + H + k * (H + GAPY)
    b += [line(XL, y0, XL + W + 14, y0, INK, 1.3, 'ink'), line(XL + W / 2, y0, XL + W / 2, y0 - H - 10, INK, 1.3, 'ink'),
          text(XL + W + 20, y0 + 6, it('θ'), 'start', size=18), text(XL + W / 2 - 8, y0 - H - 2, it('I'), 'end', size=18),
          text(XL - 8, y0 - H / 2 + 6, lab, 'end', size=15, c=NOTE)]
    if lab == '(c)':
        b.append(poly([(X(a), y0 - H * sinc2(a)) for a in xs], GRAY, 1.3, dash='5 4'))
    b.append(poly([(X(a), y0 - H * fn(a)) for a in xs], col, 1.8 if col == INK else 2.2))
svg(OUT, 'f3_double_slit', XL + W + 44, 20 + 3 * H + 2 * GAPY + 14, b)

# 4. 회절 격자: 위는 슬릿 다섯 개인 격자를 지난 광선이 먼 스크린 C의 점 P에서 만나는 모습(교재 그림 36.5.1),
#    아래는 슬릿이 아주 많은 격자의 세기, 차수 m으로 이름 붙인 좁은 선(교재 그림 36.5.2a)
GX, DS, YS0, CX, PP = 130, 34, 92, 480, (480, 40)
slits = [(GX, YS0 + DS * k) for k in range(5)]
b = [line(x, 56, x, 252, CRIMSON, 2) for x in (34, 54, 74)]
b += [line(20, 170, 106, 170, INK, 1.5, 'ink'),
      dbl(34, 268, 54, 268), text(44, 290, it('λ'), size=18),
      f'<rect x="{CX - 3}" y="24" width="6" height="248" fill="#ffffff" stroke="{INK}" stroke-width="1.2"/>']
yy = [YS0 - DS / 2 - 40] + [YS0 + DS * k + DS / 2 for k in range(5)]
b += [line(GX, yy[0], GX, slits[0][1] - 6, INK, 6)]
for k in range(5):
    b += [line(GX, slits[k][1] + 6, GX, (slits[k + 1][1] - 6) if k < 4 else slits[k][1] + 46, INK, 6),
          *ray(slits[k], PP, f=0.5)]
b += [dot(*PP, 4), text(PP[0] + 12, PP[1] + 6, it('P'), 'start', size=19), text(CX, 292, it('C'), size=18),
      dbl(GX - 22, slits[3][1], GX - 22, slits[4][1]), text(GX - 28, (slits[3][1] + slits[4][1]) / 2 + 6, it('d'), 'end', size=19)]
# 아래: 좁은 선과 차수
YB, HB, XM, SP = 420, 92, 300, 66
b += [line(60, YB, 540, YB, INK, 1.3, 'ink'), text(548, YB + 6, it('θ'), 'start', size=18)]
for m in range(-3, 4):
    xm = XM + m * SP
    pk = [(xm + t, YB - HB * math.exp(-(t / 3.2) ** 2)) for t in [-12 + 24 * i / 60 for i in range(61)]]
    b += [poly(pk, CRIMSON, 2.2), text(xm, YB - HB - 10, str(abs(m)) if m else f'{it("m")} = 0', size=16 if m else 17)]
svg(OUT, 'f4_grating', 580, YB + 14, b)
