// 관리 매뉴얼 웹 쪽의 움직임. 모듈이 아닌 보통 script 라서 파일을 더블클릭해 열어도(file://) 돈다.
// 코드 상자 머리와 복사 단추, Windows/Mac 탭, 그림 크게 보기, 검색, 오른쪽 차례 표시, 좁은 화면의 차례 열기.
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const print = document.body.classList.contains('print');

  // 코드 상자. pandoc 이 붙인 언어 이름으로 머리 글을 정한다.
  const LABEL = { text: '입력', html: 'HTML', js: 'JavaScript', javascript: 'JavaScript', css: 'CSS', json: 'JSON', python: 'Python', py: 'Python', xml: 'XML', output: '나오는 화면', tree: '폴더' };
  for (const pre of $$('.doc pre, .chapter pre')) {
    if (pre.closest('.code')) continue;
    const holder = pre.parentElement.classList.contains('sourceCode') ? pre.parentElement : pre;
    const kind = [...pre.classList, ...(pre.querySelector('code')?.classList ?? [])].find(c => LABEL[c]) ?? 'text';
    const box = document.createElement('div');
    box.className = `code ${kind}`;
    const head = document.createElement('div');
    head.className = 'code-head';
    head.innerHTML = `<span>${LABEL[kind]}</span>`;
    if (kind !== 'output' && kind !== 'tree' && !print) {
      const b = document.createElement('button');
      b.className = 'copy'; b.type = 'button'; b.textContent = '복사';
      b.addEventListener('click', async () => {
        const t = pre.innerText.replace(/\n$/, '');
        try { await navigator.clipboard.writeText(t); }
        catch { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges(); }
        b.textContent = '복사됨'; b.classList.add('done');
        setTimeout(() => { b.textContent = '복사'; b.classList.remove('done'); }, 1500);
      });
      head.appendChild(b);
    }
    holder.replaceWith(box);
    box.append(head, pre);
  }

  // 따라 하기 단계 번호가 중간부터 시작하는 목록(ol start)도 그 번호부터 센다.
  for (const ol of $$('.steps > ol[start]')) ol.style.counterReset = `st ${Number(ol.getAttribute('start')) - 1}`;

  // Windows / Mac 탭. 한 번 고르면 모든 쪽에서 같은 탭이 열린다.
  const KEY = 'manual-os';
  let os = null;
  try { os = localStorage.getItem(KEY); } catch { /* file:// 에서 막힐 수 있다 */ }
  if (!os) os = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'Mac' : 'Windows';
  const groups = $$('.tabs');
  // first 가 참이면 그 이름이 없는 탭 묶음은 첫 탭을 연다. 아니면 그 이름이 있는 묶음만 바꾼다(Apache/nginx/IIS 같은 탭).
  const pick = (name, first) => {
    for (const g of groups) {
      const tabs = $$(':scope > .tab', g), has = tabs.some(t => t.dataset.os === name);
      if (!has && !first) continue;
      const on = has ? name : tabs[0].dataset.os;
      for (const t of tabs) t.classList.toggle('on', t.dataset.os === on);
      for (const b of $$(':scope > .tabbar button', g)) b.classList.toggle('on', b.textContent === on);
    }
  };
  if (!print) {
    for (const g of groups) {
      const bar = document.createElement('div');
      bar.className = 'tabbar'; bar.setAttribute('role', 'tablist');
      for (const t of $$(':scope > .tab', g)) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = t.dataset.os; b.setAttribute('role', 'tab');
        b.addEventListener('click', () => {
          const name = t.dataset.os;
          if (name === 'Windows' || name === 'Mac') { os = name; try { localStorage.setItem(KEY, os); } catch { } }
          pick(name, false);
        });
        bar.appendChild(b);
      }
      g.prepend(bar); g.classList.add('ready');
    }
    pick(os, true);
  }
  if (print) return;

  // 그림을 누르면 크게 본다.
  for (const img of $$('.doc figure img')) img.addEventListener('click', () => {
    const z = document.createElement('div');
    z.className = 'zoom'; z.innerHTML = `<img src="${img.src}" alt="">`;
    z.addEventListener('click', () => z.remove());
    document.body.appendChild(z);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') $('.zoom')?.remove(); });

  // 좁은 화면에서 왼쪽 차례 열고 닫기.
  $('.menu')?.addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $('.main')?.addEventListener('click', () => document.body.classList.remove('nav-open'));

  // 오른쪽 차례. 지금 읽는 제목을 진하게 한다.
  const tocLinks = $$('.toc a'), heads = tocLinks.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  const mark = () => {
    let k = 0;
    heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < innerHeight * 0.3) k = i; });
    tocLinks.forEach((a, i) => a.classList.toggle('on', i === k));
  };
  if (tocLinks.length) { addEventListener('scroll', mark, { passive: true }); mark(); }

  // 검색. assets/search-index.js 의 글을 낱말마다 찾는다. 띄어쓰기가 달라도 찾도록 공백을 뺀 글로도 비교한다.
  const q = $('#q'), box = $('#hits'), DATA = window.MANUAL_INDEX || [];
  if (!q) return;
  const norm = s => s.toLowerCase();
  const tight = s => norm(s).replace(/\s+/g, '');
  const rows = DATA.map(d => ({ ...d, all: norm(`${d.t} ${d.h} ${d.x}`), allT: tight(`${d.t} ${d.h} ${d.x}`) }));
  const escH = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let sel = -1;
  const show = () => {
    const words = norm(q.value).trim().split(/\s+/).filter(Boolean);
    if (!words.length) { box.hidden = true; return; }
    const found = [];
    for (const r of rows) {
      let score = 0, ok = true;
      for (const w of words) {
        const wt = tight(w);
        if (!r.all.includes(w) && !r.allT.includes(wt)) { ok = false; break; }
        if (norm(r.t).includes(w)) score += 10;
        if (norm(r.h).includes(w)) score += 6;
        score += Math.min(5, r.all.split(w).length - 1);
      }
      if (ok) found.push({ r, score });
    }
    found.sort((a, b) => b.score - a.score);
    sel = -1;
    if (!found.length) { box.innerHTML = '<div class="none">찾는 말이 없다. 다른 낱말이나 더 짧은 말로 찾아 본다.</div>'; box.hidden = false; return; }
    box.innerHTML = found.slice(0, 14).map(({ r }) => {
      const x = r.x, i = norm(x).indexOf(words[0]);
      let snip = i < 0 ? x.slice(0, 110) : (i > 40 ? '…' : '') + x.slice(Math.max(0, i - 40), i + 80);
      snip = escH(snip);
      for (const w of words) snip = snip.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`);
      return `<a class="hit" href="${r.p}.html${r.a ? `#${r.a}` : ''}"><b>${escH(r.t)}${r.h ? ` › ${escH(r.h)}` : ''}</b><small>${snip}</small></a>`;
    }).join('');
    box.hidden = false;
  };
  q.addEventListener('input', show);
  q.addEventListener('focus', () => { if (q.value) show(); });
  q.addEventListener('keydown', e => {
    const hits = $$('.hit', box);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      hits.forEach((h, i) => h.classList.toggle('on', i === sel));
      hits[sel]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { (hits[sel] ?? hits[0])?.click(); }
    else if (e.key === 'Escape') { box.hidden = true; q.blur(); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) box.hidden = true; });
  addEventListener('keydown', e => {
    if ((e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) && !e.target.closest('input, textarea')) { e.preventDefault(); q.focus(); q.select(); }
  });
})();
