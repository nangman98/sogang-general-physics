"""35장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch35/make_figs.py -> chapters/ch35/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 35.1.4, 35.2.5, 35.4.1을 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
TAU = 2 * math.pi
pt = lambda c, r, a: (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))


def dbl(x1, y1, x2, y2, c=INK, w=1.2):
    """양쪽 화살표 치수선."""
    return line(x1, y1, x2, y2, c, w, 'ink').replace('/>', ' marker-start="url(#m-ink)"/>')


def ray(p0, p1, c=INK, w=2, f=0.5):
    """광선. 시작점에서 f 비율 지점에 화살촉을 둔다."""
    pm = (p0[0] + f * (p1[0] - p0[0]), p0[1] + f * (p1[1] - p0[1]))
    return [line(*p0, *pm, c, w, 'ink'), line(*pm, *p1, c, w)]


# 1. 파장과 굴절률: 같은 위상으로 출발한 두 빛이 길이 L이 같고 굴절률이 n2, n1인 두 매질을 지나며 파장이 줄고
#    나온 뒤에는 위상이 어긋난다(교재 그림 35.1.4에 파동 모양을 그려 넣음)
X0, XA, XB, X1, LAM, AMP = 40, 214, 374, 560, 64, 17
N = {'top': 1.6, 'bot': 1.25}
Y = {'top': 104, 'bot': 236}


def wave(y0, n):
    """x0에서 x1까지의 사인 모양. 매질(XA~XB) 안에서는 파장이 LAM/n이다."""
    pts, ph, x = [], 0.0, X0
    while x <= X1:
        pts.append((x, y0 - AMP * math.sin(ph)))
        ph += TAU * 1 / (LAM / (n if XA <= x < XB else 1))
        x += 1
    return pts


b = []
for k, op in (('top', 0.75), ('bot', 0.4)):
    b.append(f'<rect x="{XA}" y="{Y[k] - 52}" width="{XB - XA}" height="104" fill="{LIGHT}" fill-opacity="{op}" stroke="{INK}" stroke-width="1.2"/>')
for k in ('top', 'bot'):
    b += [line(X0 - 10, Y[k], X1 + 12, Y[k], GRAY, 1, 'gray'), poly(wave(Y[k], N[k]), CRIMSON, 2.4)]
lt, lb = LAM / N['top'], LAM / N['bot']
b += [text(XA + 8, Y['top'] - 34, it('n', '2'), 'start', size=19), text(XA + 8, Y['bot'] - 34, it('n', '1'), 'start', size=19),
      dbl(X0 + LAM / 4, Y['top'] - AMP - 14, X0 + 5 * LAM / 4, Y['top'] - AMP - 14), text(X0 + 3 * LAM / 4, Y['top'] - AMP - 22, it('λ'), size=19),
      dbl(XA, Y['bot'] + 72, XB, Y['bot'] + 72), text((XA + XB) / 2, Y['bot'] + 96, it('L'), size=19),
      line(XA, Y['bot'] + 56, XA, Y['bot'] + 80, GRAY, 1), line(XB, Y['bot'] + 56, XB, Y['bot'] + 80, GRAY, 1)]
svg(OUT, 'f1_wavelength', 600, Y['bot'] + 106, b)

# 2. 영의 간섭 실험: (a) 두 슬릿 S1, S2를 지난 광선 r1, r2가 스크린 C의 점 P에서 만난다. (b) D >> d이면 두 광선이 나란하고
#    경로차는 d sin(theta)(교재 그림 35.2.5)
BX, CX, YM, DS, PY = 120, 380, 200, 34, 74
S2, S1 = (BX, YM - DS / 2), (BX, YM + DS / 2)
Pp = (CX, PY)
th = math.degrees(math.atan2(YM - PY, CX - BX))
b = [line(x, 70, x, 330, CRIMSON, 2) for x in (34, 50, 66, 82)]
b += [line(20, YM, 98, YM, INK, 1.5, 'ink'),
      line(BX, 40, BX, S2[1] - 5, INK, 6), line(BX, S2[1] + 5, BX, S1[1] - 5, INK, 6), line(BX, S1[1] + 5, BX, 350, INK, 6),
      f'<rect x="{CX - 3}" y="40" width="6" height="310" fill="#ffffff" stroke="{INK}" stroke-width="1.2"/>',
      line(BX, YM, CX, YM, GRAY, 1.2, dash='5 4'), line(BX, YM, *Pp, GRAY, 1.2, dash='3 3'),
      *ray(S1, Pp, f=0.55), *ray(S2, Pp, f=0.55),
      arc(BX, YM, 70, 0, th), text(*pt((BX, YM), 84, th / 2), it('θ'), size=19),
      dot(*S1, 4), dot(*S2, 4), dot(*Pp, 4),
      text(BX - 12, S2[1] - 2, it('S', '2'), 'end', size=18), text(BX - 12, S1[1] + 14, it('S', '1'), 'end', size=18),
      text(CX + 8, PY - 10, it('P'), 'start', size=19),
      text(226, 124, it('r', '2'), size=18), text(318, 146, it('r', '1'), size=18),
      dbl(CX + 24, YM, CX + 24, PY), text(CX + 32, (YM + PY) / 2 + 6, it('y'), 'start', size=19),
      dbl(BX, 24, CX, 24), text((BX + CX) / 2, 18, it('D'), size=19),
      text(BX, 372, it('B'), size=18), text(CX, 372, it('C'), size=18)]
# (b) 확대: 두 슬릿에서 나란히 가는 광선과 경로차
QX, QY, DD, T = 470, 268, 92, 30
q2, q1 = (QX, QY - DD), (QX, QY)
u = (math.cos(math.radians(T)), -math.sin(math.radians(T)))
s = DD * math.sin(math.radians(T))                   # 경로차
bpt = (q1[0] + s * u[0], q1[1] + s * u[1])
b += [line(*q2, *[a + 130 * c for a, c in zip(q2, u)], INK, 2, 'ink'), line(*q1, *[a + 170 * c for a, c in zip(q1, u)], INK, 2, 'ink'),
      line(*q2, *bpt, GRAY, 1.2, dash='3 3'), line(*q1, *bpt, CRIMSON, 3.5),
      line(QX, q2[1], QX, q1[1], INK, 1.5), dot(*q1, 4), dot(*q2, 4),
      line(*q2, QX + 64, q2[1], GRAY, 1.2, dash='4 4'), arc(*q2, 40, 0, T), text(*pt(q2, 54, T / 2), it('θ'), size=18),
      text(QX - 10, (q1[1] + q2[1]) / 2 + 6, it('d'), 'end', size=19),
      text(QX - 10, q2[1] - 4, it('S', '2'), 'end', size=18), text(QX - 10, q1[1] + 16, it('S', '1'), 'end', size=18),
      text(bpt[0] + 10, bpt[1] + 26, 'Δ' + it('L'), 'start', CRIMSON, 19),
      text(q2[0] + 130 * u[0] + 4, q2[1] + 130 * u[1] - 6, it('r', '2'), 'start', size=18),
      text(q1[0] + 170 * u[0] + 4, q1[1] + 170 * u[1] - 6, it('r', '1'), 'start', size=18),
      text(250, 372, '(a)', size=16, c=NOTE), text(540, 372, '(b)', size=16, c=NOTE)]
svg(OUT, 'f2_double_slit', 640, 384, b)

# 3. 얇은 막 간섭: 두께 L, 굴절률 n2인 막의 앞면 a에서 반사된 r1과 뒷면 b에서 반사되어 c로 나온 r2(교재 그림 35.4.1)
FX0, L, T1, N2 = 300, 64, 50, 1.5
T2 = math.degrees(math.asin(math.sin(math.radians(T1)) / N2))
a = (FX0, 300)
bp = (FX0 + L, a[1] - L * math.tan(math.radians(T2)))
c = (FX0, bp[1] - L * math.tan(math.radians(T2)))
din = (math.cos(math.radians(T1)), -math.sin(math.radians(T1)))
dout = (-math.cos(math.radians(T1)), -math.sin(math.radians(T1)))
i0 = (a[0] - 124 * din[0], a[1] - 124 * din[1])
RL = 170                                        # 반사 광선 길이
b = [f'<rect x="{FX0}" y="24" width="{L}" height="366" fill="{LIGHT}" fill-opacity="0.6" stroke="{INK}" stroke-width="1.4"/>',
     line(a[0] - 70, a[1], a[0], a[1], GRAY, 1.2, dash='5 4'),
     *ray(i0, a, f=0.6), *ray(a, (a[0] + RL * dout[0], a[1] + RL * dout[1]), f=0.55),
     *ray(a, bp, f=0.6), *ray(bp, c, f=0.6), *ray(c, (c[0] + RL * dout[0], c[1] + RL * dout[1]), f=0.55),
     line(*bp, bp[0] + 60 * din[0], bp[1] + 60 * din[1], INK, 1.2, 'ink'),
     arc(*a, 44, 180, 180 + T1), text(*pt(a, 58, 180 + T1 / 2), it('θ'), size=18),
     arc(*a, 44, 180 - T1, 180), text(*pt(a, 58, 180 - T1 / 2), it('θ'), size=18),
     dot(*a, 3.5), dot(*bp, 3.5), dot(*c, 3.5),
     text(a[0] + 8, a[1] + 20, it('a'), 'start', size=18), text(bp[0] + 10, bp[1] + 6, it('b'), 'start', size=18),
     text(c[0] + 8, c[1] - 6, it('c'), 'start', size=18),
     text(i0[0] - 6, i0[1] + 8, it('i'), 'end', size=19),
     text(a[0] + RL * dout[0] - 6, a[1] + RL * dout[1] + 4, it('r', '1'), 'end', size=19),
     text(c[0] + RL * dout[0] - 6, c[1] + RL * dout[1] + 4, it('r', '2'), 'end', size=19),
     text(FX0 - 90, 48, it('n', '1'), size=19), text(FX0 + L / 2, 48, it('n', '2'), size=19), text(FX0 + L + 90, 48, it('n', '3'), size=19),
     dbl(FX0, 408, FX0 + L, 408), text(FX0 + L / 2, 430, it('L'), size=19)]
svg(OUT, 'f3_thin_film', 520, 442, b)
