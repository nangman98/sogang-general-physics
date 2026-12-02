"""33장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch33/make_figs.py -> chapters/ch33/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 33.1.5b, 33.4.5, 33.5.1b를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
TAU = 2 * math.pi
pt = lambda c, r, a: (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))


def dbl(x1, y1, x2, y2, c=INK, w=1.2, m='ink'):
    """양쪽 화살촉 선(치수선, 진동 방향 표시)."""
    return line(x1, y1, x2, y2, c, w, m).replace('/>', f' marker-start="url(#m-{m})"/>')


def ray(p0, p1, c=INK, w=2.2, f=0.55):
    """광선. 시작점에서 f 비율 지점에 화살촉을 둔다."""
    pm = (p0[0] + f * (p1[0] - p0[0]), p0[1] + f * (p1[1] - p0[1]))
    return [line(*p0, *pm, c, w, 'ink'), line(*pm, *p1, c, w)]


# 1. 전자기파: 양의 x 방향으로 가는 파동의 한 순간 x축 위 점들의 E(y 방향)와 B(z 방향) 화살표(교재 그림 33.1.5b)
OX, OY, LAM, AMP = 112, 168, 236, 84
ZX, ZY = -0.6, 0.46                       # z축 단위 길이의 화면 투영
P = lambda x, y=0, z=0: (OX + x + z * ZX, OY - y + z * ZY)
XE = 1.5 * LAM
xs = [XE * i / 240 for i in range(241)]
s = lambda x: math.sin(TAU * x / LAM)
b = [line(*P(-30), *P(XE + 96), INK, 1.5, 'ink'), text(*[a + o for a, o in zip(P(XE + 96), (6, 6))], it('x'), 'start', size=20),
     line(*P(0), *P(0, AMP + 46), INK, 1.5, 'ink'), text(*[a + o for a, o in zip(P(0, AMP + 46), (-10, 8))], it('y'), 'end', size=20),
     line(*P(0), *P(0, 0, AMP + 62), INK, 1.5, 'ink'), text(*[a + o for a, o in zip(P(0, 0, AMP + 62), (2, 22))], it('z'), size=20)]
for i in range(1, 18):
    x = XE * i / 18
    if abs(s(x)) < 0.08:
        continue
    b += [line(*P(x), *P(x, AMP * s(x)), EFLD, 1.6, 'e'), line(*P(x), *P(x, 0, AMP * s(x)), BFLD, 1.6, 'b')]
b += [poly([P(x, AMP * s(x)) for x in xs], EFLD, 1.4), poly([P(x, 0, AMP * s(x)) for x in xs], BFLD, 1.4)]
xc1, xc2 = LAM / 4, 5 * LAM / 4                 # E의 두 봉우리
YD = AMP + 26
b += [line(*P(xc2, AMP + 6), *P(xc2, YD + 8), GRAY, 1), line(*P(xc1, AMP + 6), *P(xc1, YD + 8), GRAY, 1),
      dbl(*P(xc1, YD), *P(xc2, YD)), text(*[a + o for a, o in zip(P((xc1 + xc2) / 2, YD), (0, -8))], it('λ'), size=19),
      text(*[a + o for a, o in zip(P(xc1 - 26, AMP), (0, -4))], V('E'), 'end', EFLD, 20),
      text(*[a + o for a, o in zip(P(xc1, 0, AMP), (8, 30))], V('B'), size=20, c=BFLD),
      line(*P(XE + 18, 16), *P(XE + 70, 16), CRIMSON, 2.5, 'c'), text(*[a + o for a, o in zip(P(XE + 44, 16), (0, -10))], it('c'), size=20, c=CRIMSON)]
svg(OUT, 'f1_em_wave', 620, round(OY + 0.46 * (AMP + 62) + 30), b)

# 2. 편광: 편광되지 않은 빛이 편광판 P1(편광 방향 수직)과 P2(수직에서 theta만큼 기운 편광 방향)를 차례로 지난다(교재 그림 33.4.5)
YR, RX, RY = 196, 56, 100
C1, C2 = (222, YR), (408, YR)
TH = 40                                          # P2 편광 방향이 수직과 이루는 각(도)
D = lambda c, u, v: (c[0] + RX * u, c[1] - RY * v)  # 판 위 좌표(단위원) -> 화면


def sheet(c, th):
    """편광판: 기울어 보이는 원판과 편광 방향 빗금."""
    t = math.radians(th)
    d, n = (math.sin(t), math.cos(t)), (math.cos(t), -math.sin(t))
    out = [f'<ellipse cx="{c[0]}" cy="{c[1]}" rx="{RX}" ry="{RY}" fill="{LIGHT}" fill-opacity="0.55" stroke="{INK}" stroke-width="1.5"/>']
    for o in (-0.66, -0.33, 0, 0.33, 0.66):
        h = math.sqrt(1 - o * o) * 0.94
        p0 = D(c, o * n[0] - h * d[0], o * n[1] - h * d[1])
        p1 = D(c, o * n[0] + h * d[0], o * n[1] + h * d[1])
        out.append(line(*p0, *p1, GRAY, 1.2))
    return out


def osc(cx, cy, th, L):
    """진동 방향을 나타내는 양쪽 화살표. th는 수직에서 기운 각(판 위 좌표)."""
    t = math.radians(th)
    u, v = math.sin(t) * L, math.cos(t) * L
    k = RX / RY
    return dbl(cx - u * k, cy + v, cx + u * k, cy - v, EFLD, 1.8, 'e')


YO = YR - RY - 46                                   # 진동 방향 기호 높이
b = [*ray((24, YR), (C1[0], YR), w=2.4, f=0.5), *sheet(C1, 0), *ray((C1[0], YR), (C2[0], YR), w=2.4, f=0.5), *sheet(C2, TH),
     *ray((C2[0], YR), (580, YR), w=2.4, f=0.6),
     osc(106, YO, 0, 34), osc(106, YO, 90, 34), osc(C1[0] + 93, YO, 0, 34), osc(C2[0] + 96, YO, TH, 34 * math.cos(math.radians(TH))),
     line(*D(C2, 0, -1.25), *D(C2, 0, 1.25), GRAY, 1.2, dash='5 4'),
     line(*D(C2, -math.sin(math.radians(TH)) * 1.25, -math.cos(math.radians(TH)) * 1.25),
          *D(C2, math.sin(math.radians(TH)) * 1.25, math.cos(math.radians(TH)) * 1.25), INK, 1.4, dash='5 4')]
arcp = [D(C2, 1.08 * math.sin(math.radians(a)), 1.08 * math.cos(math.radians(a))) for a in range(0, TH + 1, 2)]
tl = math.radians(TH)
b += [poly(arcp, CRIMSON, 1.5), text(*D(C2, 1.25 * math.sin(tl) + 0.18, 1.2), it('θ'), 'start', CRIMSON, 20),
      text(C1[0], YR + RY + 30, it('P', '1'), size=20), text(C2[0], YR + RY + 30, it('P', '2'), size=20)]
svg(OUT, 'f2_polarization', 600, YR + RY + 44, b)

# 3. 반사와 굴절: 공기에서 물로 들어가는 빛살의 입사각, 반사각, 굴절각(교재 그림 33.5.1b)
O, R, T1, N12 = (290, 204), 170, 52, 1.33
T2 = math.degrees(math.asin(math.sin(math.radians(T1)) / N12))
b = [f'<rect x="20" y="{O[1]}" width="540" height="168" fill="{LIGHT}" fill-opacity="0.45"/>',
     line(20, O[1], 560, O[1], INK, 1.5),
     line(O[0], O[1] - R - 10, O[0], O[1] + R - 10, GRAY, 1.2, dash='5 4'), text(O[0], O[1] - R - 18, '법선', size=15, c=NOTE),
     *ray(pt(O, R, 90 + T1), O, w=2.5), *ray(O, pt(O, R, 90 - T1), w=2.5), *ray(O, pt(O, R - 20, 270 + T2), w=2.5),
     arc(*O, 58, 90, 90 + T1), text(*pt(O, 76, 90 + T1 / 2), it('θ', '1'), size=19),
     arc(*O, 58, 90 - T1, 90), text(*pt(O, 76, 90 - T1 / 2), it('θ′', '1'), size=19),
     arc(*O, 58, 270, 270 + T2), text(*pt(O, 78, 270 + T2 / 2 + 2), it('θ', '2'), size=19),
     text(40, O[1] - 18, it('n', '1'), 'start', size=20), text(40, O[1] + 40, it('n', '2'), 'start', size=20)]
svg(OUT, 'f3_refraction', 580, O[1] + 168, b)
