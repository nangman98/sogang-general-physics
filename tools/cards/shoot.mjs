// 목차 카드 그림 찍기. 짝 시뮬레이션의 #scene을 ▶ 2 s 뒤에 찍는다(수치 카드는 숨김). 레포 루트에서 미리보기 서버(8800)를 띄우고
// node tools/cards/shoot.mjs [이름 일부] 다음 python3 tools/cards/crop.py 로 assets/cards/*.webp(480 px 정사각형)를 만든다.
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
import fs from 'fs';
const c = JSON.parse(fs.readFileSync('chapters/chapters.json', 'utf8'));
const jobs = [];
for (const [k, v] of Object.entries(c)) for (const p of v.pages) {
  const dir = `chapters/ch${String(k).padStart(2, '0')}`, s = fs.readFileSync(`${dir}/${p}`, 'utf8');
  const m = s.match(/href="([^"]*sim\.html)"/);
  const key0 = `ch${String(k).padStart(2, '0')}-${p.replace('.html', '')}`, FIG = ['ch06-circular', 'ch24-potential-energy'];
  if (FIG.includes(key0)) { jobs.push({ key: key0, url: `${dir}/${p}`, sim: false, fig: true }); continue; }
  jobs.push({ key: `ch${String(k).padStart(2, '0')}-${p.replace('.html', '')}`, url: m ? `${dir}/${m[1]}` : `${dir}/${p}`, sim: !!m });
}
const only = process.argv[2];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 790 }, deviceScaleFactor: 1 });
const out = [];
await Promise.all([0, 1, 2, 3].map(async w => {
  const pg = await ctx.newPage();
  for (let i = w; i < jobs.length; i += 4) {
    const j = jobs[i]; if (only && !j.key.includes(only)) continue;
    try {
      await pg.goto('http://127.0.0.1:8800/' + j.url, { waitUntil: 'networkidle' }); await pg.waitForTimeout(600);
      let el;
      if (j.sim) {
        if (await pg.$('#play')) { await pg.click('#play'); await pg.waitForTimeout(2000); await pg.click('#play'); }
        await pg.addStyleTag({ content: '.readout{display:none!important}' }); el = await pg.$('#scene') || await pg.$('svg');
      } else el = j.fig ? await pg.$('.page.two img, .page.two figure svg') : await pg.$('.page.two table');
      await el.screenshot({ path: `/tmp/thumbraw/${j.key}.png` });
      out.push(j.key);
    } catch (e) { console.log('FAIL', j.key, e.message.split('\n')[0]); }
  }
  await pg.close();
}));
console.log(out.length, 'shots'); await b.close();
