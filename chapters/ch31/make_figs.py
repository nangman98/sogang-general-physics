"""31장 페이지 그림(SVG)을 만든다. 실행 python3 chapters/ch31/make_figs.py -> chapters/ch31/fig/*.svg

숫자 없는 모양 그림이다. 교재 그림 31.1.1(a, c 단계), 31.3.4b·31.3.6b·31.3.8b, 31.4.1d·31.4.3, 31.6.1을 본떠 새로 그렸다.
공통 부품은 chapters/figkit.py.
"""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from figkit import *  # noqa: E402,F403

OUT = pathlib.Path(__file__).resolve().parent / 'fig'
P = lambda o, r, a: (o[0] + r * math.cos(math.radians(a)), o[1] - r * math.sin(math.radians(a)))


def path(d, c=INK, w=2, m=None, dash=None, fill='none'):
    mk = f' marker-end="url(#m-{m})"' if m else ''
    ds = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}"{ds}{mk}/>'


def coil_v(x, y0, y1, n=5):
    """세로 방향 인덕터(오른쪽으로 불룩한 고리 n개)."""
    r = (y1 - y0) / (2 * n)
    return path(f'M{f1(x)},{f1(y0)} ' + ' '.join(f'a{f1(r)},{f1(r)} 0 0 1 0,{f1(2 * r)}' for _ in range(n)), INK, 2)


def resistor_v(x, y0, y1, amp=8, n=6):
    pts = [(x, y0)] + [(x + (amp if k % 2 else -amp), y0 + (y1 - y0) * (k + 0.5) / n) for k in range(n)] + [(x, y1)]
    return poly(pts, INK, 2)


# 1. LC 진동: (a) 축전기에 전하가 가장 많고 전류가 0일 때 (b) 축전기 전하가 0이고 전류가 가장 클 때. 막대는 자기 에너지 U_B와 전기 에너지 U_E(교재 그림 31.1.1 a, c)
b = []
for X0, tag in ((0, 'a'), (300, 'b')):
    XL, XC, YT, YB = X0 + 50, X0 + 210, 150, 300
    yc = (YT + YB) / 2
    b += [line(XL, YT, XC, YT), line(XL, YB, XC, YB), line(XL, YT, XL, yc - 45), coil_v(XL, yc - 45, yc + 45, 5),
          line(XL, yc + 45, XL, YB), line(XC, YT, XC, yc - 10), line(XC, yc + 10, XC, YB),
          line(XC - 30, yc - 10, XC + 30, yc - 10, INK, 3), line(XC - 30, yc + 10, XC + 30, yc + 10, INK, 3),
          text(XL - 40, yc - 50, it('L'), 'end', size=19), text(XC + 38, yc + 6, it('C'), 'start', size=19)]
    full = 70
    ub, ue = (0, full) if tag == 'a' else (full, 0)
    BX = X0 + 104
    b += [line(BX - 12, 92, BX + 70, 92, INK, 1.2)]
    if ub:
        b += [box(BX, 92 - ub, 22, ub, BFLD)]
    if ue:
        b += [box(BX + 36, 92 - ue, 22, ue, EFLD)]
    b += [text(BX + 11, 113, it('U', 'B'), size=17), text(BX + 47, 113, it('U', 'E'), size=17),
          text(X0 + 130, 336, f'({tag})', size=16)]
    if tag == 'a':
        for dx in (-18, 0, 18):
            b += [line(XC + dx, yc - 8, XC + dx, yc + 6, EFLD, 2, 'e')]
        b += [text(XC - 30, yc - 18, '+', 'middle', size=17, weight=700), text(XC + 30, yc - 18, '+', 'middle', size=17, weight=700),
              text(XC - 30, yc + 32, '−', 'middle', size=17, weight=700), text(XC + 30, yc + 32, '−', 'middle', size=17, weight=700),
              text((XL + XC) / 2, YT - 10, it('i') + ' = 0', size=17)]
    else:
        for rx, ry in ((14, 60), (30, 72)):
            b += [f'<ellipse cx="{XL}" cy="{yc}" rx="{rx}" ry="{ry}" fill="none" stroke="{BFLD}" stroke-width="1.6"/>']
            b += [line(XL - rx, yc + 4, XL - rx, yc - 4, BFLD, 1.6, 'b'), line(XL + rx, yc - 4, XL + rx, yc + 4, BFLD, 1.6, 'b')]
        b += [line((XL + XC) / 2 + 20, YT - 12, (XL + XC) / 2 - 20, YT - 12, INK, 2.4, 'ink'), text((XL + XC) / 2 + 28, YT - 6, it('i'), 'start', size=18)]
svg(OUT, 'f1_lc', 580, 350, b)

# 2. 강제 진동: 저항, 축전기, 인덕터 하나만 걸린 세 회로의 전류 위상자 I와 전위차 위상자 V. 위상자는 각속력 ω_d로 반시계 방향으로 돈다(교재 그림 31.3.4b, 31.3.6b, 31.3.8b)
b = []
for k, (tag, name, aV, aI) in enumerate((('a', '저항', 38, 38), ('b', '축전기', 30, 120), ('c', '인덕터', 120, 30))):
    O = (k * 200 + 78, 170)
    b += [line(O[0] - 56, O[1], O[0] + 106, O[1], GRAY, 1.2), line(O[0], O[1] + 46, O[0], O[1] - 128, GRAY, 1.2)]
    V, I = P(O, 104, aV), P(O, 66, aI)
    sub = 'RCL'[k]
    b += [line(*O, *V, CRIMSON, 3, 'c'), line(*O, *I, INK, 3, 'ink'), dot(*O, 3.5)]
    if tag == 'a':
        b += [text(V[0] + 6, V[1] - 2, it('V', sub), 'start', CRIMSON, 20), text(I[0] + 10, I[1] + 18, it('I', sub), 'start', size=20)]
    else:
        lv = P(O, 120, aV)
        li = P(O, 84, aI)
        b += [text(lv[0], lv[1] + 6, it('V', sub), 'middle', CRIMSON, 20), text(li[0], li[1] + 6, it('I', sub), 'middle', size=20)]
        c1, c2 = P(O, 14, min(aV, aI)), P(O, 14, max(aV, aI))
        cm = P(O, 14 * math.sqrt(2), min(aV, aI) + 45)
        b += [poly([c1, cm, c2], INK, 1.2)]
    b += [arc(*O, 24, 0, min(aV, aI), INK, 1.2), text(*P(O, 36, min(aV, aI) / 2 - 4), it('ω', 'd') + it('t'), 'start', size=16)]
    r0 = P(O, 118, 62)
    b += [arc(*O, 136, 66, 86, INK, 1.4, 'ink'), text(O[0] + 88, O[1] - 126, it('ω', 'd'), 'start', size=19)]
    b += [text(O[0] + 20, O[1] + 74, f'({tag}) {name}', size=18)]
svg(OUT, 'f2_phasors', 600, 260, b)

# 3. 직렬 RLC 회로: (a) 전류 위상자 I, 전위차 위상자 V_R과 V_L − V_C, 그 합인 기전력 위상자 ℰ_m과 위상 상수 ϕ(교재 그림 31.4.1d)
#    (b) 저항만 다른 세 회로의 공명 곡선(교재 그림 31.4.3). 곡선은 R/(ω L) = 0.01, 0.03, 0.1로 그린 모양이다.
O = (52, 236)
al = 16
VR = P(O, 150, al)
tip = (VR[0] + 86 * math.cos(math.radians(al + 90)), VR[1] - 86 * math.sin(math.radians(al + 90)))
I = P(O, 84, al)
phi = math.degrees(math.atan2(O[1] - tip[1], tip[0] - O[0]))
b = [line(O[0] - 20, O[1], O[0] + 200, O[1], GRAY, 1.2), line(O[0], O[1] + 20, O[0], O[1] - 190, GRAY, 1.2),
     line(*O, *VR, CRIMSON, 2.4, 'c'), line(*VR, *tip, CRIMSON, 2.4, 'c'), line(*O, *tip, CRIMSON, 3.6, 'c'),
     line(*O, *I, INK, 3, 'ink'), dot(*O, 3.5),
     text(VR[0] + 8, VR[1] + 16, it('V', 'R'), 'start', CRIMSON, 20),
     text((VR[0] + tip[0]) / 2 + 10, (VR[1] + tip[1]) / 2 + 2, it('V', 'L') + ' − ' + it('V', 'C'), 'start', CRIMSON, 20),
     text(tip[0] - 8, tip[1] - 8, it('ℰ', 'm'), 'end', CRIMSON, 21),
     text(I[0] - 6, I[1] + 22, it('I'), 'start', size=20),
     arc(*O, 46, al, phi, INK, 1.2), text(*P(O, 58, (al + phi) / 2 - 3), it('ϕ'), 'start', size=19),
     text(O[0] + 80, O[1] + 46, '(a)', size=18)]
O2, W, H = (330, 236), 232, 180
xs = [0.9 + 0.2 * k / 400 for k in range(401)]
X = lambda x: O2[0] + W * (x - 0.9) / 0.2
for R, dash, lab, lx in ((10, None, it('R', '1'), 1.012), (30, '7 5', it('R', '2'), 1.03), (100, '2 4', it('R', '3'), 1.07)):
    pts = [(X(x), O2[1] - H * 10 / math.sqrt(R * R + (1000 * (x - 1 / x)) ** 2)) for x in xs]
    b += [poly(pts, INK, 2.4, dash=dash)]
    y = O2[1] - H * 10 / math.sqrt(R * R + (1000 * (lx - 1 / lx)) ** 2)
    b += [text(X(lx) + 6, y - 8, lab, 'start', size=19)]
b += [*axes(O2[0], O2[1], O2[0] + W + 14, O2[1] - H - 26, it('ω', 'd'), it('I'), 20),
      line(X(1), O2[1], X(1), O2[1] - H - 8, GRAY, 1.2, dash='4 4'), text(X(1), O2[1] + 22, it('ω', 'd') + ' = ' + it('ω'), size=18),
      text(O2[0] + W + 14, O2[1] - H + 30, it('R', '1') + ' &lt; ' + it('R', '2') + ' &lt; ' + it('R', '3'), 'end', size=17),
      text(O2[0] + W / 2, O2[1] + 46, '(b)', size=18)]
svg(OUT, 'f3_rlc', 620, 300, b)

# 4. 변압기: 철심에 감은 1차 코일(N_p 바퀴)과 2차 코일(N_s 바퀴), 1차에 이은 교류 발전기, 스위치 S로 2차에 잇는 부하 저항 R, 철심 속 자기 선속 Φ_B(교재 그림 31.6.1)
CX0, CX1, CY0, CY1, T = 160, 380, 40, 260, 46
b = [f'<path d="M{CX0},{CY0} H{CX1} V{CY1} H{CX0} Z M{CX0 + T},{CY0 + T} V{CY1 - T} H{CX1 - T} V{CY0 + T} Z" fill="{LIGHT}" fill-rule="evenodd" stroke="{INK}" stroke-width="1.5"/>']
pc, sc = CX0 + T / 2, CX1 - T / 2
for y in range(100, 205, 17):
    b += [f'<ellipse cx="{pc}" cy="{y}" rx="{T / 2 + 8}" ry="6" fill="none" stroke="{INK}" stroke-width="2"/>']
for y in range(92, 213, 10):
    b += [f'<ellipse cx="{sc}" cy="{y}" rx="{T / 2 + 8}" ry="5" fill="none" stroke="{INK}" stroke-width="2"/>']
GX, GY = 56, 150
b += [circle(GX, GY, 22, '#ffffff', INK, 3), path(f'M{GX - 13},{GY} q6.5,-14 13,0 t13,0', INK, 1.8),
      line(GX, GY - 22, GX, 100), line(GX, 100, pc - T / 2 - 8, 100), line(GX, GY + 22, GX, 202), line(GX, 202, pc - T / 2 - 8, 202),
      text(GX - 30, GY + 6, it('ℰ'), 'end', size=20),
      line(110, 151, 110, 106, GRAY, 1.2, 'gray'), line(110, 151, 110, 196, GRAY, 1.2, 'gray'), text(118, 157, it('V', 'p'), 'start', size=18),
      text(pc + 20, 230, it('N', 'p'), 'start', size=18),
      line(sc + T / 2 + 8, 92, 470, 92), line(470, 92, 500, 78, INK, 2.2), dot(470, 92, 3.5), dot(502, 92, 3.5), text(486, 70, 'S', size=18),
      line(502, 92, 520, 92), line(520, 92, 520, 112), resistor_v(520, 112, 192), line(520, 192, 520, 212), line(520, 212, sc + T / 2 + 8, 212),
      text(534, 158, it('R'), 'start', size=20),
      line(436, 152, 436, 98, GRAY, 1.2, 'gray'), line(436, 152, 436, 206, GRAY, 1.2, 'gray'), text(444, 157, it('V', 's'), 'start', size=18),
      text(sc - 20, 238, it('N', 's'), 'end', size=18),
      line(250, CY0 + T / 2, 290, CY0 + T / 2, BFLD, 3, 'b'), text(270, CY0 - 8, it('Φ', 'B'), size=19),
      line(290, CY1 - T / 2, 250, CY1 - T / 2, BFLD, 3, 'b'),
      text(pc, 290, '1차 코일', 'middle', NOTE, 16), text(sc, 290, '2차 코일', 'middle', NOTE, 16)]
svg(OUT, 'f4_transformer', 570, 300, b)
