"""21장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch21/make_figs.py -> chapters/ch21/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 21.1.5, 21.1.7을 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def dim(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살촉이 있는 치수선."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    return [line(mx, my, x1, y1, c, w, 'ink'), line(mx, my, x2, y2, c, w, 'ink')]


# 1. 쿨롱 법칙: (a) 두 양전하, (b) 두 음전하는 서로 밀고 (c) 양전하와 음전하는 서로 끈다. 힘 화살표의 꼬리는 입자에(교재 그림 21.1.5)
X1, X2, R = 210, 370, 16
b = []
for k, (y, s1, s2) in enumerate(((60, 1, 1), (170, -1, -1), (280, 1, -1))):
    b += [line(70, y, 530, y, GRAY, 1.2), text(20, y + 6, f'({"abc"[k]})', 'start', size=16)]
    if s1 == s2:
        b += [line(X1 - R - 2, y, X1 - R - 82, y, FORCE, 3.5, 'f'), line(X2 + R + 2, y, X2 + R + 82, y, FORCE, 3.5, 'f')]
    else:
        b += [line(X1 + R + 2, y, X1 + R + 52, y, FORCE, 3.5, 'f'), line(X2 - R - 2, y, X2 - R - 52, y, FORCE, 3.5, 'f')]
    b += [charge(X1, y, R, s1), charge(X2, y, R, s2)]
b += [text(X1, 34, it('q', '1'), size=18), text(X2, 34, it('q', '2'), size=18),
      text(X1 - R - 44, 46, V('F'), size=20, c=FORCE), text(X2 + R + 44, 46, '−' + V('F'), size=20, c=FORCE),
      *dim(X1, 96, X2, 96), line(X1, 80, X1, 102, GRAY, 1), line(X2, 80, X2, 102, GRAY, 1),
      text((X1 + X2) / 2, 120, it('r'), size=18)]
svg(OUT, 'f1_coulomb', 560, 310, b)

# 2. 알짜 정전기력: (a) x축 위 q1, q2와 x축과 각 θ인 곳의 q3 (b) 입자 1의 자유물체도. F12는 q2에서 멀어지고 F13은 q3 쪽, 합 F1,net(교재 그림 21.1.7e, f)
O = (78, 230)
A3 = math.radians(60)
P3 = (O[0] + 130 * math.cos(A3), O[1] - 130 * math.sin(A3))
b = [text(14, 28, '(a)', 'start', size=16), text(318, 28, '(b)', 'start', size=16),
     line(40, O[1], 292, O[1], INK, 1.3, 'ink'), text(290, O[1] + 26, it('x'), size=18),
     line(*O, *P3, GRAY, 1.3, dash='5 4'), arc(*O, 34, 0, 60, INK, 1.3),
     text(O[0] + 46 * math.cos(math.radians(30)), O[1] - 46 * math.sin(math.radians(30)) + 6, it('θ'), size=18),
     charge(*O, 14, 1), charge(236, O[1], 14, 1), charge(*P3, 14, -1),
     text(O[0], O[1] + 38, it('q', '1'), size=18), text(236, O[1] + 38, it('q', '2'), size=18),
     text(P3[0] + 22, P3[1] - 10, it('q', '3'), 'start', size=18)]
Q = (430, 230)
F12, F13 = (-100, 0), (118 * math.cos(A3), -118 * math.sin(A3))
NET = (F12[0] + F13[0], F12[1] + F13[1])
tip = lambda v: (Q[0] + v[0], Q[1] + v[1])
b += [line(320, Q[1], 548, Q[1], GRAY, 1.2),
      line(*tip(F12), *tip(NET), GRAY, 1.3, dash='5 4'), line(*tip(F13), *tip(NET), GRAY, 1.3, dash='5 4'),
      line(*Q, *tip(F12), FORCE, 3.5, 'f'), line(*Q, *tip(F13), FORCE, 3.5, 'f'), line(*Q, *tip(NET), CRIMSON, 3.5, 'c'),
      charge(*Q, 12, 1), text(Q[0] + 14, Q[1] + 34, it('q', '1'), size=18),
      text(tip(F12)[0] + 6, Q[1] + 32, V('F', '12'), size=20, c=FORCE),
      text(tip(F13)[0] + 12, tip(F13)[1] + 8, V('F', '13'), 'start', size=20, c=FORCE),
      text(tip(NET)[0] - 10, tip(NET)[1] - 10, V('F', '1,net'), 'end', size=20, c=CRIMSON)]
svg(OUT, 'f2_superposition', 560, 290, b)
