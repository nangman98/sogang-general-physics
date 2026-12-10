"""사이트 글꼴을 사이트에 쓰인 글자만 남겨 woff2로 만든다.

쓰는 글꼴 (모두 SIL OFL, 원본은 github.com/google/fonts 의 ofl/ 폴더)
  IBM Plex Sans KR Regular, Bold   장 제목, 단추, 조작 이름, 측정값
  Gowun Dodum Regular              쪽 이름, 본문 설명
  STIX Two Text Regular, Italic    수식(KaTeX 글자), 장면의 기호

쓰는 법  python3 tools/build_fonts.py <원본 ttf 폴더>
화면 글을 고쳐 새 한글이 생기면 다시 돌린다. 원본 ttf는 저장소에 넣지 않는다.
"""
import pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = pathlib.Path(sys.argv[1])
OUT = ROOT / 'vendor' / 'fonts'

chars = set()
for pat in ['chapters/**/*.html', 'chapters/**/*.js', 'chapters/chapters.json', 'core/*.js', 'index.html', 'tools/build_index.py', 'data/*.json']:
    for p in ROOT.glob(pat):
        chars |= set(p.read_text(encoding='utf-8', errors='ignore'))
chars |= {chr(c) for c in range(0x20, 0x7f)} | {chr(c) for c in range(0xa0, 0x180)} | {chr(c) for c in range(0x370, 0x400)}
chars |= set('–—‘’“”…·•→←↑↓↺▶❚−×÷±≈≠≤≥∞√∂∇∫∑∏°′″‰₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺')
text = ''.join(sorted(c for c in chars if c.isprintable() or c == ' '))

FONTS = [
    ('IBMPlexSansKR-Regular.ttf', 'plex-kr-400.woff2', {}),
    ('IBMPlexSansKR-Bold.ttf', 'plex-kr-700.woff2', {}),
    ('GowunDodum-Regular.ttf', 'gowun-dodum-400.woff2', {}),
    ('stix_STIXTwoText[wght].ttf', 'stix-two-text-400.woff2', {'wght': 400}),
    ('stix_STIXTwoText-Italic[wght].ttf', 'stix-two-text-400i.woff2', {'wght': 400}),
]
OUT.mkdir(parents=True, exist_ok=True)
for src, dst, axes in FONTS:
    f = TTFont(SRC / src)
    if axes:
        from fontTools.varLib import instancer
        f = instancer.instantiateVariableFont(f, axes)
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']; opt.name_IDs = ['*']; opt.notdef_outline = True
    s = subset.Subsetter(opt); s.populate(text=text); s.subset(f)
    f.flavor = 'woff2'; f.save(OUT / dst)
    print(dst, (OUT / dst).stat().st_size // 1024, 'KB')
print(len(text), 'chars')
