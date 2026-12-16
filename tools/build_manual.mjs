// 매뉴얼 만들기. 사이트 폴더 맨 위에서
//   node tools/build_manual.mjs          웹 매뉴얼(manual/*.html)과 PDF 두 권
//   node tools/build_manual.mjs --web    웹 매뉴얼만 (PDF를 만들지 않아 빠르다)
// 원고는 manual/src/*.md, 쪽 순서와 묶음은 manual/src/nav.json 이다.
// PDF는 manual/관리_매뉴얼.pdf(모든 쪽)와 manual/설치_안내.pdf(server-install 쪽만)다.
// 필요한 것  pandoc 3 이상(https://pandoc.org), Node 20 이상, PDF를 만들 때만 Playwright(npm install playwright 뒤 npx playwright install chromium)
// 원고 쓰는 법은 manual/src/this-manual.md 에 있다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAN = path.join(ROOT, 'manual'), SRC = path.join(MAN, 'src');
const { default: katex } = await import(pathToFileURL(path.join(ROOT, 'vendor/katex/katex.mjs')).href);
const WEB_ONLY = process.argv.includes('--web');
const TITLE = '서강대 일반물리 시뮬레이션 관리 매뉴얼';
const SITE = 'https://nangman98.github.io/sogang-general-physics/';
const today = new Date().toISOString().slice(0, 10);

const nav = JSON.parse(fs.readFileSync(path.join(SRC, 'nav.json'), 'utf8'));
const order = nav.flatMap(g => g.pages.map(slug => ({ slug, group: g.group })));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const plain = h => unesc(h.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// 부록 "쪽과 파일 목록" 표. chapters/chapters.json 과 이론 쪽 파일에서 만든다.
function pageMap() {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'chapters/chapters.json'), 'utf8'));
  const rows = ['| 장 | 쪽 이름 (목차 카드) | 이론 쪽 파일 | 시뮬레이션 파일 |', '|---|---|---|---|'];
  for (const [k, v] of Object.entries(c)) v.pages.forEach((p, i) => {
    const dir = `chapters/ch${String(k).padStart(2, '0')}`, s = fs.readFileSync(path.join(ROOT, dir, p), 'utf8');
    const title = s.match(/card-title" content="([^"]+)"/)[1], sim = s.match(/href="([^"]*sim\.html)"/);
    rows.push(`| ${i === 0 ? `${Number(k)}장 ${v.ko}` : ''} | ${title} | \`${dir}/${p}\` | ${sim ? `\`${sim[1]}\`` : ''} |`);
  });
  return rows.join('\n');
}

// 원고 하나 읽기. 맨 위 --- 사이의 title, lead 를 읽는다.
function readPage({ slug, group }) {
  const raw = fs.readFileSync(path.join(SRC, `${slug}.md`), 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = {};
  if (m) for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  if (!meta.title) throw new Error(`manual/src/${slug}.md 맨 위에 title 이 없다`);
  let body = m ? raw.slice(m[0].length) : raw;
  body = body.replace('<!-- PAGEMAP -->', pageMap);
  let html = execFileSync('pandoc', ['-f', 'markdown-tex_math_dollars', '-t', 'html5', '--wrap=none'], { input: body, maxBuffer: 64 << 20 }).toString();
  // pandoc 이 코드 줄마다 다는 빈 링크와 번호를 뗀다.
  html = html.replace(/<a href="#cb\d+-\d+" aria-hidden="true" tabindex="-1"><\/a>/g, '').replace(/<span id="cb\d+-\d+">/g, '<span>').replace(/ id="cb\d+"/g, '');
  // 검색용 글에는 수식을 TeX 글 그대로 둔다.
  const text = html.replace(/<(span|div)[^>]*? data-tex="([^"]*)"[^>]*><\/\1>/g, (_, t, tex) => ` ${tex} `);
  // 수식은 미리 그려 둔다(웹에서 프로그램 없이 보이고 PDF에도 그대로 나온다).
  html = html.replace(/<(span|div)([^>]*?) data-tex="([^"]*)"([^>]*)><\/\1>/g, (_, tag, a, tex, b) =>
    `<${tag}${a}${b}>${katex.renderToString(unesc(tex), { throwOnError: true, displayMode: tag === 'div' })}</${tag}>`);
  const heads = [...html.matchAll(/<h([23]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)].map(h => ({ level: +h[1], id: h[2], text: plain(h[3]) }));
  return { slug, group, title: meta.title, lead: meta.lead ?? '', html, text, heads };
}
const pages = order.map(readPage);
const bySlug = Object.fromEntries(pages.map(p => [p.slug, p]));

// 링크 점검. 매뉴얼 쪽끼리의 링크, 쪽 안 위치(#), 그림 파일, 사이트 파일 링크가 모두 있어야 한다.
const problems = [];
for (const p of pages) {
  const ids = new Set([...p.html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
  // 코드 안의 글(href="…" 같은 예)은 링크가 아니므로 빼고 본다.
  const live = p.html.replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<code[\s\S]*?<\/code>/g, '');
  for (const [, href] of live.matchAll(/<a [^>]*?href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [file, hash] = href.split('#');
    if (!file) { if (hash && !ids.has(decodeURIComponent(hash))) problems.push(`${p.slug}.md  #${hash} 가 이 쪽에 없다`); continue; }
    if (file.startsWith('../')) { if (!fs.existsSync(path.join(MAN, file))) problems.push(`${p.slug}.md  ${href} 파일이 없다`); continue; }
    const t = bySlug[file.replace(/\.html$/, '')];
    if (!t) { problems.push(`${p.slug}.md  ${href} 쪽이 없다`); continue; }
    if (hash && !new RegExp(` id="${hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(t.html)) problems.push(`${p.slug}.md  ${href} 의 #${hash} 가 없다`);
  }
  for (const [, src] of p.html.matchAll(/<img[^>]* src="([^"]+)"/g)) if (!fs.existsSync(path.join(MAN, src))) problems.push(`${p.slug}.md  그림 ${src} 가 없다`);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

// ---------- 웹 매뉴얼 ----------
const sidebar = cur => nav.map(g => `<div class="nav-group"><div class="nav-title">${esc(g.group)}</div><ul>${g.pages.map(s =>
  `<li><a href="${s}.html"${s === cur ? ' class="on" aria-current="page"' : ''}>${esc(bySlug[s].title)}</a></li>`).join('')}</ul></div>`).join('');

function webPage(p, i) {
  const prev = pages[i - 1], next = pages[i + 1];
  const toc = p.heads.length ? `<nav class="toc" aria-label="이 쪽의 차례"><div class="toc-title">이 쪽의 차례</div><ul>${p.heads.map(h =>
    `<li class="l${h.level}"><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ul></nav>` : '';
  const body = p.html.replace(/<h([23]) id="([^"]+)"([^>]*)>([\s\S]*?)<\/h\1>/g, (_, l, id, a, t) => `<h${l} id="${id}"${a}>${t}<a class="anchor" href="#${id}" aria-label="이 제목으로 가는 링크">#</a></h${l}>`);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} · 관리 매뉴얼</title>
<link rel="stylesheet" href="../vendor/katex/katex.min.css">
<link rel="stylesheet" href="assets/manual.css">
</head>
<body>
<header class="top">
<button class="menu" aria-label="차례 열기">☰</button>
<a class="brand" href="index.html"><span class="brand-mark">일반물리</span> 관리 매뉴얼</a>
<div class="search"><input id="q" type="search" placeholder="매뉴얼 검색" autocomplete="off" aria-label="매뉴얼 검색"><kbd class="search-key">/</kbd><div id="hits" class="hits" role="listbox" hidden></div></div>
<nav class="top-links"><a href="관리_매뉴얼.pdf">PDF</a><a href="${SITE}">사이트</a></nav>
</header>
<div class="shell">
<aside class="side" aria-label="매뉴얼 차례">${sidebar(p.slug)}</aside>
<main class="main">
<article class="doc">
<div class="crumb">${esc(p.group)}</div>
<h1>${esc(p.title)}</h1>
${p.lead ? `<p class="lead">${p.lead}</p>` : ''}
${body}
<nav class="pager">${prev ? `<a class="prev" href="${prev.slug}.html"><span>이전</span>${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="next" href="${next.slug}.html"><span>다음</span>${esc(next.title)}</a>` : '<span></span>'}</nav>
<footer class="foot">이 쪽의 원고는 <code>manual/src/${p.slug}.md</code> 이다. 고치는 법은 <a href="this-manual.html">이 매뉴얼 고치기</a>에 있다. 만든 날 ${today}</footer>
</article>
</main>
${toc}
</div>
<script src="assets/search-index.js"></script>
<script src="assets/manual.js"></script>
</body>
</html>
`;
}
pages.forEach((p, i) => fs.writeFileSync(path.join(MAN, `${p.slug}.html`), webPage(p, i)));

// 검색 자료. 쪽마다 h2 단위로 나눈 글이다.
const index = [];
for (const p of pages) {
  const parts = p.text.split(/(?=<h2 id=")/);
  parts.forEach((part, k) => {
    const h = part.match(/^<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/);
    const text = plain(part.replace(/^<h2[^>]*>[\s\S]*?<\/h2>/, ''));
    if (!h && k === 0 && !text) return;
    index.push({ p: p.slug, t: p.title, h: h ? plain(h[2]) : '', a: h ? h[1] : '', x: (k === 0 ? `${plain(p.lead)} ` : '') + text });
  });
}
fs.writeFileSync(path.join(MAN, 'assets/search-index.js'), `window.MANUAL_INDEX=${JSON.stringify(index)};\n`);
// 예전 판의 원고와 쪽이 남아 있으면 지운다.
for (const f of fs.readdirSync(MAN)) if (f.endsWith('.html') && !bySlug[f.replace(/\.html$/, '')]) fs.rmSync(path.join(MAN, f));
console.log(`웹 매뉴얼 ${pages.length}쪽  manual/index.html`);
if (WEB_ONLY) process.exit(0);

// ---------- PDF ----------
// 쪽마다 id 앞에 쪽 이름을 붙여 한 문서로 잇고, 쪽 사이 링크를 문서 안 링크로 바꾼다.
function printBody(list) {
  const inBook = new Set(list.map(p => p.slug));
  return list.map(p => {
    let h = p.html.replace(/ id="([^"]+)"/g, (_, id) => ` id="${p.slug}--${id}"`);
    h = h.replace(/href="([^"]*)"/g, (all, href) => {
      if (/^(https?:|mailto:)/.test(href)) return all;
      const [file, hash] = href.split('#');
      if (!file) return `href="#${p.slug}--${hash}"`;
      if (file.startsWith('../')) return `href="${SITE}${file.slice(3)}"`;
      const s = file.replace(/\.html$/, '');
      if (!inBook.has(s)) return `href="${SITE}manual/${file}${hash ? `#${hash}` : ''}"`;
      return `href="#${hash ? `${s}--${hash}` : s}"`;
    });
    h = h.replace(/(<img[^>]* src=")img\//g, '$1../manual/img/');
    return `<section class="chapter" id="${p.slug}"><div class="crumb">${esc(p.group)}</div><h1>${esc(p.title)}</h1>${p.lead ? `<p class="lead">${p.lead}</p>` : ''}${h}</section>`;
  }).join('\n');
}
function printDoc(title, subtitle, list, withToc) {
  const toc = withToc ? `<nav class="ptoc"><h2>차례</h2>${nav.map(g => `<div class="ptoc-g"><div class="ptoc-gt">${esc(g.group)}</div><ol>${g.pages.map(s =>
    `<li><a href="#${s}">${esc(bySlug[s].title)}</a></li>`).join('')}</ol></div>`).join('')}</nav>` : '';
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title>
<link rel="stylesheet" href="../vendor/katex/katex.min.css"><link rel="stylesheet" href="../manual/assets/manual.css"><link rel="stylesheet" href="../tools/manual/print.css"></head>
<body class="print"><section class="cover"><div class="org">서강대학교 물리학과</div><h1 class="title">${esc(title)}</h1><p class="subtitle">${esc(subtitle)}</p>
<p class="date">${today.slice(0, 4)}년 ${Number(today.slice(5, 7))}월 · 웹 매뉴얼 ${SITE}manual/</p></section>${toc}
<main class="doc">${printBody(list)}</main><script src="../manual/assets/manual.js"></script></body></html>`;
}
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const books = [
  { file: '관리_매뉴얼', title: TITLE, subtitle: '처음 맡은 사람이 그대로 따라 하며 고치고 더하는 방법', list: pages, toc: true },
  { file: '설치_안내', title: '서강대 일반물리 시뮬레이션 학교 서버 설치 안내', subtitle: '학과 홈페이지 담당자와 전산 담당자용', list: [bySlug['server-install']], toc: false },
];
for (const b of books) {
  const tmp = path.join(MAN, `_print_${b.file}.html`);
  fs.writeFileSync(tmp, printDoc(b.title, b.subtitle, b.list, b.toc));
  const page = await browser.newPage();
  await page.goto(`${base}/manual/${encodeURIComponent(path.basename(tmp))}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: path.join(MAN, `${b.file}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: `<div style="width:100%;font-size:8px;color:#777;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>${esc(b.title)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  });
  await page.close();
  fs.rmSync(tmp);
  console.log(`manual/${b.file}.pdf`);
}
await browser.close();
server.close();
