// 36장 "이중 슬릿 회절" 시뮬레이션. 폭 a인 슬릿 두 개가 중심 사이 거리 d만큼 떨어져 있다.
// 왼쪽은 정면에서 본 슬릿판(뒤에서 빛을 비춤)이고 a, d를 같은 배율로 그린다. 오른쪽 슬릿 아래 손잡이를 끌면 d, 오른쪽 가장자리 손잡이를 끌면 a가 바뀐다.
// 오른쪽 위 띠는 스크린 무늬이고 아래는 세기 I/I_m = cos²β (sin α/α)² (36.4.1), β = (πd/λ) sin θ (36.4.2), α = (πa/λ) sin θ (36.4.3)다.
// 점선은 회절 포락선 (sin α/α)²이다. 한 슬릿을 가리면 진폭이 절반이라 세기는 (1/4)(sin α/α)²인 단일 슬릿 무늬만 남는다. d는 a보다 작아지지 않는다.
import { doubleI, singleI, slitMin, brightInEnvelope } from './diffraction.js';
import { spectral, css, rgb255, raster, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';

const $ = id => document.getElementById(id);
const d = () => +$('d').value, a = () => +$('a').value, lam = () => +$('lam').value / 1000, cover = () => $('cover').checked;   // µm
const TH = 15, ROOM = 82;   // 그래프 각 범위 ±15°, 슬릿판 가로 µm
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380)), nar = w < 700;
  const xL = Math.round((nar ? 0.34 : 0.28) * w), x0 = xL + 34 * K, x1 = w - 16 * K, xc = (x0 + x1) / 2, gx = deg => xc + (x1 - x0) / 2 * deg / TH;
  const by0 = 14 * K, by1 = Math.round(by0 + (h - 60 * K) * 0.3), gy0 = by1 + 34 * K, gy1 = h - 40 * K, gyv = v => gy1 - (gy1 - gy0 - 8) * v;
  const pT = 136, pB = h - 16 * K, sc = (xL - 30) / ROOM, pm = xL / 2;   // 슬릿판 위아래, px/µm, 가운데
  el('defs').innerHTML = `
    <linearGradient id="d36-plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b434b"/><stop offset="0.5" stop-color="#5a646e"/><stop offset="1" stop-color="#2c3238"/></linearGradient>
    <linearGradient id="d36-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: '#f6f8fa' });
  el('rect', { x: 10, y: pT, width: xL - 20, height: pB - pT, rx: 6, fill: 'url(#d36-plate)', stroke: '#111' });
  const plate = el('g');
  // 스크린 띠와 그래프
  el('rect', { x: x0 - 6, y: by0 - 6, width: x1 - x0 + 12, height: by1 - by0 + 12, rx: 5, fill: 'url(#d36-steel)', stroke: '#111' });
  const band = raster(k, x0, by0, x1 - x0, by1 - by0, 1);
  el('rect', { x: x0, y: gy0, width: x1 - x0, height: gy1 - gy0, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const v of [0, 0.5, 1]) {
    el('line', { x1: x0 - 5, y1: gyv(v), x2: x0, y2: gyv(v), stroke: COLOR.ink });
    el('text', { x: x0 - 8, y: gyv(v) + 4.5 * K, 'text-anchor': 'end', 'font-size': 13 * K, fill: '#444' }).textContent = String(v);
  }
  for (let v = -TH; v <= TH; v += 5) {
    el('line', { x1: gx(v), y1: gy1, x2: gx(v), y2: gy1 + 5, stroke: COLOR.ink });
    el('text', { x: gx(v), y: gy1 + 18 * K, 'text-anchor': 'middle', 'font-size': 13 * K, fill: '#444' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: x1, y: gy1 + 34 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">θ</tspan> (°)';
  el('text', { x: x0 + 6, y: gy0 - 8 * K, 'font-size': 15 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">m</tspan>';
  const env = el('polyline', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
  const curve = el('polyline', { fill: 'none', stroke: COLOR.c, 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  const lab = { a: sym(el, '#ffffff', 'a', '', 18 * K), d: sym(el, '#ffffff', 'd', '', 18 * K) };
  lab.a.setAttribute('stroke', '#1a1a1a'); lab.d.setAttribute('stroke', '#1a1a1a');
  const gd = el('circle', { r: 8 * K, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5 });
  const ga = el('rect', { width: 12 * K, height: 22 * K, rx: 3, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5 });
  const val = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input')); };
  draggable($('scene'), gd, k.toSvg, { cursor: 'ew-resize', move(p) { const v = Math.round(Math.max(2, Math.min(60, (p.x - pm) / sc * 2)) * 20) / 20; if (Math.abs(v - d()) > 1e-9) val('d', v); } });
  draggable($('scene'), ga, k.toSvg, { cursor: 'ew-resize', move(p) { const v = Math.round(Math.max(1, Math.min(20, ((p.x - pm) / sc - d() / 2) * 2)) * 20) / 20; if (Math.abs(v - a()) > 1e-9) val('a', v); } });
  S = { k, el, K, w, h, xL, x0, x1, gx, by0, by1, gy0, gy1, gyv, pT, pB, sc, pm, plate, band, env, curve, lab, gd, ga };
  update();
});

function slits() {
  const { el, K, plate, sc, pm, pT, pB, lab } = S, col = css(spectral(+$('lam').value)), aw = a() * sc, half = d() * sc / 2;
  plate.replaceChildren();
  const sT = pT + (pB - pT) * 0.2, sB = pB - (pB - pT) * 0.22;
  for (const [i, cx] of [[1, pm - half], [2, pm + half]]) {
    const off = i === 1 && cover();
    el('rect', { x: cx - aw / 2 - 3, y: sT - 3, width: aw + 6, height: sB - sT + 6, fill: col, opacity: off ? 0 : 0.25 }, plate);
    el('rect', { x: cx - aw / 2, y: sT, width: aw, height: sB - sT, fill: off ? '#1f2428' : col, stroke: '#000000', 'stroke-width': 0.8 }, plate);
    if (off) el('rect', { x: cx - aw / 2 - 6, y: sT - 8, width: aw + 12, height: sB - sT + 16, rx: 3, fill: '#15181b', stroke: '#000', opacity: 0.95 }, plate);
  }
  const yA = sT - 14 * K, yD = sB + 16 * K, xr = pm + half;
  el('path', { d: `M${xr - aw / 2},${yA - 5}v10M${xr - aw / 2},${yA}H${xr + aw / 2}M${xr + aw / 2},${yA - 5}v10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, plate);
  el('path', { d: `M${pm - half},${yD - 5}v10M${pm - half},${yD}H${pm + half}M${pm + half},${yD - 5}v10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, plate);
  S.k.set(lab.a, { x: xr + Math.max(aw / 2, 6) + 14 * K, y: yA + 6 * K });
  S.k.set(lab.d, { x: pm, y: yD + 22 * K });
  S.k.set(S.gd, { cx: xr, cy: sB - 14 * K });
  S.k.set(S.ga, { x: xr + aw / 2 - 6 * K, y: (sT + sB) / 2 - 11 * K });
}

function pattern() {
  const { band, x0, x1, gx, gyv, env, curve } = S, col = spectral(+$('lam').value), W = x1 - x0, l = lam();
  const I = deg => { const th = deg * Math.PI / 180; return cover() ? singleI(a(), l, th) / 4 : doubleI(d(), a(), l, th); };
  const row = [];
  for (let c = 0; c < band.cw; c++) row.push(rgb255(col, I(((c + 0.5) / W * 2 - 1) * TH)));
  for (let r = 0; r < band.ch; r++) for (let c = 0; c < band.cw; c++) { const i = 4 * (r * band.cw + c), o = row[c]; band.data[i] = o[0]; band.data[i + 1] = o[1]; band.data[i + 2] = o[2]; band.data[i + 3] = 255; }
  band.put();
  const pc = [], pe = [];
  for (let X = x0; X <= x1; X += 0.5) { const deg = (X - (x0 + x1) / 2) / (W / 2) * TH; pc.push(`${X},${gyv(I(deg)).toFixed(1)}`); pe.push(`${X},${gyv(singleI(a(), l, deg * Math.PI / 180)).toFixed(1)}`); }
  curve.setAttribute('points', pc.join(' ')); env.setAttribute('points', pe.join(' '));
  env.style.display = cover() ? 'none' : '';
}

function update() {
  if (!S) return;
  slits(); pattern();
  const q = slitMin(1, a(), lam());
  $('dval').innerHTML = tex(`${sig(d())}\\ \\mathrm{\\mu m}`);
  $('aval').innerHTML = tex(`${sig(a())}\\ \\mathrm{\\mu m}`);
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('ratio').innerHTML = tex(`d/a = ${sig(d() / a())}`);
  $('count').style.display = cover() ? 'none' : '';
  $('count').innerHTML = `중앙 포락선 안 밝은 무늬 ${brightInEnvelope(d(), a())}개`;
  $('th1').innerHTML = `첫 회절 극소 ${q === null ? '없음' : tex(`\\theta = ${sig(q * 180 / Math.PI)}{}^\\circ`)}`;
}

// d는 a보다 작아지지 않는다. 한쪽을 넘기면 다른 쪽을 같이 옮긴다.
$('d').addEventListener('input', () => { if (d() < a()) $('a').value = d(); update(); });
$('a').addEventListener('input', () => { if (a() > d()) $('d').value = a(); update(); });
$('lam').addEventListener('input', update);
$('cover').addEventListener('change', update);
