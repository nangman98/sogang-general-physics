// 10장 시뮬레이션 장면 도우미(2026-11-20). 수직 회전축 둘레의 물체를 비스듬히 내려다본 모습으로 그린다.
// 세계 좌표는 z가 위, x가 화면 오른쪽, y가 화면 안쪽(멀어지는 쪽)이고 시선은 수평에서 pitch만큼 내려다본다(평행 투영).
// +z 쪽(위)에서 볼 때 반시계 방향 회전이 +다. 화면에서는 앞쪽(가까운 쪽) 점이 오른쪽으로 움직인다.
// 글자·화살표는 배율 K로 함께 키운다. 5장 law.js의 K = h/240(1–1.8)을 따르되 좁은 화면에서는 폭의 3/4로 정한다.
export const SERIF = 'Times New Roman, serif';
export const scaleOf = (w, h) => Math.max(1, Math.min(1.8, Math.min(h, 0.75 * w) / 240));

// 투영. p([x, y, z]) → [X, Y], un(X, Y, z) → 높이 z인 수평면 위의 [x, y]
export function camera({ CX, CY, U, pitch }) {
  const s = Math.sin(pitch), c = Math.cos(pitch);
  return {
    CX, CY, U, s, c,
    p: ([x, y, z]) => [CX + U * x, CY - U * (z * c + y * s)],
    un: (X, Y, z = 0) => [(X - CX) / U, ((CY - Y) / U - z * c) / s],
  };
}

export const ptsAttr = pts => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

// 화면의 타원 호. 가운데 (X, Y), 반지름 rx, ry, 각 a0에서 a1까지(라디안). 수평 원을 투영한 모양이라 각이 늘면 +z 쪽에서 볼 때 반시계로 돈다.
export function ellArc(X, Y, rx, ry, a0, a1, n = 48) {
  return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [X + rx * Math.cos(a), Y - ry * Math.sin(a)]; });
}

// 글자 둘레 흰 테두리
export const halo = (t, wd = 4) => { for (const [k, v] of Object.entries({ stroke: '#ffffff', 'stroke-width': wd, 'stroke-linejoin': 'round', 'paint-order': 'stroke' })) t.setAttribute(k, v); return t; };

// 기울인 굵은 기호 글(아래첨자 가능). 장면의 τ, α, ω, L 이름에 쓴다.
export function sym(k, color, base, sub = '', size = 20, parent) {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'middle' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '');
  return halo(t, 3.5);
}

// 굵은 굽은 화살표. 몸통은 흰 테두리를 두른 굵은 선이고 끝에 삼각형 머리를 단다. set(pts)는 화면 점 목록을 받는다.
// 전체 길이가 머리 길이보다 짧으면 숨긴다.
export function curvedArrow(k, color, { bw = 5, hl = 12, hw = 15 } = {}, parent) {
  const g = k.el('g', {}, parent);
  const edge = k.el('polyline', { fill: 'none', stroke: '#ffffff', 'stroke-width': bw + 3, 'stroke-linejoin': 'round' }, g);
  const body = k.el('polyline', { fill: 'none', stroke: color, 'stroke-width': bw, 'stroke-linejoin': 'round' }, g);
  const head = k.el('polygon', { fill: color, stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
  return {
    g,
    set(pts) {
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      g.style.display = len < hl * 0.9 ? 'none' : '';
      if (len < hl * 0.9) return;
      // 끝에서 머리 길이만큼 돌아온 점 B를 찾아 몸통을 거기서 자르고 머리를 B → 끝 방향으로 단다.
      const T = pts[pts.length - 1];
      let acc = 0, i = pts.length - 1, B = pts[0];
      for (; i > 0; i--) {
        const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (acc + d >= hl) { const f = (hl - acc) / d; B = [pts[i][0] + (pts[i - 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i - 1][1] - pts[i][1]) * f]; break; }
        acc += d;
      }
      const keep = [...pts.slice(0, i), B];
      for (const e of [edge, body]) e.setAttribute('points', ptsAttr(keep));
      const L = Math.hypot(T[0] - B[0], T[1] - B[1]) || 1, ux = (T[0] - B[0]) / L, uy = (T[1] - B[1]) / L, nx = -uy * hw / 2, ny = ux * hw / 2;
      head.setAttribute('points', ptsAttr([[B[0] - ux * 2 + nx, B[1] - uy * 2 + ny], T, [B[0] - ux * 2 - nx, B[1] - uy * 2 - ny]]));
    },
  };
}

// 수직 원기둥(축, 받침, 바퀴통). 가운데 (X, Ytop)이 윗면 중심, 반지름 rx(화면 가로), 윗면 타원의 세로 반지름 ry, 높이 hgt(px).
// 옆면은 가로 그라데이션 id로 칠하고 윗면은 top 색으로 칠한다.
export function cylinder(k, parent, { X, Y, rx, ry, hgt, side, top, stroke = '#4a4f57' }) {
  const g = k.el('g', {}, parent);
  k.el('path', { d: `M${X - rx},${Y} L${X - rx},${Y + hgt} A${rx},${ry} 0 0 0 ${X + rx},${Y + hgt} L${X + rx},${Y} Z`, fill: side, stroke, 'stroke-width': 1 }, g);
  k.el('ellipse', { cx: X, cy: Y, rx, ry, fill: top, stroke, 'stroke-width': 1 }, g);
  return g;
}

// 쇠공. 빛이 왼쪽 위에서 오는 방사 그라데이션 id로 칠한다.
export function ball(k, parent, { X, Y, R, fill }) {
  const g = k.el('g', {}, parent);
  k.el('circle', { cx: X, cy: Y, r: R, fill, stroke: '#3c4148', 'stroke-width': 1.2 }, g);
  k.el('ellipse', { cx: X - R * 0.35, cy: Y - R * 0.4, rx: R * 0.28, ry: R * 0.18, fill: '#ffffff', 'fill-opacity': 0.7, transform: `rotate(-30 ${X - R * 0.35} ${Y - R * 0.4})` }, g);
  return g;
}

// timeGraphs(core/simshell.js)의 칸 좌표를 그대로 따라 한 값을 같은 칸에 덧그릴 때 쓴다(왼쪽 58 px, 오른쪽 24 px, 위 24 px, 아래 40 px, 칸 사이 30 px, 위아래 8% 여백).
export function panelMap({ w, h, n, i, tEnd, lo, hi }) {
  const L = 58, R = w - 24, top = 24, bottom = h - 40, gap = 30, ph = (bottom - top - gap * (n - 1)) / n;
  const T = top + i * (ph + gap), B = T + ph, pad = 0.08 * (hi - lo);
  return { gx: t => L + (R - L) * t / tEnd, gy: v => B - (B - T) * (v - lo + pad) / (hi - lo + 2 * pad), L, R, T, B };
}
