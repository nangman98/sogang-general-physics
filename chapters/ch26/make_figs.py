"""26장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch26/make_figs.py -> chapters/ch26/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 26.2.2, 26.3.3, 26.3.4, 26.4.1, 26.4.2를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def ellipse(cx, cy, rx, ry, fill=LIGHT, stroke=INK, w=1.5, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{w}"{d}/>'


def rod(x0, x1, yc, r):
    """옆에서 본 원기둥 도선. 왼쪽 끝 단면이 보인다."""
    return [f'<rect x="{x0}" y="{yc - r}" width="{x1 - x0}" height="{2 * r}" fill="{LIGHT}"/>',
            line(x0, yc - r, x1, yc - r, INK, 1.5), line(x0, yc + r, x1, yc + r, INK, 1.5),
            arc(x1, yc, r, -90, 90, INK, 1.5).replace(f'A{r},{r}', f'A{r * 0.35:.1f},{r}'),
            ellipse(x0, yc, r * 0.35, r)]


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


# 1. 유동 속력: 전기장 E 방향으로 유동 속력 v_d로 움직이는 양전하 운반자, 전류 밀도 J와 전류 i(교재 그림 26.2.2)
b = [*rod(60, 500, 130, 35), *dim(60, 76, 500, 76), text(280, 68, it('L'), size=19),
     line(225, 38, 335, 38, INK, 2, 'ink'), text(345, 44, it('i'), 'start', size=19)]
b += [charge(x, y, 11, 1) for x, y in ((112, 116), (168, 146), (226, 114), (290, 148), (350, 118), (412, 145), (462, 117))]
for y, c, m, lab in ((200, VEL, 'v', V('v', 'd')), (232, EFLD, 'e', V('E')), (264, CRIMSON, 'c', V('J'))):
    b += [line(230, y, 340, y, c, 2.5, m), text(220, y + 6, lab, 'end', c, 19)]
svg(OUT, 'f1_drift', 560, 285, b)

# 2. 저항과 비저항: 길이 L, 단면적 A인 도선 양 끝의 전위차 V와 전류 i(교재 그림 26.3.3), 구리의 비저항과 온도(교재 그림 26.3.4)
b = [*rod(50, 270, 125, 20), *dim(50, 88, 270, 88), text(160, 80, it('L'), size=19),
     line(6, 125, 40, 125, INK, 2, 'ink'), text(18, 115, it('i'), size=18),
     line(282, 125, 318, 125, INK, 2, 'ink'), text(304, 115, it('i'), size=18),
     line(36, 150, 46, 140, INK, 1), text(32, 166, it('A'), 'end', size=18),
     line(50, 176, 50, 192, INK, 1.2), line(270, 176, 270, 192, INK, 1.2), line(50, 184, 270, 184, INK, 1.2),
     text(160, 210, it('V'), size=19)]
O = (380, 250)
rho = lambda t: 0.03 + 0.95 * max(0.0, t - 0.06) ** 1.12
P = [(O[0] + 220 * k / 40, O[1] - 190 * rho(k / 40)) for k in range(41)]
t0 = 0.27
Q = (O[0] + 220 * t0, O[1] - 190 * rho(t0))
b += [*axes(O[0], O[1], 620, 40, it('T'), it('ρ')), poly(P, CRIMSON, 2.5),
      line(Q[0], O[1], Q[0], Q[1], GRAY, 1.2, dash='4 4'), line(O[0], Q[1], Q[0], Q[1], GRAY, 1.2, dash='4 4'), dot(*Q, 5, CRIMSON),
      text(Q[0], O[1] + 22, it('T', '0'), size=17), text(O[0] - 8, Q[1] + 6, it('ρ', '0'), 'end', size=17),
      text(160, 290, '(a)', size=16), text(500, 290, '(b)', size=16)]
svg(OUT, 'f2_resistance', 650, 300, b)

# 3. 옴의 법칙: 저항기와 pn 접합 다이오드의 i-V 그래프(교재 그림 26.4.1), 전기장이 없을 때와 있을 때 전자의 경로(교재 그림 26.4.2)
O = (150, 165)
D = [(190 + 42 * k / 20, O[1] - 115 * (k / 20) ** 2.5) for k in range(21)]
b = [line(30, O[1], 282, O[1], INK, 1.5, 'ink'), line(O[0], 285, O[0], 42, INK, 1.5, 'ink'),
     text(288, O[1] + 6, it('V'), 'start', size=19), text(O[0] - 8, 50, it('i'), 'end', size=19),
     line(70, 227, 235, 99, CRIMSON, 2.5), poly([(30, O[1])] + D, INK, 2.5),
     text(64, 252, '저항기', 'start', size=14, c=NOTE), text(240, 56, '다이오드', 'start', size=14, c=NOTE)]
pts = [(365, 280), (432, 190), (392, 128), (474, 150), (448, 80), (532, 112), (500, 52), (568, 82)]
drift = [(x + 9 * k, y) for k, (x, y) in enumerate(pts)]
b += [poly(pts, GRAY, 1.4, dash='5 4'), poly(drift, INK, 1.6),
      *[dot(x, y, 3.2, GRAY) for x, y in pts[1:-1]], *[dot(x, y, 3.2, INK) for x, y in drift[1:-1]],
      dot(*pts[0], 4.5), dot(*pts[-1], 4.5, GRAY), dot(*drift[-1], 4.5),
      text(pts[0][0] - 8, pts[0][1] + 18, 'A', 'end', size=17), text(pts[-1][0] + 12, pts[-1][1] + 6, 'B', 'start', size=17),
      text(drift[-1][0] + 4, drift[-1][1] - 12, 'B′', size=17),
      line(600, 292, 530, 292, EFLD, 2.5, 'e'), text(610, 298, V('E'), 'start', EFLD, 19),
      text(160, 315, '(a)', size=16), text(490, 315, '(b)', size=16)]
svg(OUT, 'f3_ohm', 660, 325, b)
