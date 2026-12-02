"""22장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch22/make_figs.py -> chapters/ch22/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 22.2.1, 22.3.2, 22.6.4, 22.7.2를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
PLATE = '#bdbdbd'


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


pt = lambda c, r, a: (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))

# 1. 점전하의 전기장: (a) 양전하 둘레 여러 점의 전기장 벡터는 곧장 바깥, (b) 음전하는 곧장 안쪽. 가까울수록 길다(교재 그림 22.2.1, 음전하 쪽을 덧붙임)
R1, R2, L1, L2 = 66, 126, 44, 20
b = [text(6, 24, '(a)', 'start', size=16), text(306, 24, '(b)', 'start', size=16)]
for C, s in (((150, 164), 1), ((450, 164), -1)):
    b += [*dim(*C, *pt(C, R1, -67.5)), text(*pt(C, R1 + 16, -67.5), it('r'), size=18)]
    for a in range(0, 360, 45):
        for r, L in ((R1, L1), (R2, L2)):
            t0, t1 = pt(C, r, a), pt(C, r + s * L, a)
            b += [line(*t0, *t1, EFLD, 2.4, 'e'), dot(*t0, 3)]
    b += [charge(*C, 15, s), text(*pt(C, 96, 24), V('E'), 'start', EFLD, 20), text(*pt(C, 46, 116), it('q'), size=18)]
svg(OUT, 'f1_point', 600, 328, b)

# 2. 쌍극자의 전기장: 쌍극자 축(z) 위 −q와 +q(거리 d), 중심에서 z인 점 P의 E(+)와 E(−), 거리 r(+), r(−), 쌍극자 모멘트 p(교재 그림 22.3.2를 눕혀 그림)
Y, XM, XP, XC, XPt = 122, 120, 200, 160, 440
b = [line(24, Y, 574, Y, GRAY, 1.3, 'gray'), text(572, Y + 26, it('z'), size=18),
     line(XC, Y + 18, XC, Y + 62, GRAY, 1, dash='3 3'),
     line(XM, Y + 18, XM, Y + 154, GRAY, 1, dash='3 3'), line(XP, Y + 18, XP, Y + 122, GRAY, 1, dash='3 3'),
     line(XPt, Y + 10, XPt, Y + 154, GRAY, 1, dash='3 3'), line(XC, Y + 60, XC, Y + 90, GRAY, 1, dash='3 3'),
     line(XPt, Y, XPt + 112, Y, EFLD, 3.2, 'e'), line(XPt, Y, XPt - 64, Y, EFLD, 3.2, 'e'), dot(XPt, Y, 5),
     text(XPt, Y - 16, it('P'), size=18), text(XPt + 70, Y - 14, V('E', '(+)'), size=19, c=EFLD),
     text(XPt - 40, Y + 30, V('E', '(−)'), size=19, c=EFLD),
     charge(XM, Y, 14, -1), charge(XP, Y, 14, 1), dot(XC, Y, 3),
     text(XM, Y - 24, '−' + it('q'), size=18), text(XP, Y - 24, '+' + it('q'), size=18),
     line(XM + 6, Y - 76, XP - 6, Y - 76, CRIMSON, 3.2, 'c'), text(XP + 8, Y - 70, V('p'), 'start', CRIMSON, 20),
     *dim(XM, Y + 52, XP, Y + 52), text(XC, Y + 44, it('d'), size=17),
     *dim(XC, Y + 84, XPt, Y + 84), text((XC + XPt) / 2, Y + 76, it('z'), size=17),
     *dim(XP, Y + 116, XPt, Y + 116), text((XP + XPt) / 2, Y + 108, it('r', '(+)'), size=17),
     *dim(XM, Y + 148, XPt, Y + 148), text((XM + XPt) / 2, Y + 140, it('r', '(−)'), size=17)]
svg(OUT, 'f2_dipole', 590, 288, b)

# 3. 전기장 속의 점전하: 잉크젯 프린터의 두 판 사이 아래 방향 균일 전기장 E 속에서 위로 휘는 음전하 방울(질량 m, 전하 크기 Q)(교재 그림 22.6.4)
X0, XL, YT, YB, Y0 = 120, 430, 60, 236, 150
k = 50 / (XL - X0) ** 2
path = [(x, Y0 - k * (x - X0) ** 2) for x in range(X0, XL + 1, 5)]
slope = -2 * k * (XL - X0)
path += [(XL + 100, path[-1][1] + slope * 100)]
xd = 330
b = [box(X0, YT - 12, XL - X0, 12, PLATE), box(X0, YB, XL - X0, 12, PLATE),
     line(30, Y0, 560, Y0, INK, 1.3, 'ink'), text(560, Y0 + 26, it('x'), size=18),
     line(X0, 290, X0, 18, INK, 1.3, 'ink'), text(X0 - 12, 24, it('y'), 'end', size=18), text(X0 - 8, Y0 + 22, '0', 'end', size=16),
     *[line(x, 172, x, 222, EFLD, 2.6, 'e') for x in (200, 290, 380)], text(302, 210, V('E'), 'start', EFLD, 20),
     line(38, Y0 - 22, 92, Y0 - 22, VEL, 3, 'v'), text(66, Y0 - 32, it('v', 'x'), size=18, c=VEL),
     poly([(X0 - 70, Y0)] + path, INK, 1.8, dash='6 4'),
     charge(xd, Y0 - k * (xd - X0) ** 2, 12, -1), text(xd - 4, Y0 - k * (xd - X0) ** 2 - 22, f'{it("m")}, {it("Q")}', 'end', size=18),
     *dim(X0, 268, XL, 268), line(XL, YB + 14, XL, 276, GRAY, 1), text((X0 + XL) / 2, 290, it('L'), size=18)]
svg(OUT, 'f3_inkjet', 580, 300, b)

# 4. 전기장 속의 쌍극자: 균일한 전기장 E 속 강체 쌍극자(+q, −q, 거리 d), 두 끝의 힘 F와 −F, E와 각 θ인 쌍극자 모멘트 p(교재 그림 22.7.2a)
C, TH, HL = (280, 175), 35, 92
pos, neg = pt(C, HL, TH), pt(C, HL, TH + 180)
nrm = pt((0, 0), 30, TH + 90)
b = [*[line(30, y, 540, y, EFLD, 1.6, 'e') for y in (50, 100, 150, 200, 250, 300)], text(538, 90, V('E'), 'end', EFLD, 20),
     line(*neg, *pos, INK, 2), line(*C, C[0] + 74, C[1], GRAY, 1.2, dash='4 4'), arc(*C, 46, 0, TH, INK, 1.3),
     text(*pt(C, 60, TH / 2 - 4), it('θ'), size=18),
     line(*C, *pt(C, 62, TH), CRIMSON, 3.6, 'c'), text(*pt(C, 48, TH + 32), V('p'), size=20, c=CRIMSON), dot(*C, 4),
     line(pos[0] + 16, pos[1], pos[0] + 86, pos[1], FORCE, 3.4, 'f'), text(pos[0] + 94, pos[1] + 7, V('F'), 'start', FORCE, 20),
     line(neg[0] - 16, neg[1], neg[0] - 86, neg[1], FORCE, 3.4, 'f'), text(neg[0] - 94, neg[1] + 7, '−' + V('F'), 'end', FORCE, 20),
     charge(*pos, 14, 1), charge(*neg, 14, -1),
     text(pos[0] + 4, pos[1] - 34, '+' + it('q'), size=18), text(neg[0], neg[1] + 46, '−' + it('q'), size=18),
     *dim(neg[0] + nrm[0], neg[1] + nrm[1], pos[0] + nrm[0], pos[1] + nrm[1]),
     text(C[0] + nrm[0] * 1.6 - 4, C[1] + nrm[1] * 1.6, it('d'), size=18)]
svg(OUT, 'f4_torque', 560, 330, b)
