"""40장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch40/make_figs.py -> chapters/ch40/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 40.2.1, 40.6.1, 40.7.2를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def photon(x1, y1, x2, y2, c=INK, amp=5, lam=13, w=1.8):
    """(x1, y1)에서 (x2, y2)로 가는 물결선 화살표(광자)."""
    L = math.hypot(x2 - x1, y2 - y1)
    ux, uy = (x2 - x1) / L, (y2 - y1) / L
    n = int(L / 2)
    pts = []
    for i in range(n + 1):
        s = L * i / n
        a = amp * math.sin(2 * math.pi * s / lam) * min(1, (L - s) / 10)
        pts.append((x1 + ux * s - uy * a, y1 + uy * s + ux * a))
    return poly(pts, c, w).replace('/>', f' marker-end="url(#m-ink)"/>')


def pg(pts, fill=LIGHT):
    """테두리가 있는 다각형."""
    return f'<polygon points="{" ".join(f"{f1(x)},{f1(y)}" for x, y in pts)}" fill="{fill}" stroke="{INK}" stroke-width="1.5"/>'


# 1. 슈테른–게를라흐 실험: 콜리메이터 슬릿을 지난 은 원자 빔이 전자석 극 사이의 불균일한 자기장에서 위아래 두 갈래로 갈라져 유리판에 두 점을 남긴다(교재 그림 40.2.1)
YB, XM0, XM1, XP, DZ = 170, 220, 370, 520, 58
a = DZ / (XP - XM0) ** 2
b = [box(110, 84, 12, 74), box(110, 182, 12, 74),
     line(28, YB, XM0, YB, CRIMSON, 3),
     pg([(XM0, 52), (XM1, 52), (XM1, 128), (295, 150), (XM0, 128)]), text(295, 100, 'S', size=20, weight='700'),
     pg([(XM0, 288), (XM1, 288), (XM1, 206), (XM0, 206)]), text(295, 256, 'N', size=20, weight='700'),
     line(XM0, YB, XP, YB, GRAY, 1.2, dash='5 4'),
     poly([(x, YB - a * (x - XM0) ** 2) for x in range(XM0, XP + 1, 4)], CRIMSON, 3),
     poly([(x, YB + a * (x - XM0) ** 2) for x in range(XM0, XP + 1, 4)], CRIMSON, 3),
     box(XP, 64, 10, 212), dot(XP, YB - DZ, 7), dot(XP, YB + DZ, 7),
     line(572, 214, 572, 128, INK, 1.5, 'ink'), text(572, 116, it('z'), size=19),
     text(116, 284, '콜리메이터', size=15, c=NOTE), text(XP + 5, 304, '유리판', size=15, c=NOTE)]
svg(OUT, 'f1_stern_gerlach', 600, 320, b)

# 2. X선 스펙트럼: 차단 파장 λmin에서 시작하는 연속 스펙트럼과 그 위에 솟은 특성 X선 봉우리 Kβ, Kα(교재 그림 40.6.1)
GX0, GY0, LM = 70, 300, 35.4
X = lambda lam: GX0 + (lam - 28) * 7.6
def inten(lam):
    c = 0 if lam <= LM else 3.0 * (lam / LM - 1) * (LM / lam) ** 3.2
    return c + 1.9 * math.exp(-((lam - 63.2) / 0.55) ** 2) + 5.0 * math.exp(-((lam - 71.0) / 0.6) ** 2)
pts = [(X(l / 20), GY0 - 46 * inten(l / 20)) for l in range(28 * 20, 92 * 20 + 1)]
b = [*axes(GX0, GY0, 556, 26, it('λ'), '', 19), text(GX0 + 8, 24, '세기', 'start', size=16),
     poly(pts, CRIMSON, 2.4),
     line(X(LM), GY0 + 6, X(LM), GY0 - 40, GRAY, 1.2, dash='4 3'), text(X(LM), GY0 + 26, it('λ') + '<tspan dy="5" font-size="0.72em">min</tspan>', size=18),
     text(X(63.2) - 8, GY0 - 46 * 1.95 - 8, it('K', 'β'), 'end', size=18),
     text(X(71.0) + 10, GY0 - 46 * 5.0 + 10, it('K', 'α'), 'start', size=18),
     text(X(46), GY0 - 64, '연속 스펙트럼', size=15, c=NOTE)]
svg(OUT, 'f2_xray_spectrum', 600, 330, b)

# 3. 빛과 원자의 세 가지 상호 작용: (a) 흡수, (b) 자발 방출, (c) 유도 방출. 왼쪽은 전, 오른쪽은 후(교재 그림 40.7.2)
b = [text(150, 20, '전', size=15, c=NOTE), text(450, 20, '후', size=15, c=NOTE)]
for k, (y, name) in enumerate(((84, '흡수'), (204, '자발 방출'), (324, '유도 방출'))):
    up, lo = y - 22, y + 22
    b += [text(14, y + 6, f'({"abc"[k]})', 'start', size=16, c=NOTE)]
    for x0 in (120, 410):
        b += [line(x0, up, x0 + 60, up, INK, 2), line(x0, lo, x0 + 60, lo, INK, 2),
              text(x0 + 68, up + 6, it('E', 'x'), 'start', size=16), text(x0 + 68, lo + 6, it('E', '0'), 'start', size=16)]
    b.append(pg([(240, y - 18), (338, y - 18), (338, y - 30), (372, y), (338, y + 30), (338, y + 18), (240, y + 18)]))
    b.append(text(292, y + 6, name, size=15))
    before, after = (lo, up) if k == 0 else (up, lo)
    b += [dot(150, before, 6, CRIMSON), dot(440, after, 6, CRIMSON)]
    if k != 1:
        b += [photon(52, y, 110, y), text(80, y - 14, it('hf'), size=17)]
    if k == 1:
        b += [photon(498, y, 576, y), text(538, y - 14, it('hf'), size=17)]
    if k == 2:
        b += [photon(498, y - 8, 576, y - 8), photon(498, y + 10, 576, y + 10), text(538, y - 22, it('hf'), size=17)]
svg(OUT, 'f3_stimulated', 600, 360, b)
