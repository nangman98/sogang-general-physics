"""38장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch38/make_figs.py -> chapters/ch38/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 38.2.1, 38.3.3, 38.5.1, 38.9.3을 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def halo(x, y, s, anchor='middle', c=INK, size=None):
    """흰 테두리를 두른 글자. 선 위에 얹어도 읽힌다."""
    return text(x, y, s, anchor, c, size).replace('<text ', '<text stroke="#ffffff" stroke-width="5" paint-order="stroke" ')


def photon(x1, y1, x2, y2, c=INK, amp=5, lam=13, w=1.8):
    """(x1, y1)에서 (x2, y2)로 가는 물결선 화살표(광선)."""
    L = math.hypot(x2 - x1, y2 - y1)
    ux, uy = (x2 - x1) / L, (y2 - y1) / L
    nx, ny = -uy, ux
    n = int(L / 2)
    pts = []
    for i in range(n + 1):
        s = L * i / n
        a = amp * math.sin(2 * math.pi * s / lam) * min(1, (L - s) / 10)
        pts.append((x1 + ux * s + nx * a, y1 + uy * s + ny * a))
    return poly(pts, c, w).replace('/>', f' marker-end="url(#m-ink)"/>')


# 1. 광전 효과: 진공관 안의 표적 T와 집전기 C, 표적을 비추는 빛 hf, 튀어나온 전자, 전류계 A와 조절되는 전위차 V(교재 그림 38.2.1)
XT, XC, YW = 146, 356, 300
b = [f'<rect x="70" y="60" width="360" height="150" rx="60" fill="none" stroke="{GRAY}" stroke-width="2.5"/>',
     line(XT + 4, 172, XT + 4, YW, INK, 1.8), line(XC + 6, 172, XC + 6, YW, INK, 1.8),
     line(XT + 4, YW, 194, YW, INK, 1.8), line(226, YW, 284, YW, INK, 1.8), line(298, YW, XC + 6, YW, INK, 1.8),
     circle(210, YW, 16, '#ffffff'), text(210, YW + 6, 'A', size=16),
     line(284, YW - 18, 284, YW + 18, INK, 1.8), line(298, YW - 9, 298, YW + 9, INK, 4),
     line(266, YW + 24, 316, YW - 24, INK, 1.4, 'ink'), text(326, YW - 22, it('V'), 'start', size=19),
     box(XT - 6, 96, 12, 78), text(XT - 16, 142, it('T'), 'end', size=19),
     box(XC, 96, 12, 78), text(XC + 22, 142, it('C'), 'start', size=19),
     photon(482, 18, XT + 8, 112, INK, 5, 14), text(470, 50, it('hf'), 'start', size=19)]
for (x, y) in ((196, 118), (248, 150), (290, 108)):
    b += [line(x + 8, y, x + 40, y, VEL, 2.2, 'v'), charge(x, y, 7, -1)]
svg(OUT, 'f1_photoelectric', 520, 350, b)

# 2. 콤프턴 산란: 정지한 전자로 들어오는 파장 λ의 X선, 각 ϕ로 산란된 파장 λ′의 X선, 각 θ로 튕겨 나가는 전자(교재 그림 38.3.3 c)
OX, OY, PHI, TH = 290, 190, 48, 34
pr = lambda r, a: (OX + r * math.cos(math.radians(a)), OY - r * math.sin(math.radians(a)))
ex, ey = pr(96, -TH)
vx, vy = pr(170, -TH)
sx, sy = pr(230, PHI)
b = [line(30, OY, 560, OY, GRAY, 1.2, dash='5 4'), text(566, OY + 6, it('x'), 'start', size=18),
     line(OX, 340, OX, 30, GRAY, 1.2, dash='5 4'), text(OX, 22, it('y'), size=18),
     photon(48, OY, OX - 12, OY, INK, 6, 16), text(150, OY - 22, it('λ'), size=20), text(60, OY - 22, 'X선', 'start', size=15, c=NOTE),
     photon(OX + 4, OY - 4, sx, sy, INK, 6, 20), text(sx + 10, sy + 4, it('λ′'), 'start', size=20),
     arc(OX, OY, 62, 0, PHI, INK, 1.3), text(*pr(80, PHI / 2), it('ϕ'), size=19),
     arc(OX, OY, 52, 0, -TH, INK, 1.3), text(pr(70, -TH / 2)[0], pr(70, -TH / 2)[1] + 6, it('θ'), size=19),
     line(OX, OY, ex, ey, GRAY, 1.2, dash='3 3'),
     line(ex + 6, ey + 4, vx, vy, VEL, 3, 'v'), text(vx + 10, vy + 4, V('v'), 'start', VEL, 19),
     charge(ex, ey, 9, -1), text(ex - 14, ey + 6, '전자', 'end', size=15, c=NOTE)]
svg(OUT, 'f2_compton', 600, 350, b)

# 3. 물질파: 이중 슬릿을 지난 전자가 화면에 하나씩 찍혀 간섭 무늬가 쌓이는 모습, 위에서 아래로 전자 수가 늘어난다(교재 그림 38.5.1)
random.seed(38)
PW, PH, PX = 520, 92, 50
prob = lambda u: math.cos(4.5 * math.pi * u) ** 2 * math.exp(-((u) / 0.55) ** 2)
b = []
for k, (n, y0) in enumerate(((12, 20), (260, 132), (2600, 244))):
    b += [f'<rect x="{PX}" y="{y0}" width="{PW}" height="{PH}" fill="#ffffff" stroke="{INK}" stroke-width="1.5"/>',
          text(PX - 12, y0 + PH / 2 + 6, f'({"abc"[k]})', 'end', size=16, c=NOTE)]
    got = 0
    while got < n:
        u = random.uniform(-1, 1)
        if random.random() < prob(u):
            x = PX + PW / 2 + u * (PW / 2 - 6)
            y = y0 + random.uniform(5, PH - 5)
            b.append(f'<circle cx="{f1(x)}" cy="{f1(y)}" r="1.6" fill="{INK}"/>')
            got += 1
svg(OUT, 'f3_matter_wave', 590, 352, b)

# 4. 터널 효과: 두께 L인 장벽 앞에서 출렁이고 장벽 안에서 지수적으로 줄며 장벽 뒤에서 작고 일정한 확률 밀도(교재 그림 38.9.3)
GX0, GY0, SX, SY = 50, 250, 78, 70
XB0, XB1 = -3.4, 2.9
k, kap = 2.3, 1.15
X = lambda u: GX0 + (u - XB0) * SX
Y = lambda v: GY0 - v * SY
y0 = 1.2
phi = math.acos((y0 - 1) / 0.75)
pts = []
for i in range(1201):
    u = XB0 + (XB1 - XB0) * i / 1200
    if u < 0:
        v = 1 + 0.75 * math.cos(2 * k * u + phi)
    elif u < 1:
        v = y0 * math.exp(-2 * kap * u)
    else:
        v = y0 * math.exp(-2 * kap)
    pts.append((X(u), Y(v)))
b = [poly([(X(0), Y(0)), (X(0), 34), (X(1), 34), (X(1), Y(0))], 'none', 0, fill=LIGHT, op=0.45),
     *axes(GX0, GY0, X(XB1) + 14, 26, it('x'), '', 18), text(GX0 + 8, 22, f'|{it("ψ")}|²', 'start', size=19),
     line(X(0), GY0, X(0), 34, GRAY, 1.2, dash='5 4'), line(X(1), GY0, X(1), 34, GRAY, 1.2, dash='5 4'),
     text(X(0), GY0 + 24, '0', size=17), text(X(1), GY0 + 24, it('L'), size=18),
     poly(pts, CRIMSON, 2.6)]
svg(OUT, 'f4_tunneling', 600, 290, b)
