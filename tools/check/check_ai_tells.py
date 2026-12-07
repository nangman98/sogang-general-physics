#!/usr/bin/env python3
"""Count Korean AI-tell patterns in a file and exit non-zero when S1 patterns remain.

usage: check_ai_tells.py FILE [FILE ...] [--all]
       --all  also list S2 patterns with zero hits

Pattern set derived from the taxonomies of epoko77-ai/im-not-ai (humanize-korean) and
DaleSeo/korean-skills (humanizer), reduced to the patterns that actually occur in this user's
Korean research documents. HTML tags, code/`…` spans, numbers, units and Latin-script terms are
left alone — they are never AI tells here.
"""
import re
import sys
from pathlib import Path

# (id, severity, regex, prescription, cap)
# severity 1 = 전건 수정(0이어야 통과) · severity 2 = 문서당 cap 초과분 수정(초과 시 fail)
# cap은 severity 2에만 의미. 2026-08-07 재보정: site2 50쪽 실측에서 유출의 대부분이
# S2(J-3 대시 최대 28/쪽, C-11 쉼표 최대 12/쪽)였는데 S2가 게이트에 반영되지 않던 것을 수정.
PATTERNS = [
    ("D-1", 1, r"결론적으로|요약하면|정리하자면|이를 통해", "결산 어휘 — 삭제하고 결론을 바로 서술", 0),
    ("D-2", 1, r"시사하는 바가|주목할 만하|매우 중요|의미가 크다", "의의 과장 — 구체 결론·수치로 교체", 0),
    ("D-3", 1, r"크게 (두|세|네) 가지로|다음과 같은 (점|이유|사항)", "열거 도입구 — 삭제하고 바로 본론", 0),
    ("A-8", 1, r"되어진|지게 된다|되어졌", "이중 피동 — 능동 또는 단일 피동", 0),
    ("A-7", 1, r"[가-힣]+[을를] 가지고 있|[가-힣]+[을를] 갖고 있|특성을 갖는|성질을 갖는", "have 직역 — 형용사·이중주어로 환원", 0),
    ("A-1", 1, r"에 대해서?\s", "'~에 대해' — 목적격 조사로 직결", 0),
    ("A-3", 1, r"에 있어서?\s", "'~에 있어' — '~에서' 또는 '~을 볼 때'", 0),
    ("I-1", 1, r"한 것이다|일 것이다|는 것이다", "형식명사 종결 — '~다'로 직접 종결", 0),
    # C-11 정규식 교정 (2026-08-16, site2 31쪽 전수 실측): 단일 글자 클래스 [고며면서서지만]가
    # 의문형 "~는지,/인지,"·조사 "에서,/에만,"·명사 "에너지," 오탐 7건 생성 → 어미 alternation으로 교체.
    # 실측상 진짜 매치(하고,/하며,/지만,/면서, 등 87건)는 전부 유지된다.
    ("C-11", 1, r"(?:면서|지만|고|며|면),\s", "연결어미 직후 쉼표 — 쉼표 제거 (전역 절대 규칙, 2026-08-07 S1 승격)", 0),
    ("G-2", 1, r"가능성이 있을 수|보여질 수", "이중 완곡 — 완곡 하나만", 0),
    ("G-1", 2, r"로 보인다|로 판단된다|라고 여겨진다|인 듯하다", "추측 종결 — 단언 가능한 곳은 단언", 1),
    ("G-3", 2, r"양쪽 모두|두 가지 모두|장점도 있지만", "균형 어휘 — 한쪽 단언 또는 구체 비교", 1),
    ("A-2", 2, r"를 통해|을 통해|통하여", "'~를 통해' — '~로', '~해서'로 분산", 3),
    ("A-10", 2, r"할 수 있다|될 수 있다", "'~할 수 있다' 남발 — 단언으로", 3),
    ("A-11", 2, r"[가-힣]+을 위해|[가-힣]+를 위해", "목적절 남발 — '~려고', '~도록'", 3),
    ("A-5", 2, r"와 관련하여|과 관련하여|와 관련된|과 관련된", "'~와 관련하여' — '~에', '~의'", 1),
    ("H-1", 2, r"(^|\s)(또한|따라서|나아가|아울러|게다가|더욱이)[\s,]", "문두 접속사 — 대량 제거", 2),
    # H-3 정규식 교정 (2026-08-18, site2 landauer-eigenchannel 실측): "이는 "이 동사 관형형
    # (줄이는/움직이는/보이는) 오탐 3건 생성 → 문두(문장 시작 또는 마침표 뒤)의 지시어만 매치.
    ("H-3", 2, r"(?:(?<=[.!?] )|(?<=[>\n]))이는 |이 점에서|이 관점에서", "메타 진입 — 본문에 녹이거나 삭제", 2),
    ("H-4", 2, r"(^|\s)즉[\s,]", "'즉' 남발", 2),
    ("F-5", 2, r"[가-힣]적 (함의|기반|접근|측면|관점|의미)", "'~적 N' 추상 체인 — 풀어쓰기", 1),
    ("F-6", 2, r"매우 |상당히 ", "정도부사 — 수치로 대체", 2),
    ("I-4", 2, r"해야 한다|할 필요가 있다", "권고형 결말 — 구체 동사 단언", 1),
    ("E-2", 2, r"고 있다", "진행형 자동 매핑 — 단순 시제로 환원 가능하면 환원", 5),
    ("J-3", 2, r"—", "대시 부가설명 — 쉼표·괄호·별도 문장으로 분해", 3),
    ("D-5", 2, r"(기술|시대|데이터|결과)(이|가) (묻|말해주|요구하)", "의인화 주어 — 사람·기관 주어로", 0),
]

STRIP = [
    (re.compile(r"<script.*?</script>", re.S), " "),        # inline js
    (re.compile(r"<style.*?</style>", re.S), " "),           # inline css
    (re.compile(r"<title>.*?</title>", re.S), " "),          # page title = metadata, not prose
    (re.compile(r'srcdoc="[\s\S]*?"(?=[\s>])'), " "),        # embedded viewer markup (matviz iframe)
    (re.compile(r"<t[dh][^>]*>\s*[—–]\s*</t[dh]>"), " "),   # table "값 없음" placeholder cell
    (re.compile(r"<strong>[^<]*</strong>\s*[—:]?"), " "),    # bold label + its separator (house format)
    (re.compile(r"<h[1-6][^>]*>.*?</h[1-6]>", re.S), " "),  # headings (label dashes live there too)
    (re.compile(r"<[^>]+>"), " "),                          # remaining html tags
    (re.compile(r"`[^`]*`"), " "),                          # code spans
    (re.compile(r"\$\$?[^$]*\$\$?"), " "),                  # math
]


def visible_text(raw: str) -> str:
    text = raw
    for rx, repl in STRIP:
        text = rx.sub(repl, text)
    return text


def scan(path: Path, show_all: bool):
    text = visible_text(path.read_text(encoding="utf-8", errors="ignore"))
    rows = []
    for pid, sev, rx, fix, cap in PATTERNS:
        n = len(re.findall(rx, text))
        if n or show_all:
            rows.append((sev, pid, n, fix, cap))
    rows.sort(key=lambda r: (r[0], -r[2]))
    s1 = sum(n for sev, _, n, _, _ in rows if sev == 1 and n)
    over = sum(max(0, n - cap) for sev, _, n, _, cap in rows if sev == 2)
    s2 = sum(n for sev, _, n, _, _ in rows if sev == 2 and n)
    print(f"\n== {path}  (S1 {s1} · S2 {s2} (상한 초과 {over}) · 한글 {len(re.findall(r'[가-힣]', text))}자)")
    for sev, pid, n, fix, cap in rows:
        if n:
            mark = f" ← 상한 {cap} 초과" if sev == 2 and n > cap else ""
            print(f"   S{sev} {pid:5s} {n:3d}  {fix}{mark}")
    return s1, over


def main() -> int:
    args = [a for a in sys.argv[1:] if a != "--all"]
    show_all = "--all" in sys.argv
    if not args:
        print(__doc__)
        return 2
    total_s1 = 0
    total_over = 0
    for a in args:
        p = Path(a)
        if p.is_file():
            s1, over = scan(p, show_all)
            total_s1 += s1
            total_over += over
        else:
            print(f"skip (not a file): {p}")
    print(f"\nS1 합계 {total_s1} · S2 상한 초과 합계 {total_over} — 둘 다 0이어야 통과")
    return 1 if (total_s1 or total_over) else 0


if __name__ == "__main__":
    sys.exit(main())
