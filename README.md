# 서강대 일반물리 시뮬레이션

서강대학교 일반물리 I·II(1–41장)의 웹 이론 쪽과 시뮬레이션이다. 기준 교재는 Halliday·Resnick·Walker, *Principles of Physics* 12e (International Adaptation)이다. 화면 글은 한국어이고 물리 용어는 괄호에 교재 영어를 둔다. 교재 그림, 본문, 문제는 옮기지 않았다.

- 사이트 https://nangman98.github.io/sogang-general-physics/
- 관리 매뉴얼(고치기, 더하기, 점검, 올리기) [MANUAL.md](MANUAL.md)
- 학교 서버 설치 안내 [DEPLOY.md](DEPLOY.md)

## 바로 해 보기

```sh
python3 -m http.server 8800 --bind 127.0.0.1   # http://127.0.0.1:8800/ 을 연다
npm test                                        # 계산 시험 (Node 20 이상)
python3 tools/build_index.py                    # 쪽을 더하거나 뺀 뒤 목차 다시 만들기
python3 tools/package.py                        # 학교 서버용 zip (dist/)
```

## 라이선스와 출처

- KaTeX 0.19.0 (MIT) `vendor/katex/`
- 1장 사진 출처 `chapters/ch01/img/credits.json` (퍼블릭 도메인, CC0)
- `sims/`와 `core/`의 3D 파일은 예전 화면이며 목차에 나오지 않는다
