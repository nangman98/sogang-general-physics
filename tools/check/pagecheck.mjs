// 이론 쪽 점검. 1440x790, 1288x676 에서 세로 스크롤과 가로 넘침, 390x844 에서 가로 넘침, KaTeX 오류, 그림 로드 실패, 예외를 재고 앞 두 크기 캡처를 남긴다.
// node pagecheck.mjs <outdir> <url>...   (Chrome 은 이 스크립트가 띄운 것만 끈다)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
const [outDir, ...urls] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9700 + Math.floor(Math.random() * 280), profile = `/tmp/pagecheck_${port}`;
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = t => new Promise(r => setTimeout(r, t));
let targets;
for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const waiting = new Map(); let errors = [];
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m.result); waiting.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split('\n')[0]);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) errors.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); });
const send = (method, params = {}) => new Promise(r => { const k = ++id;
  const timer = setTimeout(() => { if (waiting.has(k)) { waiting.delete(k); errors.push(`응답 없음 ${method}`); r({}); } }, 20000);
  waiting.set(k, v => { clearTimeout(timer); r(v); }); ws.send(JSON.stringify({ id: k, method, params })); });
const run = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result?.value; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const VIEWS = [[1440, 790, true], [1288, 676, true], [390, 844, false]];
const report = []; let bad = 0;
for (const url of urls) {
  const name = (url.split('/chapters/')[1] || url).replace('/', '_').replace('.html', '');
  const r = { name, issues: [] };
  for (const [w, h, oneScreen] of VIEWS) {
    errors = [];
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
    await send('Page.navigate', { url: url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now() }); await sleep(1500);
    const s = await run(`(() => { const d = document.documentElement;
      return { sh: d.scrollHeight, sw: d.scrollWidth, ih: innerHeight, iw: innerWidth,
        kerr: document.querySelectorAll('.katex-error').length, tex: document.querySelectorAll('[data-tex]').length, kat: document.querySelectorAll('.katex').length,
        red: document.querySelectorAll('.eq-tex').length,
        imgBad: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src')),
        txtBad: (document.body.innerText.match(/NaN|undefined|Infinity/g) || []).length,
        wide: [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 3).map(e => e.tagName + '.' + e.className) }; })()`);
    const tag = `${w}x${h}`;
    if (oneScreen && s.sh > s.ih + 1) r.issues.push(`${tag} 세로 스크롤 ${s.sh} > ${s.ih}`);
    if (s.sw > s.iw + 1) r.issues.push(`${tag} 가로 넘침 ${s.sw} > ${s.iw} (${s.wide.join(', ')})`);
    if (s.kerr) r.issues.push(`${tag} KaTeX 오류 ${s.kerr}`);
    if (s.kat < s.tex) r.issues.push(`${tag} 수식 ${s.tex}개 중 ${s.kat}개만 그려짐`);
    if (s.red !== 1) r.issues.push(`${tag} 빨간 식 줄 ${s.red}개`);
    if (s.imgBad.length) r.issues.push(`${tag} 그림 로드 실패 ${s.imgBad.join(', ')}`);
    if (s.txtBad) r.issues.push(`${tag} 글자 NaN/undefined ${s.txtBad}`);
    if (errors.length) r.issues.push(`${tag} 오류 ${[...new Set(errors)].join(' / ')}`);
    if (oneScreen) { const shot = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${outDir}/${name}_${w}.png`, Buffer.from(shot.data, 'base64')); }
  }
  bad += r.issues.length; report.push(r);
  console.log(r.issues.length ? `✗ ${name}\n  ${r.issues.join('\n  ')}` : `✓ ${name}`);
}
writeFileSync(`${outDir}/pagecheck.json`, JSON.stringify(report, null, 1));
console.log(`pages ${urls.length} issues ${bad}`);
ws.close(); chrome.kill(); await sleep(400); rmSync(profile, { recursive: true, force: true });
process.exit(0);
