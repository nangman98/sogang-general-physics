# 학교 서버 설치 안내 (전산 담당용)

서강대 일반물리 I·II 웹 시뮬레이션 사이트를 학과 웹 서버에 올리는 방법이다. 정적 파일만으로 된 사이트라서 서버 프로그램, 데이터베이스, 로그인 설정이 필요 없다.

## 받은 파일

`sogang-physics-sim-YYYYMMDD.zip` (약 4 MB). 풀면 `sogang-physics-sim/` 폴더 하나가 나오고 그 안에 `index.html`이 첫 화면이다.

| 폴더 | 내용 |
|---|---|
| `index.html` | 목차 |
| `chapters/` | 1–41장 이론 쪽과 시뮬레이션 (html, js, svg, jpg) |
| `core/` | 공통 스타일과 스크립트 |
| `vendor/katex/` | 수식 라이브러리 KaTeX 0.19.0 (MIT 라이선스) |
| `assets/cards/` | 목차 카드 그림 (webp) |

## 설치

1. zip을 풀어 `sogang-physics-sim/` 폴더 **안의 내용 전부**를 웹 서버의 원하는 폴더에 복사한다. 예 `/var/www/html/physics/sim/`
2. 브라우저에서 그 폴더 주소의 `index.html`을 연다. 예 `https://physics.sogang.ac.kr/sim/`
3. 목차에서 아무 쪽이나 열어 수식이 보이는지, 시뮬레이션의 ▶가 도는지 확인한다

모든 링크가 상대 경로라서 하위 폴더 어디에 두어도 된다. 바깥 인터넷(CDN, 외부 글꼴, 분석 도구)에 요청을 보내지 않으므로 교내망에서만 열리는 서버여도 된다.

## 서버 설정에서 확인할 것

대부분의 Apache, nginx, IIS 기본 설정으로 그대로 돌아간다. 다음 네 가지만 확인한다.

| 확장자 | 전달해야 하는 Content-Type | 안 되면 생기는 일 |
|---|---|---|
| `.js`, `.mjs` | `text/javascript` | 수식이 글자 그대로 나오고 시뮬레이션이 빈 화면 |
| `.svg` | `image/svg+xml` | 이론 쪽 그림이 안 보임 |
| `.webp` | `image/webp` | 목차 카드 그림이 안 보임 |
| `.woff2` | `font/woff2` | 수식 글꼴이 다른 글꼴로 바뀜 |

`.mjs`가 빠진 서버가 흔하다. 설정 예

- Apache (`.htaccess` 또는 서버 설정) `AddType text/javascript .mjs`
- nginx (`mime.types`의 `types` 안) `text/javascript js mjs;`
- IIS (`web.config`) `<mimeMap fileExtension=".mjs" mimeType="text/javascript" />`

확인 명령

```sh
curl -sI https://<주소>/vendor/katex/katex.mjs | grep -i content-type
```

`text/javascript` 또는 `application/javascript`가 나오면 된다.

## 고친 판으로 바꿀 때

관리자가 새 zip을 주면 같은 폴더를 비우고 새로 푼 내용을 복사한다. 덮어쓰기만 하면 지운 쪽이 서버에 남을 수 있다. 바꾼 뒤 브라우저 캐시 때문에 예전 화면이 보이면 강력 새로고침(Cmd+Shift+R 또는 Ctrl+F5)한다.

## 문의

사이트 내용과 수정은 관리 매뉴얼(`MANUAL.md`, GitHub 저장소 https://github.com/nangman98/sogang-general-physics)을 따른다.
