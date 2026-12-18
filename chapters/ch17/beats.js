// 17장 "맥놀이" 시뮬레이션(공용 틀 core/simshell.js). 진동수 f1, f2인 사인 소리를 내는 스피커 두 대가 가운데 마이크로 소리를 보낸다.
// 마이크에서 두 파의 변위는 s1 = s_m cos ω1t, s2 = s_m cos ω2t (17.6.1)이고 둘을 더하면 s = [2s_m cos ω′t] cos ωt (17.6.4)다.
// 왼쪽 장면은 두 스피커와 가운데 진폭계다. 진폭계 위의 마이크에 닿은 소리의 진폭 |2s_m cos ω′t|를 바늘이 가리킨다.
// 스피커 콘은 s1, s2에 맞춰 앞뒤로 움직인다(크게 그리면 앞으로 나온 것이다).
// 오른쪽은 같은 시간축(0–0.25 s)의 s1-t, s2-t, s-t 그래프이고 s 칸에 진폭 ±|2s_m cos ω′t|를 빨간 점선으로 겹친다. 세로축 단위는 s_m이다.
// 실제 진동수(200–240 Hz)를 그대로 쓰므로 화면 시간은 느리게 간다(배속 0.01×–0.1×).
// 진동수는 slider나 스피커 아래 손잡이를 위아래로 끌어 1 Hz씩 바꾼다. 재생 중에 바꾸면 그래프 전체를 새 진동수로 다시 그린다.
// 스피커 모양 버튼을 누르면 Web Audio로 두 소리를 실제 진동수로 함께 낸다. 누르기 전에는 소리를 내지 않는다.
// 물체·글자는 장면 높이에 맞춰 함께 키운다(배율 K). 값은 모두 닫힌 식으로 계산한다(sound.js).
import { wave, beat, beatFrequency, heardFrequency } from './sound.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, condLine } from '../../core/simshell.js';

const cond = condLine;   // 조건이 이론 쪽 빨간 식과 다를 때 읽기 칸에 그 조건의 식(core/simshell.js)
const T_END = 0.25, TICK = 0.05, F_MIN = 200, F_MAX = 240, AMP = 2;   // 그래프 세로축은 ±2 s_m
const $ = id => document.getElementById(id);
const freq = i => Number($(i ? 'f2' : 'f1').value);
const TONE = [COLOR.a, COLOR.b];
let t = 0, S = null, G = null;

// 그래프 이름의 기호. 기울인 글자에 아래 첨자를 단다.
const sym = (q, s) => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${q}</tspan>${s ? `<tspan baseline-shift="sub" font-size="0.75em">${s}</tspan>` : ''}`;
// 장면 글자 기호. 아래 첨자 뒤 기준선을 되돌린다.
const lab = (q, s) => `${q}<tspan dy="0.3em" font-size="0.7em">${s}</tspan>`;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), GY = h - 30 * K;
  el('defs').innerHTML = `
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eef5"/><stop offset="1" stop-color="#f7f9fb"/></linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a77f"/><stop offset="1" stop-color="#ad8a62"/></linearGradient>
    <linearGradient id="cab" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2d33"/><stop offset="0.5" stop-color="#3b3f47"/><stop offset="1" stop-color="#25282d"/></linearGradient>
    <radialGradient id="cone" cx="0.45" cy="0.4" r="0.7"><stop offset="0" stop-color="#6f767f"/><stop offset="1" stop-color="#25292e"/></radialGradient>
    <radialGradient id="cap" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#9aa2ab"/><stop offset="1" stop-color="#3a3f46"/></radialGradient>
    <radialGradient id="metal" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#f4f6f8"/><stop offset="1" stop-color="#8e979f"/></radialGradient>
    <linearGradient id="dial" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf3"/><stop offset="1" stop-color="#efe8d2"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: GY, fill: 'url(#wall)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: 'url(#floor)' });
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#7d6a4f', 'stroke-width': 2 });

  // 스피커 두 대. 위에서부터 이름, 우퍼(콘), 진동수 표시창과 손잡이.
  // 스피커가 낮으면 받침대 위에 올린다. 위 끝은 읽기 카드 아래에 둔다.
  const cw = Math.min(0.24 * w, (GY - 0.32 * h) / 1.6), ch = 1.6 * cw, top = Math.min(GY - ch, Math.max(0.3 * h, 150));
  const spk = [0.19 * w, 0.81 * w].map((cx, i) => {
    if (GY - top - ch > 4) {
      for (const s of [-1, 1]) el('rect', { x: cx + s * 0.18 * cw - 3 * K, y: top + ch, width: 6 * K, height: GY - top - ch, fill: '#3d4148' });
      el('rect', { x: cx - 0.36 * cw, y: GY - 6 * K, width: 0.72 * cw, height: 6 * K, rx: 2, fill: '#2b2e33' });
      el('rect', { x: cx - 0.3 * cw, y: top + ch, width: 0.6 * cw, height: 5 * K, fill: '#2b2e33' });
    }
    el('rect', { x: cx - cw / 2, y: top, width: cw, height: ch, rx: 0.05 * cw, fill: 'url(#cab)', stroke: '#15171a', 'stroke-width': 1.5 });
    const cy = top + 0.36 * ch, R = 0.4 * cw;
    el('circle', { cx, cy, r: R, fill: '#1c1f23', stroke: '#4a4f57', 'stroke-width': 1.5 });
    el('circle', { cx, cy, r: 0.9 * R, fill: '#33373e', stroke: '#121417', 'stroke-width': 1 });
    const cone = el('g');
    el('circle', { cx, cy, r: 0.78 * R, fill: 'url(#cone)' }, cone);
    for (const f of [0.62, 0.46]) el('circle', { cx, cy, r: f * R, fill: 'none', stroke: '#1f2226', 'stroke-width': 1, opacity: 0.6 }, cone);
    el('circle', { cx, cy, r: 0.27 * R, fill: 'url(#cap)', stroke: '#1b1e22', 'stroke-width': 1 }, cone);
    for (const a of [45, 135, 225, 315]) {
      const r = a * Math.PI / 180;
      el('circle', { cx: cx + 0.95 * R * Math.cos(r), cy: cy + 0.95 * R * Math.sin(r), r: 0.035 * cw, fill: '#9aa2ab' });
    }
    // 진동수 표시창과 손잡이
    const ly = top + 0.74 * ch, lh = 0.15 * cw, lx = cx - 0.42 * cw, lw = 0.56 * cw;
    el('rect', { x: lx, y: ly, width: lw, height: lh, rx: 3, fill: '#16261c', stroke: '#0b120d', 'stroke-width': 1 });
    const lcd = el('text', { x: lx + lw / 2, y: ly + 0.74 * lh, 'text-anchor': 'middle', 'font-size': 0.12 * cw, 'font-weight': 600, fill: '#b9f3c8', 'font-variant-numeric': 'tabular-nums' });
    const kx = cx + 0.27 * cw, ky = ly + lh / 2, kr = 0.105 * cw;
    const knob = el('g', { style: 'cursor: ns-resize', 'data-knob': i });
    el('circle', { cx: kx, cy: ky, r: kr * 1.6, fill: '#ffffff', 'fill-opacity': 0 }, knob);
    el('circle', { cx: kx, cy: ky, r: kr, fill: 'url(#metal)', stroke: TONE[i], 'stroke-width': 2.5 }, knob);
    const mark = el('line', { x1: kx, y1: ky, x2: kx, y2: ky - 0.8 * kr, stroke: '#1a1a1a', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, knob);
    knob.addEventListener('pointerdown', ev => {
      ev.preventDefault(); $('scene').setPointerCapture(ev.pointerId);
      drag = { i, y0: k.toSvg(ev).y, f0: freq(i) };
    });
    const name = el('text', { x: cx, y: top - 12 * K, 'text-anchor': 'middle', 'font-size': 20 * K, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: TONE[i] });
    name.innerHTML = lab('f', i + 1);
    return { cx, cy, cone, lcd, kx, ky, mark };
  });

  // 가운데 진폭계(삼발이 받침대 위). 위의 둥근 그물망이 마이크이고 몸통의 바늘이 마이크에 닿은 소리의 진폭(0부터 2s_m까지)을 가리킨다.
  const mx = 0.5 * w, bw = Math.min((w < 500 ? 0.32 : 0.26) * w, 1.05 * cw), mr = 0.2 * bw, my = Math.max(0.24 * h, 100) + mr;
  const yb = my + 1.9 * mr, bh = 0.95 * bw, yl = yb + bh, sw = 3.5 * Math.sqrt(K);
  el('line', { x1: mx, y1: yl, x2: mx, y2: GY - 14 * K, stroke: '#4b5058', 'stroke-width': 4 * Math.sqrt(K) });
  for (const s of [-1, 0, 1]) el('line', { x1: mx, y1: GY - 16 * K, x2: mx + s * 26 * K, y2: GY, stroke: '#4b5058', 'stroke-width': sw, 'stroke-linecap': 'round' });
  el('path', { d: `M${mx - 0.18 * mr},${my + 0.8 * mr} L${mx + 0.18 * mr},${my + 0.8 * mr} L${mx + 0.32 * mr},${yb} L${mx - 0.32 * mr},${yb} Z`, fill: '#2d3137' });
  el('circle', { cx: mx, cy: my, r: mr, fill: 'url(#metal)', stroke: '#5e666e', 'stroke-width': 1.5 });
  for (let j = -3; j <= 3; j++) {
    const d = j * mr / 3.6, c = Math.sqrt(Math.max(0, mr * mr - d * d)) * 0.94;
    el('line', { x1: mx + d, y1: my - c, x2: mx + d, y2: my + c, stroke: '#7c858e', 'stroke-width': 0.8 });
    el('line', { x1: mx - c, y1: my + d, x2: mx + c, y2: my + d, stroke: '#7c858e', 'stroke-width': 0.8 });
  }
  el('rect', { x: mx - bw / 2, y: yb, width: bw, height: bh, rx: 0.1 * bw, fill: '#3a3f46', stroke: '#1f2226', 'stroke-width': 1.5 });
  const dx = mx - 0.42 * bw, dy = yb + 0.08 * bw, dw = 0.84 * bw, dh = 0.62 * bw;
  el('rect', { x: dx, y: dy, width: dw, height: dh, rx: 5, fill: 'url(#dial)' });
  const px = mx, py = dy + 0.9 * dh, R = 0.6 * dh, A = 50 * Math.PI / 180;
  const at = (q, r) => [px + r * Math.sin(-A + 2 * A * q), py - r * Math.cos(-A + 2 * A * q)];
  el('path', { d: `M${at(0, R)} A${R},${R} 0 0 1 ${at(1, R)}`, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 1.5 });
  for (let q = 0; q <= 1 + 1e-9; q += 0.125) {
    const [a1, b1] = at(q, R), [a2, b2] = at(q, R - (Math.abs(q * 4 - Math.round(q * 4)) < 1e-9 ? 8 : 4));
    el('line', { x1: a1, y1: b1, x2: a2, y2: b2, stroke: '#1a1a1a', 'stroke-width': 1.2 });
  }
  const fs = Math.max(13, 0.11 * bw);
  [['0', 0], ['s', 0.5], ['2s', 1]].forEach(([s, q]) => {
    const [a, b] = at(q, R + 0.75 * fs);
    el('text', { x: a, y: b + 0.3 * fs, 'text-anchor': 'middle', 'font-size': fs, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#1a1a1a' }).innerHTML = q ? lab(s, 'm') : '0';
  });
  el('text', { x: px, y: yb + 0.86 * bw, 'text-anchor': 'middle', 'font-size': fs * 1.05, 'font-weight': 600, fill: '#e9ecef' }).textContent = '진폭';
  const needle = el('line', { x1: px, y1: py, stroke: COLOR.c, 'stroke-width': 2.4, 'stroke-linecap': 'round' });
  el('circle', { cx: px, cy: py, r: 3.5, fill: '#1a1a1a' });
  S = { el, spk, needle, at, R, K };
  draw();
});

// 손잡이 끌기. 위로 3 px마다 1 Hz 오른다. 누르면 장면 svg가 포인터를 잡아, 다시 그려도 끌기가 이어진다.
let drag = null;
$('scene').addEventListener('pointermove', ev => {
  if (!drag || !S) return;
  const p = svgPoint(ev), f = Math.max(F_MIN, Math.min(F_MAX, Math.round(drag.f0 + (drag.y0 - p.y) / 3)));
  const id = drag.i ? 'f2' : 'f1';
  if (f !== Number($(id).value)) { $(id).value = f; $(id).dispatchEvent(new Event('input')); }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = null; });
function svgPoint(ev) { const svg = $('scene'), p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }

stage($('graphs'), k => {
  const panels = [
    { key: 's1', name: `${sym('s', '1')} / ${sym('s', 'm')}`, color: TONE[0] },
    { key: 's2', name: `${sym('s', '2')} / ${sym('s', 'm')}`, color: TONE[1] },
    { key: 's', name: `(${sym('s', '1')} + ${sym('s', '2')}) / ${sym('s', 'm')}`, color: COLOR.ink },
  ];
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels });
  for (const p of panels) G.range(p.key, -AMP, AMP);
  // 시간축 눈금(0.05 s마다). 공용 틀은 1 s 단위 눈금만 달기 때문에 같은 자리 계산으로 더한다.
  const L = 58, Rr = k.w - 24, top = 24, bottom = k.h - 40, ph = (bottom - top - 60) / 3;
  const gx = u => L + (Rr - L) * u / T_END;
  for (let i = 0; i < 3; i++) {
    const B = top + i * (ph + 30) + ph;
    for (let u = TICK; u <= T_END + 1e-9; u += TICK) {
      k.el('line', { x1: gx(u), y1: B, x2: gx(u), y2: B + 5, stroke: COLOR.ink });
      if (i === 2) k.el('text', { x: gx(u), y: B + 19, 'text-anchor': 'middle', 'font-size': 13, fill: '#555555' }).textContent = String(+u.toFixed(2));
    }
  }
  // 합성파 칸의 진폭 ±|2s_m cos ω′t| (빨간 점선)
  const T = top + 2 * (ph + 30), B = T + ph, pad = 0.08 * 2 * AMP;
  G.gx = gx; G.gy = v => B - (B - T) * (v + AMP + pad) / (2 * AMP + 2 * pad);
  G.env = [1, -1].map(() => k.el('polyline', { fill: 'none', stroke: COLOR.c, 'stroke-width': 2, 'stroke-dasharray': '7 5' }));
  envelope(); draw();
});

function envelope() {
  if (!G) return;
  const a = freq(0), b = freq(1);
  G.env.forEach((p, j) => {
    const pts = [];
    for (let i = 0; i <= 400; i++) { const u = T_END * i / 400; pts.push(`${G.gx(u).toFixed(1)},${G.gy((j ? -1 : 1) * Math.abs(beat(1, a, b, u).amp)).toFixed(1)}`); }
    p.setAttribute('points', pts.join(' '));
  });
}

function draw() {
  if (!S || !G) return;
  const a = freq(0), b = freq(1), n = Math.ceil(t * Math.max(a, b) * 24) + 1;
  const s1 = [], s2 = [], s = [];
  for (let i = 0; i <= n; i++) { const u = t * i / n; s1.push([u, wave(1, a, u)]); s2.push([u, wave(1, b, u)]); s.push([u, beat(1, a, b, u).s]); }
  G.draw({ s1, s2, s }, t);
  // 스피커 콘(앞으로 나오면 크게), 표시창, 손잡이 각도(200 Hz에서 −135°, 240 Hz에서 +135°)
  [a, b].forEach((f, i) => {
    const q = S.spk[i], sc = 1 + 0.07 * wave(1, f, t);
    q.cone.setAttribute('transform', `translate(${q.cx.toFixed(1)},${q.cy.toFixed(1)}) scale(${sc.toFixed(4)}) translate(${(-q.cx).toFixed(1)},${(-q.cy).toFixed(1)})`);
    q.lcd.textContent = `${f} Hz`;
    q.mark.setAttribute('transform', `rotate(${(-135 + 270 * (f - F_MIN) / (F_MAX - F_MIN)).toFixed(1)} ${q.kx.toFixed(1)} ${q.ky.toFixed(1)})`);
  });
  const [nx, ny] = S.at(Math.abs(beat(1, a, b, t).amp) / 2, S.R * 0.92);
  S.needle.setAttribute('x2', nx.toFixed(1)); S.needle.setAttribute('y2', ny.toFixed(1));
  $('tval').innerHTML = tex(`t = ${fmt(t, 3)}\\ \\mathrm{s}`);
  $('f1val').innerHTML = tex(`${a}\\ \\mathrm{Hz}`);
  $('f2val').innerHTML = tex(`${b}\\ \\mathrm{Hz}`);
  $('fbval').innerHTML = tex(`\\textcolor{#840025}{f_{beat} = ${beatFrequency(a, b)}\\ \\mathrm{Hz}}`);
  cond(b > a ? `${tex('f_2 > f_1')}이면 ${tex('f_{beat} = f_2 - f_1')}` : '');
  $('fval').innerHTML = tex(`\\tfrac12(f_1 + f_2) = ${fmt(heardFrequency(a, b), (a + b) % 2 ? 1 : 0)}\\ \\mathrm{Hz}`);
}

clock({
  step(dt) { t = Math.min(T_END, t + Math.max(0, dt)); draw(); return t < T_END; },   // 첫 프레임의 dt는 음수일 수 있다
  reset() { t = 0; draw(); },
  ended: () => t >= T_END,
});
for (const id of ['f1', 'f2']) $(id).addEventListener('input', () => { envelope(); draw(); tune(); });

// 소리. 버튼을 누를 때만 AudioContext를 만든다. 두 사인파를 같은 세기로 더해 낸다.
let audio = null;
const btn = $('sound');
function tune() { if (audio) audio.osc.forEach((o, i) => o.frequency.setTargetAtTime(freq(i), audio.ctx.currentTime, 0.01)); }
function soundOff() {
  if (!audio) return;
  const { ctx, master } = audio;
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
  setTimeout(() => ctx.close(), 300);
  audio = null; btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', '소리 켜기'); btn.title = '소리 켜기';
}
btn.addEventListener('click', () => {
  if (audio) return soundOff();
  const ctx = new AudioContext(), master = ctx.createGain();
  master.gain.value = 0; master.connect(ctx.destination);
  const osc = [0, 1].map(i => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq(i); g.gain.value = 0.18;
    o.connect(g).connect(master); o.start();
    return o;
  });
  master.gain.setTargetAtTime(1, ctx.currentTime, 0.03);
  audio = { ctx, master, osc };
  btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', '소리 끄기'); btn.title = '소리 끄기';
});
addEventListener('pagehide', soundOff);
document.addEventListener('visibilitychange', () => { if (document.hidden) soundOff(); });
