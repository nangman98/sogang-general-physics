"""39장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch39/make_figs.py -> chapters/ch39/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 39.1.4, 39.2.1, 39.5.3(b, c)을 본떠 새로 그렸다. 공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'


def sub_sup(name, sub, sup='2'):
    """아래 첨자와 위 첨자를 함께 단 기호(예 ψ₁²)."""
    return (f'<tspan {SYM}>{name}</tspan><tspan dy="5" font-size="0.72em" {SYM}>{sub}</tspan>'
            f'<tspan dy="-12" font-size="0.72em">{sup}</tspan><tspan dy="7"> </tspan>')


# 1. 무한 우물의 에너지 준위: (a) 바닥 상태 E1에서 셋째 들뜬 상태 E4로 올라가는 들뜸, (b)–(d) E4에서 E1로 내려오는 세 가지 길(교재 그림 39.1.4)
Y0, S = 300, 15.5
YE = {n: Y0 - S * n * n for n in range(1, 5)}
b = []
for k, x0 in enumerate((70, 210, 340, 470)):
    w = 92
    b += [line(x0, Y0 + 14, x0, 28, INK, 1.5, 'ink'), text(x0, 20, it('E'), size=18),
          line(x0, Y0 + 14, x0 + w + 8, Y0 + 14, INK, 1.5),
          text(x0 + w / 2 + 4, Y0 + 44, f'({"abcd"[k]})', size=16, c=NOTE)]
    for n in range(1, 5):
        b.append(line(x0 + 10, YE[n], x0 + w, YE[n], INK, 2))
    if k == 0:
        b += [text(x0 + w + 8, YE[n] + 6, it('E', str(n)), 'start', size=17) for n in range(1, 5)]
        b.append(line(x0 + 50, YE[1] - 3, x0 + 50, YE[4] + 4, CRIMSON, 2.5, 'c'))
    else:
        path = {1: [(4, 1)], 2: [(4, 3), (3, 1)], 3: [(4, 2), (2, 1)]}[k]
        xs = [x0 + 40, x0 + 64] if len(path) == 2 else [x0 + 52]
        for (hi, lo), x in zip(path, xs):
            b.append(line(x, YE[hi] + 3, x, YE[lo] - 4, CRIMSON, 2.5, 'c'))
svg(OUT, 'f1_energy_levels', 600, 360, b)

# 2. 확률 밀도: 무한 우물에 갇힌 전자의 ψn²(x), 위에서부터 n = 1, 2, 3, 15(교재 그림 39.2.1)
XL, XR, H, GAP, TOP = 110, 500, 70, 26, 52
b = [line(XL, TOP - 26, XR, TOP - 26, INK, 1.2, 'ink').replace('/>', ' marker-start="url(#m-ink)"/>'),
     text((XL + XR) / 2, TOP - 34, it('L'), size=18)]
for k, n in enumerate((1, 2, 3, 15)):
    yb = TOP + H + k * (H + GAP)
    pts = [(XL + (XR - XL) * i / 800, yb - H * math.sin(n * math.pi * i / 800) ** 2) for i in range(801)]
    b += [line(XL, yb, XR + 22, yb, INK, 1.4, 'ink'), line(XL, yb, XL, yb - H - 6, INK, 1.4),
          line(XR, yb, XR, yb - H - 6, INK, 1.4),
          poly(pts, CRIMSON, 2 if n < 15 else 1.4),
          text(XL - 12, yb - H / 2 + 6, sub_sup('ψ', str(n)), 'end', size=19),
          text(XR + 14, yb - H + 6, f'{it("n")} = {n}', 'start', size=16)]
yb = TOP + H + 3 * (H + GAP)
b += [text(XL, yb + 22, '0', size=16), text(XR, yb + 22, it('L'), size=17), text(XR + 30, yb + 6, it('x'), 'start', size=18)]
svg(OUT, 'f2_probability', 600, yb + 34, b)

# 3. 수소 원자의 에너지 준위: En ∝ −1/n² 준위, n = ∞(E = 0) 위의 양자화되지 않은 영역, n = 2로 내려오는 발머 계열과 n = 1로 내려오는 라이먼 계열(교재 그림 39.5.3 b, c)
EX, EZ, SC = 80, 74, 21
YN = lambda n: EZ + SC * 13.6 / (n * n)
b = [poly([(EX, 30), (EX + 380, 30), (EX + 380, EZ), (EX, EZ)], 'none', 0, fill=LIGHT, op=0.45),
     line(EX, YN(1) + 12, EX, 24, INK, 1.5, 'ink'), text(EX - 10, 30, it('E'), 'end', size=19),
     text(EX + 190, 56, '양자화되지 않음', size=15, c=NOTE)]
for n in (1, 2, 3, 4, 5, 6, 8, 12, 99):
    y = YN(n) if n != 99 else EZ
    b.append(line(EX, y, EX + 380, y, INK, 1.6 if n < 8 else 1.1))
for n, lab in ((1, '1'), (2, '2'), (3, '3'), (99, '∞')):
    y = YN(n) if n != 99 else EZ
    b.append(text(EX + 392, y + 6, f'{it("n")} = {lab}', 'start', size=16))
XS = [EX + 30 + 34 * i for i in range(5)]
for x, n in zip(XS, (3, 4, 5, 6, 99)):
    y = YN(n) if n != 99 else EZ
    b.append(line(x, y + 2, x, YN(2) - 3, CRIMSON, 2.4, 'c'))
b.append(text(XS[2], YN(2) + 26, '발머 계열', size=15, c=NOTE))
XL_ = [EX + 230 + 34 * i for i in range(5)]
for x, n in zip(XL_, (2, 3, 4, 5, 99)):
    y = YN(n) if n != 99 else EZ
    b.append(line(x, y + 2, x, YN(1) - 3, CRIMSON, 2.4, 'c'))
b.append(text(XL_[0] - 14, YN(1) - 30, '라이먼 계열', 'end', size=15, c=NOTE))
svg(OUT, 'f3_hydrogen', 560, YN(1) + 26, b)
