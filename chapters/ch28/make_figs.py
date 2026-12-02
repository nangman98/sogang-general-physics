"""28장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch28/make_figs.py -> chapters/ch28/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 28.1.2, 28.4.1, 28.6.2, 28.6.3, 28.7.2를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
XS, YS = (1.0, 0.0), (0.35, -0.65)  # 비스듬히 본 평면의 두 축(화면 방향). YS는 종이 안쪽으로 들어가는 방향이다.


def pj(o, a, b, s=1.0):
    """평면 위 점 o + s(a XS + b YS)의 화면 좌표."""
    return (o[0] + s * (a * XS[0] + b * YS[0]), o[1] + s * (a * XS[1] + b * YS[1]))


def plane(o, s):
    return poly([pj(o, a, b, s) for a, b in ((-0.3, -0.3), (1.25, -0.3), (1.25, 1.1), (-0.3, 1.1), (-0.3, -0.3))], LIGHT, 1, fill=LIGHT, op=0.35)


def inplane_arc(o, r, a0, a1, c=INK, w=1.3):
    """평면 위에서 XS로부터 각 a0°에서 a1°까지의 호."""
    return poly([pj(o, math.cos(math.radians(t)), math.sin(math.radians(t)), r) for t in range(a0, a1 + 1, 3)], c, w)


def seg_dist(p, a, b):
    ax, ay, bx, by = *a, *b
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy)


def field_marks(xs, ys, keep, mark):
    """자기장 표시(× 또는 점)를 격자에 놓는다. keep(p)가 거짓인 자리는 비운다."""
    out = []
    for x in xs:
        for y in ys:
            if keep((x, y)):
                out.append(text(x, y + 6, '×', c=BFLD, size=18) if mark == 'x' else dot(x, y, 3.2, BFLD))
    return out


# 1. 자기력: 양전하와 음전하가 속도 v로 자기장 B 속을 지날 때의 자기력 F_B와 v × B(교재 그림 28.1.2d, e)
PHI = 60
b = []
for o, sign in (((90, 185), 1), ((380, 185), -1)):
    Bt = pj(o, math.cos(math.radians(PHI)), math.sin(math.radians(PHI)), 125)
    vt = pj(o, 1, 0, 115)
    b += [plane(o, 125), line(*o, *vt, VEL, 3, 'v'), text(vt[0] + 6, vt[1] + 22, V('v'), 'start', VEL, 20),
          line(*o, *Bt, BFLD, 3, 'b'), text(Bt[0] + 8, Bt[1] + 4, V('B'), 'start', BFLD, 20),
          inplane_arc(o, 38, 0, PHI), text(*pj(o, math.cos(math.radians(PHI / 2)), math.sin(math.radians(PHI / 2)), 54), it('ϕ'), size=18)]
    if sign > 0:
        b += [line(o[0], o[1], o[0], o[1] - 115, FORCE, 3, 'f'), text(o[0] - 10, o[1] - 100, V('F', 'B'), 'end', FORCE, 20)]
    else:
        b += [line(o[0], o[1], o[0], o[1] - 105, GRAY, 1.6, 'gray', dash='5 4'),
              text(o[0] - 10, o[1] - 92, V('v') + ' × ' + V('B'), 'end', GRAY, 18),
              line(o[0], o[1], o[0], o[1] + 100, FORCE, 3, 'f'), text(o[0] - 10, o[1] + 92, V('F', 'B'), 'end', FORCE, 20)]
    b.append(charge(*o, 13, sign))
b += [text(150, 312, '(a)', size=16), text(440, 312, '(b)', size=16)]
svg(OUT, 'f1_force', 600, 325, b)

# 2. 원운동: 종이 안쪽으로 향하는 균일한 자기장 B 속에서 원을 그리는 양전하, 속도 v와 중심을 향한 자기력 F_B(교재 그림 28.4.1)
C, R, TH = (230, 180), 115, 40
P = (C[0] + R * math.cos(math.radians(TH)), C[1] - R * math.sin(math.radians(TH)))
vt = (P[0] - 85 * math.sin(math.radians(TH)), P[1] - 85 * math.cos(math.radians(TH)))
ft = (P[0] + 72 * (C[0] - P[0]) / R, P[1] + 72 * (C[1] - P[1]) / R)
rt = (C[0] + R * math.cos(math.radians(215)), C[1] - R * math.sin(math.radians(215)))
segs = [(P, vt), (P, ft), (C, rt)]
spots = [P, C, (vt[0] - 8, vt[1] - 8), (ft[0] - 6, ft[1] + 16), (180, 228), (452, 40)]
keep = lambda p: (abs(math.hypot(p[0] - C[0], p[1] - C[1]) - R) > 15 and min(seg_dist(p, *s) for s in segs) > 16
                  and min(math.hypot(p[0] - q[0], p[1] - q[1]) for q in spots) > 24)
b = [*field_marks(range(40, 470, 44), range(30, 360, 44), keep, 'x'),
     circle(*C, R, 'none', INK, 1.6), arc(*C, R, 250, 285, INK, 1.6, 'ink'), dot(*C, 4),
     line(*C, *rt, GRAY, 1.5), text((C[0] + rt[0]) / 2 + 2, (C[1] + rt[1]) / 2 - 10, it('r'), size=19),
     line(*P, *vt, VEL, 3, 'v'), text(vt[0] - 10, vt[1] + 4, V('v'), 'end', VEL, 20),
     line(*P, *ft, FORCE, 3, 'f'), text(ft[0] - 6, ft[1] + 22, V('F', 'B'), 'middle', FORCE, 20),
     charge(*P, 13, 1), text(462, 46, V('B'), 'end', BFLD, 20)]
svg(OUT, 'f2_circular', 480, 360, b)

# 3. 도선이 받는 자기력: 종이 밖으로 향하는 자기장 속 위로 전류가 흐르는 도선과 오른쪽으로 받는 힘(교재 그림 28.6.2),
#    자기장 B와 각 ϕ를 이루는 도선의 길이 벡터 L과 L, B에 수직인 힘 F_B(교재 그림 28.6.3)
W0, W1 = 104, 128
keep = lambda p: (p[0] < W0 - 12 or p[0] > W1 + 12) and seg_dist(p, (W1, 160), (215, 160)) > 18 and math.hypot(p[0] - 175, p[1] - 132) > 26 \
    and math.hypot(p[0] - 232, p[1] - 36) > 26
b = [*field_marks(range(30, 260, 36), range(30, 300, 36), keep, 'dot'),
     f'<rect x="{W0}" y="20" width="{W1 - W0}" height="280" fill="{LIGHT}" stroke="{INK}" stroke-width="1.2"/>',
     line(116, 225, 116, 95, INK, 2.5, 'ink'), text(116, 252, it('i'), size=19),
     line(W1, 160, 215, 160, FORCE, 3, 'f'), text(175, 142, V('F', 'B'), size=20), text(240, 42, V('B'), 'start', BFLD, 20)]
O = (420, 175)
Ld = pj((0, 0), math.cos(math.radians(60)), -math.sin(math.radians(60)), 1)
Ln = math.hypot(*Ld)
Ld = (Ld[0] / Ln, Ld[1] / Ln)
b += [line(O[0] - 120 * Ld[0], O[1] - 120 * Ld[1], O[0] + 150 * Ld[0], O[1] + 150 * Ld[1], LIGHT, 10),
      line(O[0] - 120 * Ld[0], O[1] - 120 * Ld[1], O[0] + 150 * Ld[0], O[1] + 150 * Ld[1], INK, 1),
      line(*O, O[0] + 165, O[1], BFLD, 3, 'b'), text(O[0] + 172, O[1] + 6, V('B'), 'start', BFLD, 20),
      line(*O, O[0] + 95 * Ld[0], O[1] + 95 * Ld[1], INK, 3, 'ink'), text(O[0] + 95 * Ld[0] - 12, O[1] + 95 * Ld[1] + 8, V('L'), 'end', size=20),
      line(*O, O[0], O[1] - 125, FORCE, 3, 'f'), text(O[0] + 10, O[1] - 108, V('F', 'B'), 'start', FORCE, 20)]
pl = (-Ld[1] * 18, Ld[0] * 18)  # 도선 왼쪽으로 띄운 거리
b += [line(O[0] - 112 * Ld[0] + pl[0], O[1] - 112 * Ld[1] + pl[1], O[0] - 62 * Ld[0] + pl[0], O[1] - 62 * Ld[1] + pl[1], INK, 1.6, 'ink'),
      text(O[0] - 87 * Ld[0] + 2.1 * pl[0], O[1] - 87 * Ld[1] + 2.1 * pl[1] + 6, it('i'), size=19)]
a_end = math.degrees(math.atan2(-Ld[1], Ld[0]))
b += [arc(*O, 40, a_end, 0), text(O[0] + 52, O[1] + 30, it('ϕ'), size=19),
      text(116, 322, '(a)', size=16), text(440, 322, '(b)', size=16)]
svg(OUT, 'f3_wire', 620, 335, b)

# 4. 자기 쌍극자 모멘트: 변 2 쪽에서 본 전류 고리, 변 1과 3이 받는 힘과 쌍극자 모멘트 μ, μ와 B 사이 각 θ(교재 그림 28.7.2c)
C, H, TH = (220, 170), 88, 35
u = (-math.sin(math.radians(TH)), -math.cos(math.radians(TH)))
T, Bt = (C[0] + H * u[0], C[1] + H * u[1]), (C[0] - H * u[0], C[1] - H * u[1])
n = (math.cos(math.radians(TH)), -math.sin(math.radians(TH)))
mt = (C[0] + 115 * n[0], C[1] + 115 * n[1])
b = [line(30, y, 430, y, BFLD, 1.4, 'b') for y in (45, 110, 235, 300)]
b += [line(*C, C[0] + 120, C[1], GRAY, 1.2, dash='4 4'), text(440, 116, V('B'), 'start', BFLD, 20),
      line(*T, *Bt, INK, 5), arc(*C, 52, 0, TH), text(C[0] + 70, C[1] - 14, it('θ'), size=19),
      line(*C, *mt, CRIMSON, 3.5, 'c'), text(mt[0] + 8, mt[1] - 4, V('μ'), 'start', CRIMSON, 21),
      line(*T, T[0], T[1] - 80, FORCE, 3, 'f'), text(T[0] + 10, T[1] - 66, V('F', '1'), 'start', FORCE, 20),
      line(*Bt, Bt[0], Bt[1] + 80, FORCE, 3, 'f'), text(Bt[0] + 10, Bt[1] + 74, V('F', '3'), 'start', FORCE, 20),
      circle(*T, 10, LIGHT, INK, 1.5), dot(*T, 3), circle(*Bt, 10, LIGHT, INK, 1.5),
      line(Bt[0] - 6, Bt[1] - 6, Bt[0] + 6, Bt[1] + 6, INK, 1.5), line(Bt[0] - 6, Bt[1] + 6, Bt[0] + 6, Bt[1] - 6, INK, 1.5),
      text(T[0] - 16, T[1] + 6, '변 1', 'end', size=14, c=NOTE), text(Bt[0] - 16, Bt[1] + 6, '변 3', 'end', size=14, c=NOTE),
      dot(*C, 3.5)]
svg(OUT, 'f4_dipole', 480, 340, b)
