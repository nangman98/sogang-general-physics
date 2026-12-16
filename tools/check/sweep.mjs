// 시뮬레이션마다 재생·처음으로·slider 양 끝·체크·선택을 실제로 조작해 반응을 잰다.
// node sweep.mjs <outdir> <url>...
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
const [outDir, ...urls] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9600 + Math.floor(Math.random() * 90), profile = `/tmp/sweep_${port}`;
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = t => new Promise(r => setTimeout(r, t));
let targets;
for (let i = 0; i < 50 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const waiting = new Map(); let errors = [];
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m.result); waiting.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split('\n')[0]); });
const send = (method, params = {}) => new Promise(r => { const k = ++id; waiting.set(k, r); ws.send(JSON.stringify({ id: k, method, params })); });
const run = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result?.value; };
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1288, height: 676, deviceScaleFactor: 1, mobile: false });
const STATE = `(() => {
  const h = s => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
  const sc = document.getElementById('scene'), gr = document.getElementById('graphs');
  const reads = [...document.querySelectorAll('.readout, .bar .read')].map(e => e.textContent.trim()).join(' | ');
  let bad = [];
  for (const el of document.querySelectorAll('svg *')) for (const a of el.attributes) if (/NaN|Infinity/.test(a.value)) { bad.push(el.tagName + '.' + a.name); if (bad.length > 3) break; }
  const txt = document.body.innerText; const badTxt = (txt.match(/NaN|Infinity|undefined|null/g) || []).length;
  return { scene: sc ? h(sc.innerHTML) : 0, graphs: gr ? h(gr.innerHTML) : 0, reads, bad, badTxt, t: (document.getElementById('tval') || {}).textContent };
})()`;
const report = [];
for (const url of urls) {
  errors = [];
  const name = url.split('/chapters/')[1].replace('/', '_').replace('.html', '');
  await send('Page.navigate', { url }); await sleep(1800);
  const r = { name, issues: [], notes: [] };
  const s0 = await run(STATE);
  const hasPlay = await run(`!!document.getElementById('play') && getComputedStyle(document.getElementById('play')).display !== 'none'`);
  if (hasPlay) {
    await run(`document.getElementById('play').click()`); await sleep(1500);
    const s1 = await run(STATE);
    if (s1.scene === s0.scene) r.issues.push('재생해도 장면 변화 없음');
    if (s0.graphs && s1.graphs === s0.graphs) r.notes.push('재생해도 그래프 변화 없음');
    if (s1.reads === s0.reads) r.notes.push('재생해도 측정값 변화 없음');
    await run(`(() => { const b = document.getElementById('play'); if (b.getAttribute('aria-label') === '멈춤') b.click(); })()`);
    await sleep(200);
    const sp = await run(STATE); await sleep(500); const sp2 = await run(STATE);
    if (sp.scene !== sp2.scene) r.issues.push('멈춤 뒤에도 장면이 움직임');
    if (await run(`!!document.getElementById('reset')`)) {
      await run(`document.getElementById('reset').click()`); await sleep(400);
      const sr = await run(STATE);
      if (sr.t !== s0.t) r.issues.push(`처음으로 뒤 시간 ${sr.t} (처음 ${s0.t})`);
      if (sr.scene !== s0.scene) r.notes.push('처음으로 뒤 장면이 처음과 다름');
    }
  } else r.notes.push('재생 단추 없음');
  // slider 양 끝
  const sliders = await run(`[...document.querySelectorAll('input[type=range]')].map(e => ({ id: e.id, min: e.min, max: e.max, v: e.value }))`);
  r.sliders = sliders.map(s => `${s.id} ${s.min}–${s.max} (${s.v})`);
  for (const s of sliders) {
    const set = v => run(`(() => { const e = document.getElementById(${JSON.stringify(s.id)}); e.value = ${JSON.stringify(String(v))}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const base = await run(STATE);
    await set(s.min); await sleep(250); const lo = await run(STATE);
    await set(s.max); await sleep(250); const hi = await run(STATE);
    if (lo.scene === hi.scene && lo.reads === hi.reads && lo.graphs === hi.graphs) r.issues.push(`slider ${s.id} 양 끝에서 아무것도 안 바뀜`);
    for (const [tag, st] of [['min', lo], ['max', hi]]) {
      if (st.bad.length) r.issues.push(`slider ${s.id}=${tag} 에서 SVG 속성 NaN (${st.bad.join(',')})`);
      if (st.badTxt > base.badTxt) r.issues.push(`slider ${s.id}=${tag} 에서 글자 NaN/undefined`);
    }
    if (hasPlay) { // 끝값에서 재생
      await run(`document.getElementById('play').click()`); await sleep(1200);
      const hp = await run(STATE);
      if (hp.bad.length) r.issues.push(`slider ${s.id}=max 재생 중 SVG NaN`);
      await run(`(() => { const b = document.getElementById('play'); if (b.getAttribute('aria-label') === '멈춤') b.click(); })()`);
      await run(`document.getElementById('reset') && document.getElementById('reset').click()`);
    }
    await set(s.v); await sleep(150);
  }
  // 체크 상자와 선택
  const checks = await run(`[...document.querySelectorAll('input[type=checkbox], input[type=radio]')].map(e => e.id || e.name + '=' + e.value)`);
  for (const c of checks) {
    const before = await run(STATE);
    await run(`(() => { const e = document.getElementById(${JSON.stringify(c)}) || [...document.querySelectorAll('input')].find(x => (x.name + '=' + x.value) === ${JSON.stringify(c)}); e.click(); })()`); await sleep(300);
    const after = await run(STATE);
    if (after.scene === before.scene && after.reads === before.reads && after.graphs === before.graphs) r.issues.push(`체크/라디오 ${c} 눌러도 변화 없음`);
    await run(`(() => { const e = document.getElementById(${JSON.stringify(c)}); if (e && e.type === 'checkbox') e.click(); })()`); await sleep(150);
  }
  const selects = await run(`[...document.querySelectorAll('select')].filter(e => e.id !== 'speed').map(e => ({ id: e.id, n: e.options.length }))`);
  for (const s of selects) {
    const before = await run(STATE);
    await run(`(() => { const e = document.getElementById(${JSON.stringify(s.id)}); e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('input', { bubbles: true })); })()`); await sleep(300);
    const after = await run(STATE);
    if (after.scene === before.scene && after.reads === before.reads) r.issues.push(`선택 ${s.id} 바꿔도 변화 없음`);
  }
  const btns = await run(`[...document.querySelectorAll('.bar button, .stagewrap button')].filter(b => !['play','reset'].includes(b.id)).map(b => b.id || b.textContent.trim())`);
  if (btns.length) r.notes.push('다른 단추 ' + btns.join(', '));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${outDir}/${name}.png`, Buffer.from(shot.data, 'base64'));
  if (errors.length) r.issues.push('예외 ' + [...new Set(errors)].join(' | '));
  report.push(r);
  console.log(`${name.padEnd(24)} ${r.issues.length ? '✗ ' + r.issues.join(' / ') : '✓'}${r.notes.length ? '   (' + r.notes.join(', ') + ')' : ''}`);
}
writeFileSync(`${outDir}/sweep.json`, JSON.stringify(report, null, 1));
ws.close(); chrome.kill(); await sleep(300); rmSync(profile, { recursive: true, force: true });
