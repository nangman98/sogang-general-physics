"""이론 쪽 HTML의 보이는 글을 꺼내 한국어 검사기에 넘긴다. python3 pagetext.py a.html b.html > out.md"""
import html, re, sys
for f in sys.argv[1:]:
    t = open(f, encoding='utf-8').read()
    t = re.sub(r'(?s)<(script|style|head)\b.*?</\1>', '', t)
    t = re.sub(r'<a class="back"[^>]*>.*?</a>', '', t)
    t = re.sub(r'<[^>]*data-tex="([^"]*)"[^>]*></(span|div)>', lambda m: ' $' + m.group(1).replace('<', '&lt;').replace('>', '&gt;') + '$ ', t)
    t = re.sub(r'alt="([^"]*)"', lambda m: '>' + m.group(1).replace('<', '&lt;').replace('>', '&gt;') + '<', t)
    t = re.sub(r'</(p|li|h1|div)>', '\n\n', t)
    t = re.sub(r'<[^>]+>', '', t)
    t = html.unescape(re.sub(r'[ \t]+', ' ', t))
    print(f'# {f.split("/")[-1]}\n\n' + re.sub(r'\n\s*\n+', '\n\n', t).strip() + '\n')
