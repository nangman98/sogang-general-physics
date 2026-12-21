"""Build the catalog page index.html from data/textbook_toc.json and the chapter pages.

Only pages written in the new format are listed (user decision 2026-11-16): chapters/chapters.json
gives each chapter's Korean name, its content pages in order (one card each, title from
<meta name="card-title">) and its simulation pages, which are not cards but the "다음" page after
their content page (user decision 2026-11-16).
The earlier screens under sims/ stay in the repository but are not linked. Run: python3 tools/build_index.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
toc = json.loads((ROOT / 'data' / 'textbook_toc.json').read_text(encoding='utf-8'))
courses = {'I': '일반물리 I', 'II': '일반물리 II'}

# Chapter names, content pages (cards) and simulation pages (reached from their content page): chapters/chapters.json.
chap = {int(k): v for k, v in json.loads((ROOT / 'chapters' / 'chapters.json').read_text(encoding='utf-8')).items()}
pages = {}
for n, c in chap.items():
    folder = ROOT / 'chapters' / f'ch{n:02d}'
    assert sorted(c['pages'] + c['sims']) == sorted(p.name for p in folder.glob('*.html')), f'{folder}: pages in chapters.json differ from the folder'
    pages[n] = []
    for name in c['pages']:
        m = re.search(r'<meta name="card-title" content="([^"]+)">', (folder / name).read_text(encoding='utf-8'))
        assert m, f'{folder / name}: no card-title'
        img = f'assets/cards/ch{n:02d}-{name[:-5]}.webp'
        assert (ROOT / img).exists(), f'{img}: no card picture (tools/cards/shoot.mjs, crop.py)'
        nx = re.search(r'<p class="next"><a href="([^"]+)"', (folder / name).read_text(encoding='utf-8'))
        sim = nx.group(1) if nx and nx.group(1) in c['sims'] else None
        pages[n].append((f'chapters/ch{n:02d}/{name}', m.group(1), img, sim and f'chapters/ch{n:02d}/{sim}'))

import html as H
esc = lambda x: H.escape(x, quote=True)
rows, nav = [], []
for course in ('I', 'II'):
    chs = [c for c in toc['chapters'] if c['course'] == course and c['chapter'] in pages]
    if not chs:
        continue
    rows.append(f'<section class="course" id="course-{course}"><h2>{courses[course]}</h2>')
    nav.append(('</ul><ul>' if nav else '') + f'<li class="navcourse"><a href="#course-{course}">{courses[course]}</a></li>')
    for c in chs:
        n, ko, en = c['chapter'], chap[c['chapter']]['ko'], c['title']
        cards = []
        for href, title, img, sim in pages[n]:
            key = ' '.join([f'{n}장', ko, en, title]).lower()
            go = f'<a href="{href}">이론</a>' + (f'<a class="run" href="{sim}">시뮬레이션</a>' if sim else '')
            cards.append(f'<div class="card" data-k="{esc(key)}"><a class="pic" href="{href}" tabindex="-1" aria-hidden="true"><img src="{img}" alt="" loading="lazy" width="480" height="480"></a><h4><a href="{href}">{esc(title)}</a></h4><div class="go">{go}</div></div>')
        rows.append(f'<section class="chapter" id="ch{n:02d}"><h3><span class="no">{n}장</span> {esc(ko)} <span class="en">{esc(en)}</span></h3><div class="cards">{"".join(cards)}</div></section>')
        nav.append(f'<li><a href="#ch{n:02d}"><span class="no">{n}</span>{esc(ko)}</a></li>')
    rows.append('</section>')

page = f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>서강대 일반물리 시뮬레이션</title>
<link rel="stylesheet" href="core/theme.css">
<style>
:root {{ --crim: #840025; }}
html {{ scroll-padding-top: 76px; }}
header.page {{ padding-bottom: 14px; }}
.bar {{ position: sticky; top: 0; z-index: 5; background: #f5f6f8f2; backdrop-filter: blur(6px); border-bottom: 1px solid var(--line); }}
.bar > div {{ max-width: var(--max-width); margin: 0 auto; padding: 10px 32px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }}
.seg {{ display: flex; border: 1px solid var(--crim); border-radius: 8px; overflow: hidden; }}
.seg a {{ padding: 8px 16px; font-size: 15px; font-weight: 600; color: var(--crim); text-decoration: none; }}
.seg a + a {{ border-left: 1px solid var(--crim); }}
.seg a:hover {{ background: #84002512; }}
.bar input {{ flex: 1; min-width: 200px; max-width: 460px; font-size: 16px; padding: 9px 12px; border: 1px solid #cfd6de; border-radius: 8px; background: var(--surface); }}
.bar input:focus-visible {{ outline: 3px solid var(--focus); outline-offset: 1px; }}
.wrap {{ max-width: var(--max-width); margin: 0 auto; padding: 0 32px 40px; }}
.toc {{ position: relative; }}
.toc summary {{ list-style: none; cursor: pointer; padding: 8px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); font-size: 15px; font-weight: 600; color: var(--ink); user-select: none; }}
.toc summary::-webkit-details-marker {{ display: none; }}
.toc summary::after {{ content: ' ▾'; color: var(--ink-2); font-size: 12px; }}
.toc[open] summary {{ border-color: var(--crim); color: var(--crim); }}
.toc summary:focus-visible {{ outline: 3px solid var(--focus); outline-offset: 1px; }}
.toc nav {{ position: absolute; top: 100%; left: 0; z-index: 6; margin-top: 6px; width: min(560px, calc(100vw - 32px)); max-height: calc(100vh - 140px); overflow: auto; padding: 10px 8px; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 10px 28px #26354a26; }}
.toc nav::before {{ content: ''; position: absolute; left: 0; right: 0; top: -8px; height: 8px; }}
.toc nav {{ display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; }}
.toc ul {{ list-style: none; margin: 0; padding: 0; }}
.toc li a {{ display: flex; gap: 8px; padding: 4px 8px; border-radius: 6px; font-size: 14px; color: var(--ink); text-decoration: none; line-height: 1.35; }}
.toc li a:hover {{ background: #84002510; color: var(--crim); }}
.toc .no {{ min-width: 1.6em; color: var(--ink-2); font-variant-numeric: tabular-nums; text-align: right; }}
.toc .navcourse a {{ font-weight: 700; color: var(--crim); font-size: 15px; }}
.course h2 {{ font-size: 32px; margin: 28px 0 4px; }}
.chapter h3 {{ font-size: 17px; font-weight: 650; margin: 24px 0 12px; padding-bottom: 8px; border-bottom: 1px solid var(--line); }}
.chapter h3 .no {{ color: var(--crim); }}
.chapter h3 .en {{ font-weight: 400; color: var(--ink-2); font-size: 15px; }}
.cards {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(min(230px, 100%), 1fr)); gap: 18px; }}
.card {{ position: relative; min-width: 0; aspect-ratio: 1 / 1; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; transition: box-shadow .15s, transform .15s; }}
.card:hover {{ box-shadow: 0 6px 18px #26354a1f; transform: translateY(-2px); }}
.card .pic {{ position: relative; flex: 1 1 0; min-height: 0; overflow: hidden; background: var(--stage); border-bottom: 1px solid var(--line); }}
.card .pic img {{ display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 60%; transition: transform .2s; }}
.card .pic:hover img {{ transform: scale(1.03); }}
.card h4 {{ margin: 0; padding: 9px 12px 2px; font-size: 15px; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
.card h4 a {{ color: var(--ink); text-decoration: none; }}
.card h4 a:hover {{ color: var(--crim); }}
.go {{ display: flex; gap: 8px; padding: 7px 12px 11px; }}
.go a {{ flex: 1 1 0; display: flex; align-items: center; justify-content: center; padding: 6px 4px; border: 1px solid var(--crim); border-radius: 7px; font-size: 14px; font-weight: 600; color: var(--crim); text-decoration: none; white-space: nowrap; }}
.go a.run {{ flex-grow: 1.4; background: var(--crim); color: #ffffff; }}
.go a:hover {{ filter: brightness(1.12); }}
a:focus-visible {{ outline: 3px solid var(--focus); outline-offset: 2px; }}
.none {{ display: none; padding: 40px 0; font-size: 16px; color: var(--ink-2); }}
[hidden] {{ display: none !important; }}
@media (max-width: 900px) {{
  .wrap {{ padding: 0 16px 24px; }}
  .bar > div {{ padding: 8px 16px; }}
  .toc {{ position: static; }}
  .toc nav {{ left: 16px; right: 16px; width: auto; max-height: calc(100vh - 160px); }}
}}
@media (max-width: 700px) {{
  header.page {{ padding: 18px 16px 10px; }}
  .cards {{ grid-template-columns: repeat(auto-fill, minmax(min(250px, 100%), 1fr)); gap: 12px; }}
  .bar input {{ min-width: 0; flex-basis: 100%; max-width: none; order: 3; }}
  .course h2 {{ font-size: 26px; }}
}}
</style>
</head>
<body>
<header class="page"><div><div class="crumb">서강대학교 물리학과</div><h1>일반물리 시뮬레이션</h1></div></header>
<div class="bar"><div>
<nav class="seg" aria-label="과목"><a href="#course-I">일반물리 I</a><a href="#course-II">일반물리 II</a></nav>
<details class="toc" id="toc"><summary>장 목록</summary><nav aria-label="장 목록"><ul>{''.join(nav)}</ul></nav></details>
<input id="q" type="search" placeholder="장, 주제, 물리량 찾기 (예: 5장, 마찰)" aria-label="시뮬레이션 찾기" autocomplete="off">
</div></div>
<div class="wrap">
<main class="catalog">
{chr(10).join(rows)}
<p class="none" id="none">찾는 주제가 없어요. 다른 낱말로 찾아 보세요.</p>
</main>
</div>
<script>
{{
  const q = document.getElementById('q'), cards = [...document.querySelectorAll('.card')], total = cards.length;
  const toc = document.getElementById('toc'), hover = matchMedia('(hover: hover) and (pointer: fine)');
  toc.addEventListener('mouseenter', () => {{ if (hover.matches) toc.open = true; }});
  toc.addEventListener('mouseleave', () => {{ if (hover.matches) toc.open = false; }});
  toc.querySelector('summary').addEventListener('click', e => {{ if (hover.matches && e.detail) {{ e.preventDefault(); toc.open = true; }} }});
  toc.addEventListener('click', e => {{ if (e.target.closest('li a')) toc.open = false; }});
  document.addEventListener('click', e => {{ if (toc.open && !toc.contains(e.target)) toc.open = false; }});
  document.addEventListener('keydown', e => {{ if (e.key === 'Escape' && toc.open) {{ toc.open = false; toc.querySelector('summary').focus(); }} }});
  const run = () => {{
    const words = q.value.trim().toLowerCase().split(/\\s+/).filter(Boolean);
    let shown = 0;
    for (const c of cards) {{ const ok = words.every(w => c.dataset.k.includes(w)); c.hidden = !ok; shown += ok; }}
    for (const s of document.querySelectorAll('.chapter')) s.hidden = !s.querySelector('.card:not([hidden])');
    for (const s of document.querySelectorAll('.course')) s.hidden = !s.querySelector('.chapter:not([hidden])');
    document.getElementById('none').style.display = shown ? 'none' : 'block';
  }};
  q.addEventListener('input', run);
}}
</script>
</body>
</html>
"""
(ROOT / 'index.html').write_text(page, encoding='utf-8')
print(f'index.html written: ' + ', '.join(f'{n}장 {len(v)}쪽' for n, v in pages.items()))
