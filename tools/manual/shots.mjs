// 매뉴얼에 넣는 사이트 화면 캡처를 다시 찍는다. 사이트 폴더 맨 위에서
//   node tools/manual/shots.mjs            모두
//   node tools/manual/shots.mjs sim bar    이름을 준 것만
// 결과는 manual/img/<이름>.webp 이다. 번호 동그라미와 주황 테두리는 찍기 전에 화면 위에 얹는다.
// manual-web 은 웹 매뉴얼 화면이라 node tools/build_manual.mjs --web 을 먼저 돌린 뒤 찍는다.
// 프로그램 화면(VS Code, GitHub Desktop 등)은 사람이 찍어 manual/img/tools/ 에 넣는다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium, devices } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'manual/img');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const conv = await browser.newPage();
const sleep = t => new Promise(r => setTimeout(r, t));

// 번호 동그라미(채움 #E69F00, 검정 테두리)와 주황 테두리. marks = [{ sel, n, nth, pad, pos: 'tl'|'tr'|'bl'|'br', dx, dy, box, text }]. text 는 요소 대신 글자가 차지한 곳을 감싼다
async function annotate(page, marks) {
  await page.evaluate(marks => {
    document.getElementById('__ann')?.remove();
    const layer = document.createElement('div');
    layer.id = '__ann';
    Object.assign(layer.style, { position: 'absolute', left: '0', top: '0', width: '0', height: '0', zIndex: 99999, pointerEvents: 'none' });
    document.body.appendChild(layer);
    for (const m of marks) {
      const el = document.querySelectorAll(m.sel)[m.nth ?? 0];
      if (!el) throw new Error(`없는 요소 ${m.sel}`);
      let r = el.getBoundingClientRect(); const p = m.pad ?? 4;
      if (m.text) { const rg = document.createRange(); rg.selectNodeContents(el); r = rg.getBoundingClientRect(); }
      const x = r.left + scrollX - p, y = r.top + scrollY - p, w = r.width + 2 * p, h = r.height + 2 * p;
      if (m.box !== false) {
        const b = document.createElement('div');
        Object.assign(b.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, border: '3px solid #E69F00', borderRadius: '6px', boxSizing: 'border-box' });
        layer.appendChild(b);
      }
      const pos = m.pos ?? 'tl', n = document.createElement('div');
      let bx = (pos.includes('r') ? x + w : x) - 13 + (m.dx ?? 0), by = (pos.includes('b') ? y + h : y) - 13 + (m.dy ?? 0);
      bx = Math.max(scrollX + 2, Math.min(scrollX + innerWidth - 30, bx)); by = Math.max(scrollY + 2, by);
      n.textContent = m.n;
      Object.assign(n.style, { position: 'absolute', left: `${bx}px`, top: `${by}px`, width: '26px', height: '26px', borderRadius: '50%', background: '#E69F00', border: '2px solid #1a1a1a', color: '#1a1a1a', font: '700 15px/22px Pretendard, -apple-system, sans-serif', textAlign: 'center', boxSizing: 'border-box' });
      layer.appendChild(n);
    }
  }, marks);
}
// 캡처를 webp 로 저장한다(브라우저의 canvas 로 바꾼다).
async function save(buf, name) {
  const url = await conv.evaluate(async b64 => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.9);
  }, buf.toString('base64'));
  fs.writeFileSync(path.join(OUT, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`manual/img/${name}.webp`);
}
// 캡처 여러 장을 옆으로 나란히 붙여 한 장으로 저장한다.
async function saveSide(bufs, name, gap = 60) {
  const url = await conv.evaluate(async ([list, gap]) => {
    const imgs = await Promise.all(list.map(async b => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); return i; }));
    const c = document.createElement('canvas'), H = Math.max(...imgs.map(i => i.height));
    c.width = imgs.reduce((s, i) => s + i.width, 0) + gap * (imgs.length + 1); c.height = H + 2 * gap;
    const g = c.getContext('2d'); g.fillStyle = '#eef0f3'; g.fillRect(0, 0, c.width, c.height);
    let x = gap;
    for (const i of imgs) { g.fillStyle = '#1a1a1a'; g.fillRect(x - 6, gap - 6, i.width + 12, i.height + 12); g.drawImage(i, x, gap); x += i.width + gap; }
    return c.toDataURL('image/webp', 0.9);
  }, [bufs.map(b => b.toString('base64')), gap]);
  fs.writeFileSync(path.join(OUT, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`manual/img/${name}.webp`);
}
// 요소 여러 개를 감싸는 사각형(여백 pad)
async function around(page, sels, pad = 16) {
  return page.evaluate(([sels, pad]) => {
    const rs = sels.map(s => document.querySelector(s).getBoundingClientRect());
    const x = Math.max(0, Math.min(...rs.map(r => r.left)) - pad), y = Math.max(0, Math.min(...rs.map(r => r.top)) - pad);
    return { x, y, width: Math.min(innerWidth - x, Math.max(...rs.map(r => r.right)) - x + pad), height: Math.max(...rs.map(r => r.bottom)) - y + pad };
  }, [sels, pad]);
}
async function open(url, { width = 1440, height = 790, scale = 2, device } = {}) {
  const ctx = await browser.newContext(device ? devices[device] : { viewport: { width, height }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  await page.goto(url.startsWith('file:') ? url : BASE + url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(400);
  return page;
}
const setVal = (page, id, v) => page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [id, v]);

const SHOTS = {
  async index() {
    const p = await open('index.html');
    await annotate(p, [{ sel: '.bar input', n: 1 }, { sel: '.seg', n: 2 }, { sel: '.toc', n: 3, pad: -4 }, { sel: '.chapter h3', n: 4 }, { sel: '.card .pic', n: 5 },
      { sel: '.card h4 a', n: 6, pos: 'tr', text: true }, { sel: '.card .go', n: 7, pos: 'br' }]);
    await save(await p.screenshot(), 'index');
  },
  async theory() {
    const p = await open('chapters/ch05/index.html');
    await annotate(p, [{ sel: 'h1', n: 1, text: true }, { sel: '.page.two p', n: 2 }, { sel: '.eq-tex', n: 3 }, { sel: '.eq-no', n: 4, pos: 'tr' }, { sel: 'ul.pts', n: 5 },
      { sel: '.fig img', n: 6 }, { sel: '.next a', n: 7, text: true }, { sel: 'a.back', n: 8, pos: 'tr', text: true }]);
    await save(await p.screenshot(), 'theory');
  },
  async sim() {
    const p = await open('chapters/ch05/law-sim.html');
    await p.click('#play'); await sleep(1500); await p.click('#play');
    await annotate(p, [{ sel: 'h1', n: 1 }, { sel: '.sim-head .eq', n: 2 }, { sel: '.sim-head .next', n: 3, pos: 'tr' }, { sel: '#scene', n: 4 }, { sel: '.readout', n: 5, pos: 'tr' },
      { sel: '#play', n: 6 }, { sel: 'label[for=F]', n: 7 }, { sel: '#graphs', n: 8 }]);
    await save(await p.screenshot(), 'sim');
  },
  async bar() {
    const p = await open('chapters/ch21/coulomb-sim.html');
    await p.click('#rec');
    for (const r of [10, 14, 20, 26, 32, 40, 50]) { await setVal(p, 'r', r); await sleep(450); }
    await p.click('#rec');
    await annotate(p, [{ sel: '#reset', n: 1 }, { sel: '#rec', n: 2 }, { sel: 'label[for=q1]', n: 3 }, { sel: 'label[for=r]', n: 4 }, { sel: 'label[for=axis]', n: 5 },
      { sel: 'label[for=ref]', n: 6 }, { sel: '#graphs', n: 7 }, { sel: '.readout', n: 8, pos: 'tr' }]);
    await save(await p.screenshot(), 'bar');
  },
  async recording() {
    const p = await open('chapters/ch21/coulomb-sim.html');
    await p.click('#rec');
    for (const r of [12, 18, 24]) { await setVal(p, 'r', r); await sleep(450); }
    await annotate(p, [{ sel: '#rec', n: 1 }]);
    await save(await p.screenshot({ clip: await around(p, ['.bar'], 18) }), 'recording');
  },
  async slider() {
    const p = await open('chapters/ch05/law-sim.html');
    await annotate(p, [{ sel: 'label[for=F]', n: 1 }, { sel: 'label[for=m]', n: 2 }, { sel: 'label[for=strobe]', n: 3 }, { sel: 'label[for=speed]', n: 4 }]);
    await save(await p.screenshot({ clip: await around(p, ['.bar'], 14) }), 'slider');
  },
  async 'eq-pair'() {
    const a = await open('chapters/ch05/index.html');
    await save(await a.screenshot({ clip: await around(a, ['.eq'], 4) }), 'eq-theory');
    const b = await open('chapters/ch05/law-sim.html');
    await save(await b.screenshot({ clip: await around(b, ['.sim-head'], 10) }), 'eq-sim');
  },
  async 'blank-math'() {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 790 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.route('**/chapters/ch05/index.html', async route => {
      const r = await route.fetch(); const s = (await r.text()).replace('\\vec F_{\\text{net}} = 0', '\\frac{a}{b');
      await route.fulfill({ response: r, body: s });
    });
    await p.goto(`${BASE}chapters/ch05/index.html`, { waitUntil: 'networkidle' }); await sleep(400);
    await annotate(p, [{ sel: '.page.two p', n: 1 }, { sel: '.eq', n: 2 }, { sel: 'ul.pts', n: 3 }]);
    await save(await p.screenshot(), 'blank-math');
  },
  async 'file-open'() {
    const p = await open(`file://${ROOT}/chapters/ch05/law-sim.html`);
    await annotate(p, [{ sel: '.sim-head h1', n: 1, box: false, pos: 'tr', dx: 30 }, { sel: '#scene', n: 2 }]);
    await save(await p.screenshot(), 'file-open');
  },
  async mobile() {
    const p = await open('chapters/ch05/index.html', { width: 390, height: 844 });
    const q = await open('chapters/ch05/law-sim.html', { width: 390, height: 844 });
    await saveSide([await p.screenshot(), await q.screenshot()], 'mobile');
  },
  async 'manual-web'() {
    const p = await open('manual/install.html', { width: 1440, height: 860 });
    await p.evaluate(() => { localStorage.setItem('manual-os', 'Windows'); });
    await p.reload({ waitUntil: 'networkidle' }); await sleep(300);
    // 입력 상자(복사 단추)가 든 첫 탭 묶음을 화면 가운데쯤에 둔다.
    await p.evaluate(() => {
      const g = [...document.querySelectorAll('.tabs')].find(x => x.querySelector('.tab.on .copy'));
      g.querySelector('.tabbar').dataset.shot = 'tabbar'; g.querySelector('.tab.on .copy').dataset.shot = 'copy';
      scrollTo(0, g.getBoundingClientRect().top + scrollY - 300);
    });
    await sleep(300);
    await annotate(p, [{ sel: '.side', n: 1, pad: -4 }, { sel: '.search', n: 2 }, { sel: '[data-shot=tabbar]', n: 3 }, { sel: '[data-shot=copy]', n: 4, pos: 'tr' }, { sel: '.toc', n: 5, pad: -4 }]);
    await save(await p.screenshot(), 'manual-web');
  },
};
const want = process.argv.slice(2);
for (const [name, fn] of Object.entries(SHOTS)) if (!want.length || want.includes(name)) await fn();
await browser.close();
server.close();
