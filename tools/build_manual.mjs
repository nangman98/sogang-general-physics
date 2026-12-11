// 매뉴얼 PDF 만들기. 사이트 폴더 맨 위에서  node tools/build_manual.mjs
// manual/*.md 마다 같은 이름의 PDF를 manual/ 에 만든다.
// 필요한 것  pandoc(https://pandoc.org), Node 20 이상, Playwright(npm install playwright 뒤 npx playwright install chromium)
// 관리_매뉴얼.md의 부록 B(쪽과 파일 목록)는 chapters/chapters.json으로 다시 채운다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAN = path.join(ROOT, 'manual');

// 부록 B 다시 채우기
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
const mainMd = path.join(MAN, '관리_매뉴얼.md');
const src = fs.readFileSync(mainMd, 'utf8');
const updated = src.replace(/(<!-- PAGEMAP 시작[^>]*-->\n\n)[\s\S]*?(\n\n<!-- PAGEMAP 끝 -->)/, `$1${pageMap()}$2`);
if (updated !== src) { fs.writeFileSync(mainMd, updated); console.log('부록 B 갱신'); }

// 사이트 폴더를 내보내는 작은 서버(모듈 js는 file:// 에서 열리지 않는다)
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
for (const md of fs.readdirSync(MAN).filter(n => n.endsWith('.md'))) {
  const name = md.replace(/\.md$/, ''), tmp = path.join(MAN, `_${name}.html`);
  const toc = name === '관리_매뉴얼' ? ['--toc', '--toc-depth=2'] : ['-M', 'compact=true'];
  execFileSync('pandoc', [path.join(MAN, md), '-f', 'markdown', '-t', 'html5', '-s', '--template', path.join(ROOT, 'tools/manual/template.html'), ...toc, '-o', tmp]);
  const page = await browser.newPage();
  await page.goto(`${base}/manual/_${encodeURIComponent(name)}.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('body[data-ready="1"]');
  const errors = await page.$$eval('.katex-error', a => a.length);
  if (errors) throw new Error(`${md} 수식 오류 ${errors}개`);
  const title = await page.title();
  await page.pdf({
    path: path.join(MAN, `${name}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: `<div style="width:100%;font-size:8px;color:#777;padding:0 17mm;display:flex;justify-content:space-between;font-family:sans-serif"><span>${title}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  });
  await page.close();
  fs.rmSync(tmp);
  console.log(`manual/${name}.pdf`);
}
await browser.close();
server.close();
