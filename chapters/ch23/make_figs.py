"""23장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch23/make_figs.py -> chapters/ch23/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 23.1.4, 23.1.5, 23.2.1, 23.6.2를 본떠 새로 그렸다. 전기력선은 두 점전하의 전기장을 따라 적분해 그렸다.
공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
pt = lambda c, r, a: (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


def area(pts, fill, op=None, stroke='none', w=0):
    o = f' fill-opacity="{op}"' if op else ''
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{fill}"{o} stroke="{stroke}" stroke-width="{w}"/>'


def ellipse(cx, cy, rx, ry, stroke=CRIMSON, w=1.8, fill='none', op=None, dash=None):
    o = f' fill-opacity="{op}"' if op else ''
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{fill}"{o} stroke="{stroke}" stroke-width="{w}"{d}/>'


def tag(x, y, s, c=INK):
    """흰 바탕 위 기호 라벨. 점이 많은 곳에서 읽히게 한다."""
    return f'<rect x="{x - 9:.1f}" y="{y - 15:.1f}" width="18" height="20" rx="3" fill="#ffffff" fill-opacity="0.9"/>' + text(x, y, s, size=18, c=c)


def field_lines(charges, n, box, r0=17, step=2.0):
    """양전하마다 n개 방향에서 출발해 전기장 방향을 따라 그린 전기력선. 음전하 근처나 상자 밖에서 멈춘다."""
    def E(x, y):
        ex = ey = 0.0
        for cx, cy, q in charges:
            dx, dy = x - cx, y - cy
            r3 = (dx * dx + dy * dy) ** 1.5
            ex, ey = ex + q * dx / r3, ey + q * dy / r3
        return ex, ey
    out = []
    for cx, cy, q in charges:
        if q <= 0:
            continue
        for k in range(n):
            a = 2 * math.pi * (k + 0.5) / n
            x, y = cx + r0 * math.cos(a), cy + r0 * math.sin(a)
            pts = [(x, y)]
            for _ in range(3000):
                ex, ey = E(x, y)
                m = math.hypot(ex, ey)
                x, y = x + step * ex / m, y + step * ey / m
                pts.append((x, y))
                if not (box[0] < x < box[2] and box[1] < y < box[3]):
                    break
                if any(qq < 0 and math.hypot(x - xx, y - yy) < r0 for xx, yy, qq in charges):
                    break
            out.append(pts)
    return out


# 1. 전기 선속: (a) 균일한 전기장 E가 평평한 면의 넓이 요소 dA를 넓이 벡터와 각 θ로 뚫는다(교재 그림 23.1.4)
#    (b) 닫힌 면에서 넓이 벡터는 바깥을 향하고 안으로 뚫으면 Φ<0, 스치면 Φ=0, 밖으로 뚫으면 Φ>0(교재 그림 23.1.5)
P = [(54, 96), (150, 52), (150, 262), (54, 306)]
Cp = (102, 179)
u = (96 / math.hypot(96, 44), -44 / math.hypot(96, 44))
patch = [(Cp[0] + sa * 15 * u[0], Cp[1] + sa * 15 * u[1] + sb * 17) for sa, sb in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
TH = 38
b = [text(6, 24, '(a)', 'start', size=16), text(316, 24, '(b)', 'start', size=16),
     area(P, LIGHT, 0.6, INK, 1.5), area(patch, CRIMSON, 0.35, INK, 1.2),
     text(66, 290, it('A'), 'start', size=18), text(Cp[0] - 22, Cp[1] + 36, it('dA'), 'end', size=17),
     line(*Cp, Cp[0] + 124, Cp[1], INK, 2.8, 'ink'), text(Cp[0] + 130, Cp[1] + 22, f'{it("d")}{V("A")}', 'start', size=19),
     line(*Cp, *pt(Cp, 128, TH), EFLD, 3, 'e'), text(*pt(Cp, 142, TH + 3), V('E'), size=20, c=EFLD),
     arc(*Cp, 48, 0, TH, INK, 1.3), text(*pt(Cp, 62, TH / 2), it('θ'), size=18)]
G, RX, RY = (470, 182), 96, 76
b += [*[line(330, y, 612, y, EFLD, 1.2, 'e', op=0.55) for y in (58, 106, 150, 214, 258, 306)],
      ellipse(*G, RX, RY, INK, 2, LIGHT, 0.35), text(G[0], G[1] + 6, '가우스 면', size=14, c=NOTE)]
for t, lab, off, anc in ((150, it('Φ') + ' &lt; 0', (-22, 12), 'end'), (90, it('Φ') + ' = 0', (52, -30), 'start'), (-42, it('Φ') + ' &gt; 0', (-24, 58), 'middle')):
    tr = math.radians(t)
    p = (G[0] + RX * math.cos(tr), G[1] - RY * math.sin(tr))
    nx, ny = math.cos(tr) / RX, -math.sin(tr) / RY
    nm = math.hypot(nx, ny)
    b += [line(*p, p[0] + 48 * nx / nm, p[1] + 48 * ny / nm, INK, 2.4, 'ink'), line(*p, p[0] + 52, p[1], EFLD, 3, 'e'), dot(*p, 4),
          text(p[0] + off[0], p[1] + off[1], lab, anc, size=18)]
b += [text(612, 50, V('E'), 'end', EFLD, 20)]
svg(OUT, 'f1_flux', 620, 330, b)

# 2. 가우스 법칙: 크기가 같고 부호가 반대인 두 전하의 전기력선과 가우스 면 네 개의 단면.
#    S1은 양전하, S2는 음전하, S3는 전하 없음, S4는 두 전하를 모두 둘러싼다(교재 그림 23.2.1을 눕혀 그림)
QP, QM = (220, 170), (400, 170)
lines = field_lines([(*QP, 1), (*QM, -1)], 16, (6, 6, 614, 334))
b = [ellipse(310, 170, 196, 118, CRIMSON, 0, LIGHT, 0.45), ellipse(*QP, 50, 50, CRIMSON, 0, LIGHT, 0.7),
     ellipse(*QM, 50, 50, CRIMSON, 0, LIGHT, 0.7), ellipse(310, 236, 46, 26, CRIMSON, 0, LIGHT, 0.9)]
for pts in lines:
    b.append(poly(pts, EFLD, 1.5))
    i = int(len(pts) * 0.42)
    j = min(i + 4, len(pts) - 1)
    b.append(line(*pts[i], *pts[j], EFLD, 1.5, 'e'))
b += [ellipse(310, 170, 196, 118, CRIMSON, 2), ellipse(*QP, 50, 50, CRIMSON, 2), ellipse(*QM, 50, 50, CRIMSON, 2),
      ellipse(310, 236, 46, 26, CRIMSON, 2), charge(*QP, 14, 1), charge(*QM, 14, -1)]
b += [f'<rect x="{x - 15}" y="{y - 15}" width="30" height="21" fill="#ffffff" fill-opacity="0.85"/>' + text(x, y, it('S', k), size=19, c=CRIMSON)
      for x, y, k in ((QP[0] - 54, QP[1] - 46, '1'), (QM[0] + 56, QM[1] - 46, '2'), (310, 280, '3'), (120, 74, '4'))]
svg(OUT, 'f2_gauss', 620, 340, b)

# 3. 구 대칭: 반지름 R인 구 안에 고르게 퍼진 전하(점)와 중심이 같은 가우스 구. (a) r > R이면 전하 q를 모두 둘러싸고
#    (b) r < R이면 안쪽 전하 q′만 둘러싼다. 가우스 면 위의 전기장은 지름 방향(교재 그림 23.6.2)
random.seed(7)
dots = []
while len(dots) < 90:
    x, y = random.uniform(-1, 1), random.uniform(-1, 1)
    if x * x + y * y < 0.93:
        dots.append((x, y))
R = 82
b = [text(6, 24, '(a)', 'start', size=16), text(316, 24, '(b)', 'start', size=16)]
for C, rg, lab in (((158, 160), 128, it('q', 'enc') + ' = ' + it('q')), ((468, 160), 50, it('q', 'enc') + ' = ' + it('q') + '′')):
    b += [ellipse(*C, R, R, INK, 1.5, LIGHT, 0.35)]
    b += [dot(C[0] + R * x, C[1] + R * y, 2.3, QPOS) for x, y in dots]
    b += [ellipse(*C, rg, rg, CRIMSON, 2.2, dash='7 5')]
    for a in (45, 135, 225, 315):
        b.append(line(*pt(C, rg, a), *pt(C, rg + 24, a), EFLD, 2.6, 'e'))
    ar, aR = (200, -20) if rg > R else (-20, 200)
    b += [line(*C, *pt(C, rg, ar), CRIMSON, 1.6), line(*C, *pt(C, R, aR), INK, 1.6), dot(*C, 3), text(C[0], 324, lab, size=18)]
    lr, lR = (pt(C, 104, 216), pt(C, 50, -34)) if rg > R else (pt(C, 34, -48), pt(C, R + 16, 200))
    b += [tag(*lr, it('r'), CRIMSON), tag(*lR, it('R'), INK)]
b += [text(158 + 128 + 2, 160 - 112, '가우스 면', 'end', size=14, c=NOTE)]
svg(OUT, 'f3_sphere', 620, 336, b)
