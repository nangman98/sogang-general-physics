"""25장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch25/make_figs.py -> chapters/ch25/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 25.1.3, 25.3.1, 25.3.2, 25.5.2를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def bat(x, y):
    """세로로 놓은 전지 기호. 위가 + 극(긴 선), 아래가 − 극(짧고 굵은 선). 도선은 (x, y-6), (x, y+6)에 잇는다."""
    return [line(x - 18, y - 6, x + 18, y - 6, INK, 2), line(x - 9, y + 6, x + 9, y + 6, INK, 5),
            text(x - 22, y - 10, '+', 'end', size=15)]


def cap(x, y, w=36):
    """세로 도선 위의 축전기 기호. 도선은 (x, y-6), (x, y+6)에 잇는다."""
    return [line(x - w / 2, y - 6, x + w / 2, y - 6, INK, 3), line(x - w / 2, y + 6, x + w / 2, y + 6, INK, 3)]


def wire(*pts):
    return poly(pts, INK, 1.8)


def curve(d, c, w=1.6, m=None):
    mk = f' marker-end="url(#m-{m})"' if m else ''
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}"{mk}/>'


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


# 1. 전기용량: 넓이 A인 두 극판을 거리 d만큼 띄운 평행판 축전기와 그 옆모습의 전기력선(교재 그림 25.1.3)
top = [(40, 95), (220, 95), (270, 135), (90, 135)]
low = [(x, y + 75) for x, y in top]
b = []
for P in (low, top):
    b += [poly(P + [P[0]], INK, 1.5, fill=LIGHT),
          poly([P[3], P[2], (P[2][0], P[2][1] + 6), (P[3][0], P[3][1] + 6), P[3]], INK, 1.2, fill=LIGHT),
          poly([P[1], P[2], (P[2][0], P[2][1] + 6), (P[1][0], P[1][1] + 6), P[1]], INK, 1.2, fill=LIGHT)]
b += [text(150, 121, it('A'), size=19),
      text(282, 125, '+' + it('q'), 'start', size=18), text(282, 200, '−' + it('q'), 'start', size=18),
      line(40, 95, 20, 95, GRAY, 1, dash='3 3'), line(40, 170, 20, 170, GRAY, 1, dash='3 3'),
      *dim(26, 95, 26, 170), text(16, 138, it('d'), 'end', size=19)]
X0, X1, YT, YB = 380, 580, 95, 205
b += [box(X0, YT, X1 - X0, 8), box(X0, YB, X1 - X0, 8)]
b += [text(x, YT + 22, '+', size=15) for x in range(X0 + 12, X1, 24)]
b += [text(x, YB - 7, '−', size=15) for x in range(X0 + 12, X1, 24)]
b += [line(x, YT + 12, x, YB - 14, EFLD, 1.6, 'e') for x in range(X0 + 24, X1 - 10, 24)]
b += [curve(f'M{X0 + 2},{YT + 8} C{X0 - 34},{YT + 30} {X0 - 34},{YB - 22} {X0 + 2},{YB - 1}', EFLD, 1.6, 'e'),
      curve(f'M{X1 - 2},{YT + 8} C{X1 + 34},{YT + 30} {X1 + 34},{YB - 22} {X1 - 2},{YB - 1}', EFLD, 1.6, 'e'),
      text(X1 + 34, (YT + YB) / 2 + 6, V('E'), 'start', EFLD, 19),
      text(X1, YT - 10, '+' + it('q'), 'end', size=18), text(X1, YB + 34, '−' + it('q'), 'end', size=18),
      text(150, 262, '(a)', size=16), text(480, 262, '(b)', size=16)]
svg(OUT, 'f1_capacitor', 650, 275, b)

# 2. 축전기 연결: 전지 B에 병렬로 이은 축전기 셋과 직렬로 이은 축전기 셋(교재 그림 25.3.1a, 25.3.2a)
b = [*bat(45, 150), wire((45, 144), (45, 60), (285, 60)), wire((45, 156), (45, 240), (285, 240)),
     text(70, 156, it('V'), 'start', size=19)]
for j, x in enumerate((125, 205, 285), 1):
    b += [wire((x, 60), (x, 144)), *cap(x, 150), wire((x, 156), (x, 240)), text(x + 24, 157, it('C', str(j)), 'start', size=18)]
b += [dot(x, y, 3.5) for x in (125, 205) for y in (60, 240)]
XS = 545
b += [*bat(385, 150), wire((385, 144), (385, 40), (XS, 40), (XS, 84)), wire((385, 156), (385, 260), (XS, 260), (XS, 216)),
      text(410, 156, it('V'), 'start', size=19)]
for j, y in enumerate((90, 150, 210), 1):
    b += [*cap(XS, y), text(XS + 24, y + 7, it('C', str(j)), 'start', size=18),
          text(XS - 22, y - 10, '+' + it('q'), 'end', size=16), text(XS - 22, y + 24, '−' + it('q'), 'end', size=16)]
b += [wire((XS, 96), (XS, 144)), wire((XS, 156), (XS, 204)),
      text(165, 285, '(a)', size=16), text(465, 285, '(b)', size=16)]
svg(OUT, 'f2_combination', 620, 300, b)


# 3. 유전체: 전지에 이은 채 유전체를 넣은 축전기와 전지를 뗀 채 유전체를 넣고 전위차를 재는 축전기(교재 그림 25.5.2)
def filled(cx, signs):
    out = [box(cx - 52, 101, 104, 58), text(cx, 138, it('κ'), size=20),
           line(cx - 60, 95, cx + 60, 95, INK, 3), line(cx - 60, 165, cx + 60, 165, INK, 3)]
    out += [text(cx + dx, 88, '+', size=14) for dx in signs]
    out += [text(cx + dx, 184, '−', size=14) for dx in signs]
    return out


b = [*filled(110, (-54, -42, -30, -18, 18, 30, 42, 54)), wire((110, 95), (110, 50), (230, 50), (230, 124)), *bat(230, 130),
     wire((230, 136), (230, 210), (110, 210), (110, 165)), text(252, 135, 'B', 'start', size=17),
     text(150, 245, it('V') + ' 일정', size=15, c=NOTE), text(150, 270, '(a)', size=16)]
b += [*filled(380, (-48, -24, 24, 48)), wire((380, 95), (380, 50), (500, 50), (500, 102)),
      wire((500, 158), (500, 210), (380, 210), (380, 165)), circle(500, 130, 28, LIGHT),
      arc(500, 140, 18, 150, 30, INK, 1.2), line(500, 140, 511, 121, INK, 1.8), dot(500, 140, 3),
      text(536, 136, it('V'), 'start', size=19),
      text(420, 245, it('q') + ' 일정', size=15, c=NOTE), text(420, 270, '(b)', size=16)]
svg(OUT, 'f3_dielectric', 570, 285, b)
