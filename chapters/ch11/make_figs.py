"""11장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch11/make_figs.py -> chapters/ch11/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 11.4.1을 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
pt = lambda c, r, a: (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))

# 1. 토크: 비스듬히 본 xy 평면의 r, F와 z 방향 tau, 위에서 본 평면의 각 phi와 r_perp(교재 그림 11.4.1)
O3 = (150, 245)
pj = lambda x, y, z=0: (O3[0] + 100 * y - 60 * x, O3[1] + 45 * x - 100 * z)
Ap, pdir = (1.0, 1.2), (-0.9, 0.7)
A3 = pj(*Ap)
Pe = pj(Ap[0] + 0.75 * pdir[0], Ap[1] + 0.75 * pdir[1])
b = [poly([pj(-0.4, -0.4), pj(1.7, -0.4), pj(1.7, 2.0), pj(-0.4, 2.0), pj(-0.4, -0.4)], LIGHT, 1, fill='#f4f4f4'),
     line(*O3, *pj(1.95, 0), INK, 1.5, 'ink'), text(*[a + o for a, o in zip(pj(1.95, 0), (-10, 4))], it('x'), 'end', size=20),
     line(*O3, *pj(0, 2.3), INK, 1.5, 'ink'), text(*[a + o for a, o in zip(pj(0, 2.3), (12, 6))], it('y'), 'start', size=20),
     line(*O3, *pj(0, 0, 2.05), INK, 1.5, 'ink'), text(O3[0] - 10, pj(0, 0, 2.05)[1] + 8, it('z'), 'end', size=20),
     line(*O3, *pj(0, 0, 1.45), CRIMSON, 3.5, 'c'), text(O3[0] + 10, pj(0, 0, 1.3)[1], V('τ'), 'start', CRIMSON, 20),
     line(*O3, *A3, INK, 2.5, 'ink'), text((O3[0] + A3[0]) / 2 - 2, (O3[1] + A3[1]) / 2 + 22, V('r'), size=20),
     line(*A3, *Pe, FORCE, 3, 'f'), text(Pe[0] + 6, Pe[1] - 6, V('F'), 'start', FORCE, 20),
     dot(*A3, 6), text(A3[0] - 4, A3[1] + 22, 'A', 'end', size=18),
     dot(*O3, 4), text(O3[0] - 10, O3[1] + 4, 'O', 'end', size=18)]
O, rlen, al, ph, plen = (420, 275), 200, 25, 60, 110
A2 = pt(O, rlen, al)
u = (math.cos(math.radians(al + ph)), -math.sin(math.radians(al + ph)))
Pe2 = (A2[0] + plen * u[0], A2[1] + plen * u[1])
s = (O[0] - A2[0]) * u[0] + (O[1] - A2[1]) * u[1]
Q = (A2[0] + s * u[0], A2[1] + s * u[1])
b += [line(*Q, *A2, GRAY, 1.2, dash='5 4'), line(*O, *Q, INK, 1.5),
      text((O[0] + Q[0]) / 2, (O[1] + Q[1]) / 2 + 24, it('r', '⊥'), size=20),
      line(*O, *A2, INK, 2.5, 'ink'), text(*pt(O, rlen / 2, al + 7), V('r'), size=20),
      line(*A2, *pt(A2, 70, al), GRAY, 1.2, dash='3 4'), arc(*A2, 32, al, al + ph), text(*pt(A2, 46, al + ph / 2), it('ϕ'), size=20),
      line(*A2, *Pe2, FORCE, 3, 'f'), text(Pe2[0] + 8, Pe2[1] + 6, V('F'), 'start', FORCE, 20),
      dot(*A2, 6), text(A2[0] + 10, A2[1] + 20, 'A', 'start', size=18),
      dot(*O, 4), text(O[0] - 10, O[1] + 4, 'O', 'end', size=18),
      text(530, 335, 'xy 평면을 위에서 본 그림', size=15, c=NOTE)]
svg(OUT, 'f1_torque', 690, 350, b)

