"""10장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch10/make_figs.py -> chapters/ch10/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 10.4.1, 11.8.1을 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'

# 4. 회전 관성: 같은 두 질량을 축 가까이(작은 I) 또는 멀리(큰 I) 둔 가벼운 막대, 같은 돌림힘(교재 그림 10.4.1 대신 입자 두 개)
b = []
for cx, r, cap in ((160, 40, f'작은 {it("I")}, 큰 {it("α")}'), (440, 100, f'큰 {it("I")}, 작은 {it("α")}')):
    Y = 120
    b += [line(cx, 76, cx, 200, GRAY, 1.2, dash='5 4'), line(cx - 120, Y, cx + 120, Y, INK, 4),
          circle(cx - r, Y, 13), circle(cx + r, Y, 13),
          line(cx, Y + 26, cx + r, Y + 26, INK, 1.2, 'ink'), text(cx + r / 2, Y + 46, it('r'), size=17),
          arc(cx, Y, 52, 50, 130, FORCE, 2.5, 'f'), text(cx, Y - 62, it('τ'), 'middle', FORCE, 19),
          text(cx, 225, cap, size=15)]
svg(OUT, 'f4_inertia', 600, 240, b)


# 5. 각운동량 보존: 회전의자에 앉아 아령을 든 학생, 팔을 폈을 때와 당겼을 때 같은 L(교재 그림 11.8.1)
def ell_arc(cx, cy, rx, ry, a0, a1, c, w=2.5):
    pts = [(cx + rx * math.cos(math.radians(a)), cy + ry * math.sin(math.radians(a))) for a in range(a0, a1 + 1, 5)]
    return (f'<path d="M{" L".join(f"{f1(x)},{f1(y)}" for x, y in pts)}" fill="none" stroke="{c}" '
            f'stroke-width="{w}" marker-end="url(#m-v)"/>')


b = []
for cx, out, sweep, cap in ((150, True, (200, 340), f'큰 {it("I")}, 작은 {it("ω")}'),
                            (450, False, (120, 400), f'작은 {it("I")}, 큰 {it("ω")}')):
    b += [line(cx, 64, cx, 284, GRAY, 1.2, dash='5 4'),
          line(cx, 72, cx, 22, CRIMSON, 3.5, 'c'), text(cx + 10, 38, V('L'), 'start', CRIMSON, 20),
          line(cx, 186, cx, 266, INK, 5), line(cx - 42, 268, cx + 42, 268, INK, 5),
          line(cx - 10, 184, cx - 14, 228, INK, 6), line(cx + 10, 184, cx + 14, 228, INK, 6),
          box(cx - 34, 176, 68, 9, GRAY), box(cx - 13, 108, 26, 70, LIGHT), circle(cx, 92, 14)]
    for sgn in (-1, 1):
        if out:
            b += [line(cx + sgn * 12, 116, cx + sgn * 100, 116, INK, 5), box(cx + sgn * 100 - 6, 103, 12, 26, GRAY)]
        else:
            b += [poly([(cx + sgn * 12, 116), (cx + sgn * 40, 140), (cx + sgn * 30, 124)], INK, 5),
                  box(cx + sgn * 30 - 6, 111, 12, 26, GRAY)]
    b += [ell_arc(cx, 240, 52, 13, *sweep, VEL), text(cx + 62, 252, it('ω'), 'start', VEL, 21),
          text(cx, 310, cap, size=17)]
svg(OUT, 'f4_conservation', 600, 325, b)
