"""학교 서버에 올릴 정리본을 만든다.

    python3 tools/package.py            # dist/sogang-physics-sim/ 폴더와 dist/sogang-physics-sim-YYYYMMDD.zip

정리본에는 화면에 필요한 파일만 들어간다.
  index.html, chapters/ (시험 *.test.js, 그림 스크립트 *.py 제외), core/의 쓰이는 5개 파일,
  vendor/katex, assets/cards, 설치 안내 DEPLOY.md, 사진 출처 chapters/ch01/img/credits.json
예전 3D 화면(sims/, core/의 나머지), 문서(docs/), 점검 도구(tools/)는 넣지 않는다.
모든 경로가 상대 경로라서 서버의 어느 폴더(예 /physics/sim/)에 풀어도 그대로 열린다.
"""
import datetime
import pathlib
import re
import shutil
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
NAME = 'sogang-physics-sim'
OUT = ROOT / 'dist' / NAME

CORE = ['chapter.css', 'chapter.js', 'simkit.js', 'simshell.js', 'autorec.js', 'theme.css']
SKIP_SUFFIX = {'.py', '.md'}   # DEPLOY.md는 아래에서 따로 넣는다


def keep(p: pathlib.Path) -> bool:
    return p.is_file() and p.suffix not in SKIP_SUFFIX and not p.name.endswith('.test.js')


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    files = [ROOT / 'index.html']
    files += [p for p in (ROOT / 'chapters').rglob('*') if keep(p)]
    files += [ROOT / 'core' / n for n in CORE]
    files += [p for p in (ROOT / 'vendor' / 'katex').rglob('*') if p.is_file()]
    files += sorted((ROOT / 'assets' / 'cards').glob('*.webp'))
    files += [ROOT / 'DEPLOY.md']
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

    zpath = ROOT / 'dist' / f'{NAME}-{datetime.date.today():%Y%m%d}.zip'
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(OUT.rglob('*')):
            if p.is_file():
                z.write(p, pathlib.Path(NAME) / p.relative_to(OUT))
    n = sum(1 for p in OUT.rglob('*') if p.is_file())
    size = sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file())
    print(f'{OUT.relative_to(ROOT)}  파일 {n}개, {size / 1e6:.1f} MB')
    print(f'{zpath.relative_to(ROOT)}  {zpath.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
