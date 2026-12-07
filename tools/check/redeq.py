"""장 폴더의 쪽마다 빨간 식과 번호를 뽑고 교재 추출문에서 그 번호가 나오는 줄 둘레를 보여 준다. python3 redeq.py <repo> <textbook dir> NN..."""
import html, pathlib, re, sys
repo, tb = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
for n in sys.argv[3:]:
    lines = (tb / f'c{n}.txt').read_text(encoding='utf-8', errors='replace').splitlines()
    for f in sorted((repo / 'chapters' / f'ch{n}').glob('*.html')):
        t = f.read_text(encoding='utf-8')
        eq = re.search(r'class="eq-tex" data-tex="([^"]*)"', t); no = re.search(r'class="eq-no">([^<]*)<', t)
        eq = html.unescape(eq.group(1)) if eq else None; no = no.group(1) if no else None
        print(f'== {f.name}  {no}\n   {eq}')
        if no:
            key = no.strip('()').split('–')[0].split(',')[0].strip()
            hits = [i for i, l in enumerate(lines) if f'({key})' in l]
            for i in hits[:1]:
                ctx = ' ⏎ '.join(x.strip() for x in lines[max(0, i - 7):i + 1] if x.strip())
                print(f'   c{n}.txt:{i+1}  {ctx[-260:]}')
            if not hits: print('   ✗ 번호가 추출문에 없음')
