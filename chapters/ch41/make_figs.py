"""41장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch41/make_figs.py -> chapters/ch41/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 41.1.7, 41.1.8, 41.3.5를 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
EF = lambda: it('E') + '<tspan dy="5" font-size="0.72em">F</tspan><tspan dy="-5"> </tspan>'


def photon(x1, y1, x2, y2, c=INK, amp=5, lam=13, w=1.8):
    """(x1, y1)에서 (x2, y2)로 가는 물결선 화살표(빛)."""
    L = math.hypot(x2 - x1, y2 - y1)
    ux, uy = (x2 - x1) / L, (y2 - y1) / L
    n = int(L / 2)
    pts = []
    for i in range(n + 1):
        s = L * i / n
        a = amp * math.sin(2 * math.pi * s / lam) * min(1, (L - s) / 10)
        pts.append((x1 + ux * s - uy * a, y1 + uy * s + ux * a))
    return poly(pts, c, w).replace('/>', f' marker-end="url(#m-ink)"/>')


def fermi(e, kt):
    if kt == 0:
        return 1.0 if e < 0 else 0.0
    return 1 / (math.exp(e / kt) + 1)


# 1. 점유 확률: (a) T = 0에서 E_F까지 1이고 그 위로 0인 계단, (b) T > 0에서 E_F 근처만 매끄럽게 내려가고 E = E_F에서 0.5(교재 그림 41.1.7)
b = []
for k, (x0, kt, lab) in enumerate(((60, 0, f'{it("T")} = 0'), (340, 0.045, f'{it("T")} &gt; 0'))):
    W, H, Y0 = 220, 150, 210
    xf = x0 + W * 0.62
    P = lambda u: fermi(u - 0.62, kt)
    pts = [(x0 + W * i / 400, Y0 - H * P(i / 400)) for i in range(401)]
    if kt == 0:
        i0 = int(0.62 * 400)
        pts = [(x0, Y0 - H), (xf, Y0 - H), (xf, Y0), (x0 + W, Y0)]
    b += [*axes(x0, Y0, x0 + W + 14, Y0 - H - 30, it('E'), '', 18), text(x0 + 6, Y0 - H - 34, it('P') + '(' + it('E') + ')', 'start', size=17),
          line(x0 - 4, Y0 - H, x0 + W, Y0 - H, GRAY, 1, dash='3 3'), text(x0 - 8, Y0 - H + 6, '1', 'end', size=15),
          line(xf, Y0, xf, Y0 - H - 14, GRAY, 1.2, dash='5 4'), text(xf + 6, Y0 - H - 16, EF(), 'start', size=17),
          poly(pts, CRIMSON, 2.6), text(x0 + W - 4, Y0 - 40, lab, 'end', size=16),
          text(x0 + W / 2, Y0 + 40, f'({"ab"[k]})', size=16, c=NOTE)]
    if kt:
        b += [line(x0 - 4, Y0 - H / 2, xf, Y0 - H / 2, GRAY, 1, dash='3 3'), text(x0 - 8, Y0 - H / 2 + 6, '0.5', 'end', size=15),
              dot(xf, Y0 - H / 2, 5, INK)]
svg(OUT, 'f1_occupancy', 600, 262, b)

# 2. 점유 상태 밀도: T = 0에서 No(E) = N(E) P(E). 왼쪽은 E_F까지 칠한 No(E)(넓이 n), 가운데 상태 밀도 N(E), 오른쪽 점유 확률 P(E)(교재 그림 41.1.8 a)
W, H, Y0 = 150, 150, 220
b = []
for k, x0 in enumerate((40, 238, 436)):
    b += [*axes(x0, Y0, x0 + W + 12, Y0 - H - 26, it('E'), '', 17)]
    xf = x0 + W * 0.68
    if k == 0:
        cur = [(x0 + W * 0.68 * i / 200, Y0 - H * 0.78 * math.sqrt(0.68 * i / 200)) for i in range(201)]
        b += [poly(cur + [(xf, Y0), (x0, Y0)], 'none', 0, fill=LIGHT, op=0.7), poly(cur + [(xf, Y0), (x0 + W, Y0)], CRIMSON, 2.6),
              text(x0 + W * 0.42, Y0 - 22, it('n'), size=19), text(x0 + 6, Y0 - H - 30, it('N') + '<tspan dy="5" font-size="0.72em">o</tspan><tspan dy="-5">(</tspan>' + it('E') + ')', 'start', size=17)]
    elif k == 1:
        cur = [(x0 + W * i / 200, Y0 - H * 0.78 * math.sqrt(i / 200)) for i in range(201)]
        b += [poly(cur, CRIMSON, 2.6), text(x0 + 6, Y0 - H - 30, it('N') + '(' + it('E') + ')', 'start', size=17)]
    else:
        b += [poly([(x0, Y0 - H * 0.78), (xf, Y0 - H * 0.78), (xf, Y0), (x0 + W, Y0)], CRIMSON, 2.6),
              text(x0 + 6, Y0 - H - 30, it('P') + '(' + it('E') + ')', 'start', size=17)]
    if k != 1:
        b += [line(xf, Y0, xf, Y0 - H * 0.9, GRAY, 1.2, dash='5 4'), text(xf + 4, Y0 - H * 0.9 - 4, EF(), 'start', size=16)]
b += [text(214, 150, '=', size=30), text(412, 150, '×', size=30), text(300, 256, f'{it("T")} = 0', size=16)]
svg(OUT, 'f2_occupied_states', 600, 270, b)

# 3. 발광 다이오드: 순방향 바이어스를 건 p-n 접합. 위 p형에서 양공, 아래 n형에서 전자가 접합으로 와서 결합하며 양옆으로 빛을 낸다(교재 그림 41.3.5)
XL, XR, YP, YJ, YN = 190, 410, 120, 186, 252
XC = (XL + XR) / 2
b = [box(XL, YP, XR - XL, YJ - 6 - YP), box(XL, YJ + 6, XR - XL, YN - YJ - 6),
     line(XL, YJ - 6, XR, YJ - 6, INK, 1, dash='3 3'), line(XL, YJ + 6, XR, YJ + 6, INK, 1, dash='3 3'),
     text(XL + 18, YP + 32, it('p'), size=22), text(XL + 18, YN - 16, it('n'), size=22),
     photon(XL - 4, YJ, XL - 84, YJ), photon(XR + 4, YJ, XR + 84, YJ),
     text(XL - 46, YJ - 16, '빛', size=15, c=NOTE), text(XR + 46, YJ - 16, '빛', size=15, c=NOTE)]
for x in (XC - 50, XC, XC + 50):
    b += [charge(x, YJ - 24, 8, 1), charge(x, YJ + 24, 8, -1)]
YT, YBt, XB = 54, 318, 530
b += [line(XC, YP, XC, YT, INK, 1.8), line(XC, YT, 350, YT, INK, 1.8), spring(350, 440, YT, 5, 9), line(440, YT, XB, YT, INK, 1.8),
      text(395, YT - 18, it('R'), size=19),
      line(XB, YT, XB, 176, INK, 1.8), line(XB - 22, 176, XB + 22, 176, INK, 1.8), line(XB - 11, 190, XB + 11, 190, INK, 4),
      line(XB, 190, XB, YBt, INK, 1.8), text(XB + 28, 172, '+', 'start', size=18), text(XB + 28, 200, '−', 'start', size=18),
      line(XB, YBt, XC, YBt, INK, 1.8), line(XC, YBt, XC, YN, INK, 1.8),
      line(486, YT, 456, YT, INK, 2, 'ink'), text(472, YT + 22, it('I'), size=19)]
svg(OUT, 'f3_led', 600, 340, b)
