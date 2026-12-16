"""학교 서버에 올릴 정리본을 만든다.

    python3 tools/package.py            # dist/sogang-physics-sim-YYYYMMDD/ 폴더와 같은 이름의 zip

zip 안의 구성
  읽어보세요.txt
  site/     서버에 올릴 사이트. index.html, chapters/ (시험 *.test.js, 그림 스크립트 *.py 제외),
            core/의 쓰이는 파일, vendor/katex, assets/cards
  manual/   웹 매뉴얼(index.html부터, 파일을 두 번 눌러 열린다)과 PDF 두 권(설치 안내, 관리 매뉴얼).
            먼저 node tools/build_manual.mjs로 웹 매뉴얼과 PDF를 만들어 둔다
예전 3D 화면(sims/, core/의 나머지), 문서(docs/), 점검 도구(tools/)는 넣지 않는다.
모든 경로가 상대 경로라서 서버의 어느 폴더(예 /physics/sim/)에 풀어도 그대로 열린다.
"""
import datetime
import pathlib
import re
import shutil
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
NAME = f'sogang-physics-sim-{datetime.date.today():%Y%m%d}'
PKG = ROOT / 'dist' / NAME
OUT = PKG / 'site'

CORE = ['chapter.css', 'chapter.js', 'simkit.js', 'simshell.js', 'autorec.js', 'theme.css']
SKIP_SUFFIX = {'.py', '.md'}
README = '''서강대 일반물리 시뮬레이션

site 폴더    학교 웹 서버에 올릴 사이트. 이 폴더 "안의 내용 전부"를 서버의 원하는 폴더에 복사한다.
manual 폴더  사이트를 고치고 올리는 사람용 매뉴얼. 서버에는 올리지 않는다.
             index.html      웹 매뉴얼. 두 번 눌러 브라우저로 연다(검색, 차례, OS별 안내)
             관리_매뉴얼.pdf  같은 내용의 PDF (인쇄용)
             설치_안내.pdf    학교 웹 서버 담당자용 설치 안내

내 컴퓨터에서 미리 보려면 site 폴더에서 터미널을 열고
  python3 -m http.server 8800      (Windows는 py -m http.server 8800)
을 실행한 뒤 브라우저에서 http://127.0.0.1:8800 을 연다. index.html을 더블클릭하면 수식과 시뮬레이션이 나오지 않는다.
'''


def keep(p: pathlib.Path) -> bool:
    return p.is_file() and p.suffix not in SKIP_SUFFIX and not p.name.endswith('.test.js')


def main():
    if PKG.exists():
        shutil.rmtree(PKG)
    files = [ROOT / 'index.html']
    files += [p for p in (ROOT / 'chapters').rglob('*') if keep(p)]
    files += [ROOT / 'core' / n for n in CORE]
    files += [p for p in (ROOT / 'vendor' / 'katex').rglob('*') if p.is_file()]
    files += sorted((ROOT / 'assets' / 'cards').glob('*.webp'))
    for f in files:
        dst = OUT / f.relative_to(ROOT)
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dst)

    # core/에서 빠뜨린 파일이 없는지 확인한다(새 공용 파일을 만들면 CORE에 더해야 한다)
    missing = set()
    for p in OUT.rglob('*'):
        if p.suffix in {'.html', '.js', '.css'} and 'vendor' not in p.parts:
            for ref in re.findall(r'''['"]([^'"\s${}]+\.(?:m?js|css|html|svg|jpe?g|png|webp|json))(?:[#?][^'"]*)?['"]''', p.read_text(encoding='utf-8', errors='ignore')):
                if ref.startswith(('http', 'data:', '#', 'mailto:')) or '${' in ref:
                    continue
                target = (p.parent / ref.split('#')[0].split('?')[0]).resolve()
                if str(target).startswith(str(OUT)) and not target.exists():
                    missing.add(f'{p.relative_to(OUT)} -> {ref}')
    if missing:
        raise SystemExit('정리본에 없는 파일을 가리킨다\n' + '\n'.join(sorted(missing)))

    man = ROOT / 'manual'
    pdfs = sorted(man.glob('*.pdf'))
    pages = sorted(man.glob('*.html'))
    if not pdfs or not (man / 'index.html').exists():
        raise SystemExit('manual/*.pdf나 manual/index.html이 없다. 먼저 node tools/build_manual.mjs')
    (PKG / 'manual').mkdir()
    for f in pdfs:
        shutil.copy2(f, PKG / 'manual' / f.name)
    # 웹 매뉴얼. 사이트 파일을 가리키는 ../ 경로는 정리본에서 ../site/ 가 된다.
    for f in pages:
        t = f.read_text(encoding='utf-8')
        t = re.sub(r'''(<[a-zA-Z][^<>]*?\s(?:href|src)=")\.\./''', r'\1../site/', t)   # 진짜 태그만. 코드 예시 글은 그대로
        (PKG / 'manual' / f.name).write_text(t, encoding='utf-8')
    for sub in ('assets', 'img'):
        shutil.copytree(man / sub, PKG / 'manual' / sub)
    broken = sorted({m for f in (PKG / 'manual').glob('*.html') for m in re.findall(r'''<[a-zA-Z][^<>]*?\s(?:href|src)="(\.\./site/[^"#?]+)''', f.read_text(encoding='utf-8'))
                     if not (PKG / 'manual' / m).resolve().exists()})
    if broken:
        raise SystemExit('웹 매뉴얼이 정리본에 없는 사이트 파일을 가리킨다\n' + '\n'.join(broken))
    (PKG / '읽어보세요.txt').write_text(README, encoding='utf-8')

    zpath = ROOT / 'dist' / f'{NAME}.zip'
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(PKG.rglob('*')):
            if p.is_file():
                z.write(p, pathlib.Path(NAME) / p.relative_to(PKG))
    n = sum(1 for p in OUT.rglob('*') if p.is_file())
    size = sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file())
    print(f'{OUT.relative_to(ROOT)}  사이트 파일 {n}개, {size / 1e6:.1f} MB')
    print(f'manual  웹 매뉴얼 {len(pages)}쪽, {", ".join(f.name for f in pdfs)}')
    print(f'{zpath.relative_to(ROOT)}  {zpath.stat().st_size / 1e6:.1f} MB')

if __name__ == '__main__':
    main()
