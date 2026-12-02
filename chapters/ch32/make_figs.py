"""32장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch32/make_figs.py -> chapters/ch32/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 32.2.1, 32.7.1(쌍극자 정렬 그림을 덧붙임), 32.8.1·32.8.6을 본떠 새로 그렸다.
공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
P = lambda o, r, a: (o[0] + r * math.cos(math.radians(a)), o[1] - r * math.sin(math.radians(a)))


def ex(cx, cy, k=5, c=EFLD):
    """종이 면으로 들어가는 전기장(×)."""
    return line(cx - k, cy - k, cx + k, cy + k, c, 1.5) + line(cx - k, cy + k, cx + k, cy - k, c, 1.5)


def arrow_at(cx, cy, ang, ln, c=INK, w=2.2, m='ink'):
    """중심 (cx, cy)에 놓인 길이 ln의 화살표. ang는 수학 각(도)."""
    dx, dy = ln / 2 * math.cos(math.radians(ang)), -ln / 2 * math.sin(math.radians(ang))
    return line(cx - dx, cy - dy, cx + dx, cy + dy, c, w, m)


# 1. 유도 자기장: (a) 일정한 전류 i로 충전 중인 원형 평행판 축전기의 옆모습, 판 사이 전기장 E, 판 안쪽 점 1과 바깥 점 2
#    (b) 오른쪽 판을 판 사이에서 본 모습. 종이 면으로 들어가며 커지는 E와 반지름 r인 원 위 네 점의 유도 자기장 B(교재 그림 32.2.1)
XL, XR, YT, YB = 96, 150, 64, 276
yc = (YT + YB) / 2
b = [box(XL - 8, YT, 8, YB - YT, LIGHT), box(XR, YT, 8, YB - YT, LIGHT),
     line(14, yc, XL - 8, yc, INK, 3), line(XR + 8, yc, 236, yc, INK, 3),
     line(30, yc, 60, yc, INK, 2.4, 'ink'), text(44, yc - 12, it('i'), size=19),
     line(186, yc, 216, yc, INK, 2.4, 'ink'), text(200, yc - 12, it('i'), size=19)]
for y in range(YT + 18, YB, 30):
    b += [line(XL + 4, y, XR - 6, y, EFLD, 1.8, 'e')]
    if abs(y - yc) > 14:
        b += [text(XL - 18, y + 6, '+', size=16, weight=700), text(XR + 20, y + 6, '−', size=16, weight=700)]
b += [text(XR + 40, YT + 24, V('E'), 'start', size=18),
      dot((XL + XR) / 2 - 6, 97, 4.5), text((XL + XR) / 2 + 2, 103, '1', 'start', size=18),
      dot((XL + XR) / 2, 30, 4.5), text((XL + XR) / 2 + 10, 35, '2', 'start', size=18),
      text(124, 322, '(a)', size=18)]
C, R, r = (420, 170), 118, 72
pb, p1, pE = P(C, r, 90), P(C, r + 16, 132), (C[0] + R * 0.74 + 6, C[1] - R * 0.74 - 6)
keep = [(pb[0] + 38, pb[1] - 14), p1, P(C, r / 2, 0)]
b += [circle(*C, R, '#ffffff', INK, 1.5)]
u = (math.cos(math.radians(-40)), -math.sin(math.radians(-40)))
for gx in range(C[0] - R + 14, C[0] + R, 24):
    for gy in range(C[1] - R + 14, C[1] + R, 24):
        d = math.hypot(gx - C[0], gy - C[1])
        t = max(0, min(R, (gx - C[0]) * u[0] + (gy - C[1]) * u[1]))
        dl = math.hypot(gx - C[0] - t * u[0], gy - C[1] - t * u[1])
        dr = abs(gy - C[1]) if gx > C[0] - 4 else 99
        if d < R - 10 and abs(d - r) > 12 and dl > 9 and dr > 10 and all(math.hypot(gx - x, gy - y) > 18 for x, y in keep):
            b += [ex(gx, gy)]
b += [f'<circle cx="{C[0]}" cy="{C[1]}" r="{r}" fill="none" stroke="{CRIMSON}" stroke-width="1.6" stroke-dasharray="5 4"/>',
      line(*C, *P(C, r, 0), INK, 1.2), text(C[0] + r / 2, C[1] - 8, it('r'), size=17),
      line(*C, *P(C, R, -40), INK, 1.2), text(*P(C, R * 0.62, -52), it('R'), 'middle', size=17)]
for a in (90, 0, 270, 180):
    p = P(C, r, a)
    b += [dot(*p, 4), arrow_at(*P(C, r, a), a - 90, 52, BFLD, 3, 'b')]
b += [text(pb[0] + 30, pb[1] - 8, V('B'), 'start', size=18), text(p1[0], p1[1] + 6, '1', 'middle', size=18),
      text(*pE, V('E'), 'start', size=18), text(C[0], 322, '(b)', size=18)]
svg(OUT, 'f1_capacitor', 560, 336, b)

# 2. 상자성: (a) 외부 자기장이 없을 때 제멋대로인 원자 쌍극자 모멘트와 외부 자기장 B_ext 속에서 늘어선 쌍극자 모멘트
#    (b) 자기화 M을 B_ext/T에 따라 그린 자기화 곡선과 원점에서의 접선인 퀴리 법칙(교재 그림 32.7.1). 곡선은 J = 3/2 브릴루앙 함수 모양이다.
random.seed(4)
b = []
for k, (X0, aligned) in enumerate(((8, False), (126, True))):
    b += [box(X0, 64, 106, 118, '#ffffff')]
    for i in range(3):
        for j in range(3):
            cx, cy = X0 + 20 + 33 * i, 84 + 39 * j
            ang = random.gauss(0, 22) if aligned else random.uniform(0, 360)
            b += [arrow_at(cx, cy, ang, 26, INK, 2.2)]
b += [text(61, 214, it('B', 'ext') + ' = 0', size=20),
      line(132, 206, 226, 206, BFLD, 3, 'b'), text(179, 234, V('B', 'ext'), size=20),
      text(118, 286, '(a)', size=18)]
O, W, H = (300, 236), 200, 170
BJ = lambda x: (2 * 1.5 + 1) / 3 / math.tanh((4 / 3) * x) - 1 / 3 / math.tanh(x / 3) if x > 1e-6 else 0
xs = [k * 0.04 for k in range(1, 151)]
xm = xs[-1]
curve = [(O[0], O[1])] + [(O[0] + W * x / xm, O[1] - H * BJ(x)) for x in xs]
slope = BJ(0.001) / 0.001                # 원점에서의 기울기(퀴리 법칙 직선)
xc = 1.1 / slope                          # 직선은 포화선 위까지 그린다(교재 그림 32.7.1처럼 위쪽에 이름)
b += [*axes(O[0], O[1], O[0] + W + 14, O[1] - H - 44, it('B', 'ext') + '/' + it('T'), it('M'), 20),
      line(O[0], O[1] - H, O[0] + W, O[1] - H, GRAY, 1.2, dash='5 4'), text(O[0] - 8, O[1] - H + 6, it('M', 'max'), 'end', size=19),
      line(O[0], O[1], O[0] + W * xc / xm, O[1] - H * 1.1, CRIMSON, 2, dash='7 5'), text(O[0] + W * xc / xm + 6, O[1] - H * 1.1 + 6, '퀴리 법칙', 'start', NOTE, 17),
      poly(curve, INK, 2.8), text(O[0] + W / 2, 286, '(b)', size=18)]
svg(OUT, 'f2_paramagnet', 590, 300, b)

# 3. 강자성: (a) 롤런드 고리. 철심을 감은 1차 코일 P와 전류 i_P, 철심 안의 자기장 B(교재 그림 32.8.1)
#    (b) 처음 자기화 곡선 ab와 자기 이력 고리 bcdeb(교재 그림 32.8.6)
C, RO, RI = (112, 158), 96, 66
b = [f'<path d="M{C[0] + RO},{C[1]} A{RO},{RO} 0 1 0 {C[0] - RO},{C[1]} A{RO},{RO} 0 1 0 {C[0] + RO},{C[1]} Z '
     f'M{C[0] + RI},{C[1]} A{RI},{RI} 0 1 1 {C[0] - RI},{C[1]} A{RI},{RI} 0 1 1 {C[0] + RI},{C[1]} Z" fill="{LIGHT}" fill-rule="evenodd" stroke="{INK}" stroke-width="1.5"/>']
for a in range(0, 360, 10):
    if 32 <= a <= 58:
        continue
    b += [dot(*P(C, RO + 6, a), 2.6), dot(*P(C, RI - 6, a + 5), 2.6)]
b += [arc(*C, (RO + RI) / 2, 150, 30, BFLD, 3, 'b'), arc(*C, (RO + RI) / 2, 330, 210, BFLD, 3, 'b'),
      text(C[0], C[1] - (RO + RI) / 2 + 7, V('B'), size=20),
      *[line(*P(C, RO + 6, a), P(C, RO + 6, a)[0] + 40 * math.cos(math.radians(45)), P(C, RO + 6, a)[1] - 40 * math.sin(math.radians(45)), INK, 2) for a in (38, 52)],
      line(P(C, RO + 6, 52)[0] + 22, P(C, RO + 6, 52)[1] - 22, P(C, RO + 6, 52)[0] + 40, P(C, RO + 6, 52)[1] - 40, INK, 2, 'ink'),
      text(P(C, RO + 6, 52)[0] + 30, P(C, RO + 6, 52)[1] - 46, it('i', 'P'), 'end', size=20), text(*P(C, RO + 18, 12), 'P', 'start', size=19),
      text(C[0], C[1] + 6, '철심', 'middle', NOTE, 17), text(C[0], 302, '(a)', size=18)]
O, X, Y = (406, 156), 118, 104
xc0 = 34
up = [(O[0] + x, O[1] - Y * math.tanh((x + xc0) / 40)) for x in range(X, -X - 1, -4)]
lo = [(O[0] + x, O[1] - Y * math.tanh((x - xc0) / 40)) for x in range(-X, X + 1, 4)]
ini = [(O[0] + x, O[1] - Y * math.tanh(x / 64) ** 1.6 * math.tanh(X / 40) / math.tanh(X / 64) ** 1.6) for x in range(0, X + 1, 4)]
pt = lambda pts, k: pts[int(len(pts) * k)]
b += [line(O[0] - X - 22, O[1], O[0] + X + 22, O[1], INK, 1.5, 'ink'), line(O[0], O[1] + Y + 26, O[0], O[1] - Y - 26, INK, 1.5, 'ink'),
      text(O[0] + X + 26, O[1] + 7, it('B', '0'), 'start', size=21), text(O[0] - 8, O[1] - Y - 18, it('B', 'M'), 'end', size=21),
      poly(up, INK, 2.6), poly(lo, INK, 2.6), poly(ini, INK, 2, dash='6 4'),
      line(*pt(up, 0.30), *pt(up, 0.33), INK, 2.6, 'ink'), line(*pt(lo, 0.70), *pt(lo, 0.73), INK, 2.6, 'ink'),
      line(*pt(ini, 0.55), *pt(ini, 0.6), INK, 2, 'ink')]
pb, pd = up[0], lo[0]
pc = (O[0], O[1] - Y * math.tanh(xc0 / 40))
pe = (O[0], O[1] + Y * math.tanh(xc0 / 40))
b += [dot(*O, 4), text(O[0] + 8, O[1] + 20, it('a'), 'start', size=20),
      dot(*pb, 4), text(pb[0] + 8, pb[1] + 4, it('b'), 'start', size=20),
      dot(*pc, 4), text(pc[0] - 8, pc[1] - 6, it('c'), 'end', size=20),
      dot(*pd, 4), text(pd[0] - 8, pd[1] + 4, it('d'), 'end', size=20),
      dot(*pe, 4), text(pe[0] + 8, pe[1] + 18, it('e'), 'start', size=20),
      text(O[0], 302, '(b)', size=18)]
svg(OUT, 'f3_hysteresis', 580, 316, b)
