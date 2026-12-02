"""24장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch24/make_figs.py -> chapters/ch24/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 24.1.2, 24.2.2, 24.2.4, 24.3.1, 24.7.1, 24.7.2를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
pt = lambda c, r, a: (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


def circ(cx, cy, r, c=CRIMSON, w=1.8, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="none" stroke="{c}" stroke-width="{w}"{d}/>'


def rod(p0, p1, half=16):
    """양전하로 대전된 막대: 둥근 끝 막대와 그 위의 + 표시."""
    out = [f'<line x1="{p0[0]}" y1="{p0[1]}" x2="{p1[0]}" y2="{p1[1]}" stroke="{INK}" stroke-width="{2 * half + 3}" stroke-linecap="round"/>',
           f'<line x1="{p0[0]}" y1="{p0[1]}" x2="{p1[0]}" y2="{p1[1]}" stroke="{QPOS}" stroke-width="{2 * half}" stroke-linecap="round"/>']
    for k in range(7):
        t = k / 6
        out.append(text(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t + 6, '+', size=18, weight='700'))
    return ''.join(out)


# 1. 전기 퍼텐셜: (a) 양의 시험 전하 q0를 무한히 먼 곳에서 대전된 막대 근처 점 P로 가져온다. 이때 전기력의 일 W∞
#    (b) 막대가 P에 만드는 전기 퍼텐셜 V(교재 그림 24.1.2)
b = [text(6, 24, '(a)', 'start', size=16), text(316, 24, '(b)', 'start', size=16)]
for dx in (0, 310):
    b.append(rod((dx + 130, 300), (dx + 250, 160)))
P = (160, 150)
b += [line(44, 70, P[0] - 14, P[1] - 12, GRAY, 1.6, 'gray', dash='6 5'), text(36, 72, '∞', 'end', size=22),
      text(88, 124, it('W', '∞'), 'end', size=18), charge(*P, 11, 1), text(P[0] - 16, P[1] + 30, it('q', '0'), 'end', size=18),
      text(P[0] + 16, P[1] - 12, it('P'), 'start', size=18),
      dot(P[0] + 310, P[1], 5, CRIMSON), text(P[0] + 296, P[1] - 12, it('P'), 'end', size=18),
      text(P[0] + 296, P[1] + 22, it('V'), 'end', CRIMSON, 20)]
svg(OUT, 'f1_potential', 620, 330, b)

# 2. 등퍼텐셜면: (a) 균일한 전기장의 전기력선과 그에 수직인 등퍼텐셜면, 퍼텐셜 V_i인 면의 점 i에서 V_f인 면의 점 f까지 Δx
#    (b) 점전하의 지름 방향 전기력선과 중심이 같은 구면 등퍼텐셜면(교재 그림 24.2.2a, b와 24.2.4)
XI, XF, YL = 112, 212, 176
b = [text(6, 24, '(a)', 'start', size=16), text(316, 24, '(b)', 'start', size=16),
     *[line(30, y, 292, y, EFLD, 1.8, 'e') for y in (80, 128, 176, 224, 272)], text(292, 70, V('E'), 'end', EFLD, 20),
     *[line(x, 56, x, 292, CRIMSON, 1.8, dash='7 5') for x in (62, XI, 162, XF, 262)],
     text(XI, 46, it('V', 'i'), size=18, c=CRIMSON), text(XF, 46, it('V', 'f'), size=18, c=CRIMSON),
     dot(XI, YL, 5), dot(XF, YL, 5), text(XI - 8, YL - 10, it('i'), 'end', size=18), text(XF + 8, YL - 10, it('f'), 'start', size=18),
     *dim(XI, 314, XF, 314), line(XI, 296, XI, 322, GRAY, 1), line(XF, 296, XF, 322, GRAY, 1), text((XI + XF) / 2, 308, 'Δ' + it('x'), size=18)]
C = (468, 176)
b += [circ(*C, r, CRIMSON, 1.8, '7 5') for r in (52, 94, 136)]
for a in range(0, 360, 30):
    b += [line(*pt(C, 18, a), *pt(C, 146, a), EFLD, 1.6), line(*pt(C, 70, a), *pt(C, 76, a), EFLD, 1.6, 'e')]
b += [charge(*C, 14, 1), text(*pt(C, 112, 15), V('E'), size=20, c=EFLD)]
svg(OUT, 'f2_equipotential', 620, 336, b)

# 3. 점전하의 퍼텐셜: 양전하 q의 전기장 속 점 P(거리 R)에서 무한히 먼 곳으로 시험 전하 q0를 옮긴다. 거리 r인 곳의 E와 ds(교재 그림 24.3.1을 눕혀 그림)
Q, YA, XP, XQ = (72, 112), 112, 196, 306
b = [*[line(*pt(Q, 18, a), *pt(Q, 60, a), EFLD, 1.6, 'e') for a in range(30, 360, 30) if a != 270],
     line(Q[0] + 18, YA, 488, YA, GRAY, 1.4, 'gray'), text(494, YA + 8, '∞', 'start', size=22),
     charge(*Q, 14, 1), text(*pt(Q, 44, 105), it('q'), size=18),
     dot(XP, YA, 5), text(XP, YA - 14, it('P'), size=18),
     line(XQ + 13, YA - 10, XQ + 80, YA - 10, EFLD, 3, 'e'), text(XQ + 86, YA - 14, V('E'), 'start', EFLD, 20),
     line(XQ + 13, YA + 10, XQ + 52, YA + 10, INK, 2.4, 'ink'), text(XQ + 58, YA + 26, it('d') + V('s'), 'start', size=19),
     charge(XQ, YA, 11, 1), text(XQ, YA - 22, it('q', '0'), size=18),
     line(Q[0], YA + 20, Q[0], YA + 102, GRAY, 1, dash='3 3'), line(XP, YA + 10, XP, YA + 76, GRAY, 1, dash='3 3'),
     line(XQ, YA + 16, XQ, YA + 102, GRAY, 1, dash='3 3'),
     *dim(Q[0], YA + 70, XP, YA + 70), text((Q[0] + XP) / 2, YA + 64, it('R'), size=18),
     *dim(Q[0], YA + 96, XQ, YA + 96), text((Q[0] + XQ) / 2, YA + 90, it('r'), size=18)]
svg(OUT, 'f3_point', 520, 222, b)

# 4. 전하 계의 퍼텐셜 에너지: (a) 거리 r만큼 떨어져 고정된 두 전하(교재 그림 24.7.1)
#    (b) 세 전하의 계, 짝마다 거리 r12, r13, r23(교재 그림 24.7.2)
b = [text(6, 24, '(a)', 'start', size=16), text(256, 24, '(b)', 'start', size=16),
     charge(40, 170, 14, 1), charge(200, 170, 14, 1), text(40, 206, it('q', '1'), size=18), text(200, 206, it('q', '2'), size=18),
     *dim(40, 134, 200, 134), line(40, 124, 40, 150, GRAY, 1), line(200, 124, 200, 150, GRAY, 1), text(120, 126, it('r'), size=18)]
A1, A2, A3 = (318, 276), (448, 66), (578, 276)


def side(p, q, lab, off):
    """두 전하 사이 거리 치수선을 바깥쪽으로 off만큼 띄워 그린다."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    n = math.hypot(dx, dy)
    ux, uy = dx / n, dy / n
    nx, ny = uy * off, -ux * off
    s, e = (p[0] + ux * 20 + nx, p[1] + uy * 20 + ny), (q[0] - ux * 20 + nx, q[1] - uy * 20 + ny)
    m = ((p[0] + q[0]) / 2 + nx * 1.9, (p[1] + q[1]) / 2 + ny * 1.9 + 6)
    return [*dim(*s, *e), text(*m, lab, size=18)]


b += [*side(A1, A2, it('r', '12'), 16), *side(A2, A3, it('r', '23'), 16), *side(A3, A1, it('r', '13'), 16),
      line(*A1, *A2, GRAY, 1.2, dash='4 4'), line(*A2, *A3, GRAY, 1.2, dash='4 4'), line(*A1, *A3, GRAY, 1.2, dash='4 4'),
      charge(*A1, 14, 1), charge(*A2, 14, -1), charge(*A3, 14, 1),
      text(A1[0], A1[1] + 36, it('q', '1'), size=18), text(A2[0] + 22, A2[1] - 10, it('q', '2'), 'start', size=18),
      text(A3[0], A3[1] + 36, it('q', '3'), size=18)]
svg(OUT, 'f4_system', 620, 330, b)
