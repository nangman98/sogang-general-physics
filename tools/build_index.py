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
        pages[n].append((f'chapters/ch{n:02d}/{name}', m.group(1), img))

rows = []
for course in ('I', 'II'):
    chs = [c for c in toc['chapters'] if c['course'] == course and c['chapter'] in pages]
    if not chs:
        continue
    rows.append(f'<section class="course"><h2>{courses[course]}</h2>')
    for c in chs:
        cards = ''.join(f'<a class="card" href="{href}"><img src="{img}" alt="" loading="lazy" width="480" height="480"><h4>{title}</h4></a>' for href, title, img in pages[c['chapter']])
        rows.append(f'<section class="chapter"><h3>{c["chapter"]}장 {chap[c["chapter"]]["ko"]} ({c["title"]})</h3><div class="cards">{cards}</div></section>')
    rows.append('</section>')

page = f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>서강대 일반물리 시뮬레이션</title>
<link rel="stylesheet" href="core/theme.css">
<style>
.catalog {{ max-width: var(--max-width); margin: 0 auto; padding: 0 32px 40px; }}
header.page h1, .crumb {{ font-family: var(--font-ui); }}
.course h2 {{ font-family: var(--font-ui); font-size: 32px; font-weight: 700; margin: 44px 0 6px; }}
.chapter h3 {{ font-family: var(--font-ui); font-size: 17px; font-weight: 700; margin: 26px 0 14px; padding-bottom: 8px; border-bottom: 1px solid var(--line); }}
.cards {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(min(230px, 100%), 1fr)); gap: 18px; }}
.card {{ min-width: 0; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; color: var(--ink); text-decoration: none; transition: box-shadow .15s, transform .15s; }}
.card img {{ display: block; width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: cover; background: var(--stage); border-bottom: 1px solid var(--line); }}
a.card:hover {{ box-shadow: 0 6px 18px #26354a1f; transform: translateY(-2px); }}
a.card:focus-visible {{ outline: 3px solid var(--focus); outline-offset: 2px; }}
.card h4 {{ font-family: var(--font-text); font-weight: 400; margin: 0; padding: 11px 14px 13px; font-size: 17px; line-height: 1.4; }}
@media (max-width: 700px) {{ .catalog {{ padding: 0 16px 24px; }} .cards {{ grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }} .card h4 {{ font-size: 15px; padding: 9px 10px 11px; }} }}
</style>
</head>
<body>
<header class="page"><div><div class="crumb">서강대학교 물리학과</div><h1>일반물리 시뮬레이션</h1></div></header>
<main class="catalog">
{chr(10).join(rows)}
</main>
</body>
</html>
"""
(ROOT / 'index.html').write_text(page, encoding='utf-8')
print(f'index.html written: ' + ', '.join(f'{n}장 {len(v)}쪽' for n, v in pages.items()))
