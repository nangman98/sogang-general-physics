"""29장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch29/make_figs.py -> chapters/ch29/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 29.1.2, 29.2.1, 29.3.1(29.3.2의 부호 표시 포함), 29.4.4를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def cur_out(cx, cy, r=11):
    """종이 면에서 나오는 전류(⊙)."""
    return circle(cx, cy, r, '#ffffff', INK, 1.6) + dot(cx, cy, r * 0.28)


def cur_in(cx, cy, r=11):
    """종이 면으로 들어가는 전류(⊗)."""
    k = r * 0.55
    return (circle(cx, cy, r, '#ffffff', INK, 1.6) + line(cx - k, cy - k, cx + k, cy + k, INK, 1.6)
            + line(cx - k, cy + k, cx + k, cy - k, INK, 1.6))


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


# 1. 긴 직선 도선의 자기장: 종이 면으로 들어가는 전류 둘레의 동심원 자기장선과 두 점의 자기장 벡터(교재 그림 29.1.2)
C = (230, 205)
RS = (42, 78, 124, 180)
b = []
for r in RS:
    b += [f'<circle cx="{C[0]}" cy="{C[1]}" r="{r}" fill="none" stroke="{BFLD}" stroke-width="1.8"/>']
    for a in (110, 290):
        b += [arc(*C, r, a, a - 14, BFLD, 1.8, 'b')]
P1, P2 = (C[0] + RS[1], C[1]), (C[0] + RS[3], C[1])
b += [line(C[0] + 14, C[1], P2[0], C[1], GRAY, 1.2, dash='4 4'),
      text(C[0] + 152, C[1] - 10, it('R'), size=19),
      cur_in(*C, 14), text(C[0] - 20, C[1] + 30, it('i'), size=19),
      dot(*P1, 4.5), line(*P1, P1[0], P1[1] + 72, BFLD, 3, 'b'), text(P1[0] + 10, P1[1] + 62, V('B'), 'start', size=19),
      dot(*P2, 4.5), line(*P2, P2[0], P2[1] + 31, BFLD, 3, 'b'), text(P2[0] + 10, P2[1] + 30, V('B'), 'start', size=19)]
svg(OUT, 'f1_wire', 440, 410, b)

# 2. 평행한 두 전류 사이의 힘: 같은 방향 전류 i_a, i_b가 흐르는 도선 a, b, 도선 b 자리의 자기장 B_a와 힘 F_ba(교재 그림 29.2.1)
U = (math.cos(math.radians(22)), -math.sin(math.radians(22)))
O = (70, 112)                          # 도선 a에서 도선 b로 가는 변위(화면 위 모습)
A0, B0, LEN = (24, 196), (24 + O[0], 196 + O[1]), 470
along = lambda p, s: (p[0] + s * U[0], p[1] + s * U[1])
A1, B1 = along(A0, LEN), along(B0, LEN)
S = 250
Pb = along(B0, S)
on = math.hypot(*O)
Fe = (Pb[0] - 74 * O[0] / on, Pb[1] - 74 * O[1] / on)
La, Lb = along(B0, S - 62), along(B0, S + 62)
ta, tb = along(A0, 70), along(B0, 70)
da, db = along(A0, 430), along(B0, 430)
b = [line(*A0, *A1, INK, 3), line(*B0, *B1, INK, 3),
     line(*ta, *along(ta, 34), INK, 2.4, 'ink'), text(ta[0] - 8, ta[1] + 26, it('i', 'a'), size=19),
     line(*tb, *along(tb, 34), INK, 2.4, 'ink'), text(tb[0] - 8, tb[1] + 26, it('i', 'b'), size=19),
     text(A1[0] - 2, A1[1] + 24, it('a'), size=19), text(B1[0] - 2, B1[1] + 24, it('b'), size=19),
     *dim(da[0] + 6, da[1] + 6, db[0] - 6, db[1] - 6), text((da[0] + db[0]) / 2 + 16, (da[1] + db[1]) / 2 + 2, it('d'), 'start', size=19),
     line(*La, *Lb, CRIMSON, 5), text(Lb[0] + 6, Lb[1] + 26, it('L'), 'start', CRIMSON, 19),
     dot(*Pb, 4.5),
     line(*Pb, Pb[0], Pb[1] + 78, BFLD, 3, 'b'), text(Pb[0] + 10, Pb[1] + 72, V('B', 'a'), 'start', size=19),
     line(*Pb, *Fe, FORCE, 3.5, 'f'), text(Fe[0] - 10, Fe[1] + 4, V('F', 'ba'), 'end', size=19)]
svg(OUT, 'f2_parallel', 540, 330, b)

# 3. 앙페르 법칙: 전류 i1(⊙), i2(⊗)를 둘러싸고 i3(⊙)은 둘러싸지 않는 앙페르 고리, 적분 방향, 고리 위 ds와 B의 각 θ(교재 그림 29.3.1, 29.3.2)
LC = (240, 200)
rad = lambda t: 150 + 22 * math.cos(2 * t) + 16 * math.sin(3 * t + 0.6)
pt = lambda t: (LC[0] + rad(t) * math.cos(t), LC[1] - 0.78 * rad(t) * math.sin(t))
N = 240
loop = [pt(2 * math.pi * k / N) for k in range(N + 1)]
b = [poly(loop, CRIMSON, 2.5)]
for t in (1.9, 3.4, 5.0):
    p0, p1 = pt(t), pt(t + 0.06)
    b += [line(*p0, *p1, CRIMSON, 2.5, 'c')]
b += [text(LC[0] - 112, LC[1] - 136, '앙페르 고리', 'end', NOTE, 15), line(LC[0] - 108, LC[1] - 140, pt(2.35)[0] + 4, pt(2.35)[1] + 2, GRAY, 1)]
I1, I2, I3 = (288, 130), (175, 242), (36, 210)
b += [cur_out(*I1), text(I1[0] + 18, I1[1] + 6, '+' + it('i', '1'), 'start', size=19),
      cur_in(*I2), text(I2[0] + 18, I2[1] + 6, '−' + it('i', '2'), 'start', size=19),
      cur_out(*I3), text(I3[0], I3[1] + 32, it('i', '3'), size=19)]
t0 = -0.05
P = pt(t0)
q = pt(t0 + 0.01)
tx, ty = q[0] - P[0], q[1] - P[1]
tn = math.hypot(tx, ty)
tx, ty = tx / tn, ty / tn
ang = math.degrees(math.atan2(-ty, tx))
th = ang - 42
Bv = (P[0] + 78 * math.cos(math.radians(th)), P[1] - 78 * math.sin(math.radians(th)))
b += [line(P[0] - 40 * tx, P[1] - 40 * ty, P[0] + 70 * tx, P[1] + 70 * ty, GRAY, 1.2, dash='4 4'),
      line(*P, P[0] + 46 * tx, P[1] + 46 * ty, INK, 2.6, 'ink'), text(P[0] - 12, P[1] - 24, it('d') + V('s'), 'end', size=18),
      line(*P, *Bv, BFLD, 3, 'b'), text(Bv[0] + 8, Bv[1] + 6, V('B'), 'start', size=19),
      arc(*P, 30, th, ang, INK, 1.2), text(P[0] + 40 * math.cos(math.radians((th + ang) / 2)) + 4, P[1] - 40 * math.sin(math.radians((th + ang) / 2)) + 6, it('θ'), 'start', size=17),
      dot(*P, 4)]
svg(OUT, 'f3_ampere', 520, 370, b)

# 4. 솔레노이드: 이상적인 솔레노이드 한 토막의 단면. 위 줄은 나오는 전류, 아래 줄은 들어가는 전류, 안쪽의 균일한 자기장, 직사각형 앙페르 고리 abcda(교재 그림 29.4.4)
YT, YB, X0, X1 = 92, 232, 56, 504
xs = [X0 + 12 + 25.6 * k for k in range(18)]
b = []
for y in (128, 162, 196):
    b += [line(X0 - 14, y, X1 + 14, y, BFLD, 1.8)]
    for x in (100, 300, 470):
        b += [line(x, y, x + 12, y, BFLD, 1.8, 'b')]
b += [cur_out(x, YT, 9) for x in xs] + [cur_in(x, YB, 9) for x in xs]
XA, XB, YC, YAB = 170, 380, 48, 162
for (x1, y1), (x2, y2) in (((XA, YAB), (XB, YAB)), ((XB, YAB), (XB, YC)), ((XB, YC), (XA, YC)), ((XA, YC), (XA, YAB))):
    b += [line(x1, y1, x2, y2, CRIMSON, 2.5)]
    b += [line(x1 + 0.45 * (x2 - x1), y1 + 0.45 * (y2 - y1), x1 + 0.55 * (x2 - x1), y1 + 0.55 * (y2 - y1), CRIMSON, 2.5, 'c')]
b += [text(XA - 6, YAB + 22, it('a'), 'end', size=19), text(XB + 6, YAB + 22, it('b'), 'start', size=19),
      text(XB + 8, YC - 4, it('c'), 'start', size=19), text(XA - 8, YC - 4, it('d'), 'end', size=19),
      *dim(XA, 22, XB, 22), text((XA + XB) / 2, 16, it('h'), size=19),
      line(XA, 26, XA, YC - 4, GRAY, 1, dash='3 3'), line(XB, 26, XB, YC - 4, GRAY, 1, dash='3 3'),
      text(X0 - 20, 134, V('B'), 'end', size=19), text(xs[-1] + 4, YT - 18, it('i'), 'start', size=19)]
svg(OUT, 'f4_solenoid', 540, 260, b)
