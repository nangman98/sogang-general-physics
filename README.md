# 서강대 일반물리 시뮬레이션

서강대학교 일반물리 I·II(1–41장)의 웹 이론 쪽과 시뮬레이션이다. 기준 교재는 Halliday·Resnick·Walker, *Principles of Physics* 12e (International Adaptation)이다. 화면 글은 한국어이고 물리 용어는 괄호에 교재 영어를 둔다. 교재 그림, 본문, 문제는 옮기지 않았다.

- 사이트 https://nangman98.github.io/sogang-general-physics/
- 관리 매뉴얼(처음 맡은 사람용, 설치부터 고치기·더하기·올리기·인수인계까지) 웹 https://nangman98.github.io/sogang-general-physics/manual/ , PDF [manual/관리_매뉴얼.pdf](manual/관리_매뉴얼.pdf), 원고 [manual/src/](manual/src/)
- 학교 서버 설치 안내 [manual/설치_안내.pdf](manual/설치_안내.pdf)

## 바로 해 보기

```sh
python3 tools/serve.py                          # 미리보기, http://127.0.0.1:8800/
npm test                                        # 계산 시험 (Node 22 이상)
python3 tools/build_index.py                    # 쪽을 더하거나 뺀 뒤 목차 다시 만들기
node tools/build_manual.mjs                     # 매뉴얼 웹 쪽과 PDF 다시 만들기 (pandoc, Playwright). --web 은 웹 쪽만
python3 tools/package.py                        # 학교 서버용 zip (dist/)
```

## 라이선스와 출처

- KaTeX 0.19.0 (MIT) `vendor/katex/`
- 1장 사진 출처 `chapters/ch01/img/credits.json` (퍼블릭 도메인, CC0)
- `sims/`와 `core/`의 3D 파일은 예전 화면이며 목차에 나오지 않는다
