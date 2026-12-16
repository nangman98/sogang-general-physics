---
title: 학교 서버 설치 안내
lead: 학과 홈페이지나 전산 담당자를 위한 안내다. 받은 zip을 풀어 site 폴더 안의 내용 전부를 웹 서버의 원하는 폴더에 복사하면 끝난다. 프로그램 설치, 데이터베이스, 로그인 설정은 필요 없다.
---

## 받은 파일

`sogang-physics-sim-날짜.zip` (12 MB 안팎). 풀면 이렇게 나온다.

```tree
sogang-physics-sim-날짜/
  읽어보세요.txt
  site/                  ← 서버에 올릴 것
    index.html           ← 첫 화면 (목차)
    chapters/            ← 1–41장 이론 쪽과 시뮬레이션
    core/                ← 공통 모양과 프로그램
    vendor/katex/        ← 수식 표시 도구 (MIT 라이선스)
    assets/cards/        ← 목차 카드 그림
  manual/                ← 서버에 올리지 않는다
    설치_안내.pdf         ← 이 문서
    관리_매뉴얼.pdf       ← 사이트를 고치는 사람용
    index.html …          ← 관리 매뉴얼 웹판
```

| 사이트의 성격 | 내용 |
|---|---|
| 종류 | 정적 파일(HTML, CSS, JavaScript, SVG, WebP)만으로 된 사이트 |
| 서버 프로그램 | 없음. PHP, DB, 로그인, 쿠키를 쓰지 않는다 |
| 바깥 요청 | 없음. CDN, 외부 글꼴, 방문 통계 도구를 부르지 않는다. 교내망 전용 서버여도 된다 |
| 경로 | 모든 링크가 상대 경로다. 서버의 어느 폴더에 두어도 되고 폴더 이름도 마음대로 정해도 된다 |
| 크기 | 파일 700여 개, 7 MB 안팎 |
| 브라우저 | 최근 2년 안의 Chrome, Edge, Safari, Firefox. 휴대폰에서도 열린다 |

## 설치 순서

::: steps
1. zip을 푼다
2. `site` 폴더를 열어 그 **안의 파일과 폴더 전부**를 웹 서버의 원하는 폴더에 복사한다

    예를 들어 서버 폴더가 `/var/www/html/physics/sim/`이면 복사한 뒤 `/var/www/html/physics/sim/index.html`이 있어야 한다. `/var/www/html/physics/sim/site/index.html`이 되면 한 단계 더 들어간 것이다

3. 브라우저에서 그 폴더 주소를 연다. 예 `https://physics.sogang.ac.kr/sim/`
4. 아래 확인을 한다
:::

## 설치 뒤 확인

| 볼 것 | 정상 | 아니면 |
|---|---|---|
| 목차 | 1–41장 정사각형 카드 그림이 나온다 | 그림이 비면 `.webp` 설정([서버 설정](#서버-설정에서-확인할-것)) |
| 이론 쪽 (카드 하나를 누른다) | 가운데 빨간 수식이 수식 모양으로 나온다 | 수식 자리가 비면 `.js`, `.mjs` 설정 |
| 이론 쪽 그림 | 오른쪽 그림이 보인다 | 비면 `.svg` 설정 |
| 시뮬레이션 (아래 "다음 →") | ▶를 누르면 장면이 움직인다 | 장면이 비면 `.js`, `.mjs` 설정 |

## 서버 설정에서 확인할 것

대부분의 Apache, nginx, IIS 기본 설정으로 그대로 돌아간다. 아래 표의 파일 형식(Content-Type)만 확인한다.

| 확장자 | 서버가 보내야 하는 Content-Type | 틀리면 생기는 일 |
|---|---|---|
| `.js`, `.mjs` | `text/javascript` (또는 `application/javascript`) | 브라우저가 프로그램을 거부한다. 수식 자리가 비고 시뮬레이션 장면이 빈다 |
| `.svg` | `image/svg+xml` | 이론 쪽 그림이 안 보인다 |
| `.webp` | `image/webp` | 목차 카드 그림이 안 보인다 |
| `.woff2` | `font/woff2` | 수식 글꼴이 다르게 보일 수 있다 |

`.mjs`와 `.webp`가 빠진 서버가 흔하다. 빠졌으면 아래처럼 더한다.

:::: tabs
::: {.tab os=Apache}
`site` 폴더(서버에 복사한 곳)에 `.htaccess` 파일을 만들거나 서버 설정에 넣는다.

```text
AddType text/javascript .mjs
AddType image/webp .webp
AddType font/woff2 .woff2
```

`.htaccess`가 듣지 않으면 그 폴더에 `AllowOverride FileInfo`(또는 `All`)가 허용되어 있는지 본다.
:::
::: {.tab os=nginx}
`mime.types` 파일의 `types { … }` 안에 없으면 더하고 nginx를 다시 읽힌다(`nginx -s reload`).

```text
text/javascript  js mjs;
image/webp       webp;
font/woff2       woff2;
```
:::
::: {.tab os=IIS}
`site` 폴더(서버에 복사한 곳)에 `web.config`를 둔다.

```xml
<configuration>
  <system.webServer>
    <staticContent>
      <remove fileExtension=".mjs" />
      <mimeMap fileExtension=".mjs" mimeType="text/javascript" />
      <remove fileExtension=".webp" />
      <mimeMap fileExtension=".webp" mimeType="image/webp" />
      <remove fileExtension=".woff2" />
      <mimeMap fileExtension=".woff2" mimeType="font/woff2" />
    </staticContent>
  </system.webServer>
</configuration>
```
:::
::::

확인 명령이다. 주소는 설치한 곳으로 바꾼다. Windows PowerShell에서는 `curl` 대신 `curl.exe`라고 쓴다.

```text
curl -sI https://physics.sogang.ac.kr/sim/vendor/katex/katex.mjs
```

```output
HTTP/1.1 200 OK
Content-Type: text/javascript
…
```

`Content-Type`이 `text/javascript`나 `application/javascript`면 된다. `application/octet-stream`이나 `text/plain`이면 위 설정을 더한다. `.webp`, `.svg`도 같은 식으로 카드 그림(`assets/cards/ch05-index.webp`)과 그림(`chapters/ch05/fig/f1_fbd.svg`)을 확인한다.

## 새 판으로 바꿀 때

사이트 관리자가 새 zip을 주면

::: steps
1. 서버의 사이트 폴더 안 파일을 모두 지운다. 위에서 만든 `.htaccess`, `web.config`는 남긴다
2. 새 zip의 `site` 폴더 안 내용 전부를 복사한다
3. 브라우저에서 강력 새로고침(<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>, Mac은 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>)으로 열어 [설치 뒤 확인](#설치-뒤-확인)을 한다
:::

::: warn
덮어쓰기만 하면 새 판에서 지운 파일이 서버에 남는다. 남은 파일이 화면을 깨뜨리지는 않지만 예전 쪽이 주소로 열린다. 지우고 넣는다.
:::

## 캐시 (선택)

브라우저가 예전 파일을 오래 기억하면 새 판이 바로 보이지 않는다. 서버에서 html 파일의 캐시를 짧게 두면 좋다.

:::: tabs
::: {.tab os=Apache}
```text
<FilesMatch "\.html$">
  Header set Cache-Control "no-cache"
</FilesMatch>
```
(`mod_headers`가 켜져 있어야 한다)
:::
::: {.tab os=nginx}
```text
location ~* \.html$ { add_header Cache-Control "no-cache"; }
```
:::
::: {.tab os=IIS}
IIS 관리자 → 사이트 폴더 → **HTTP 응답 헤더** → **일반 헤더 설정** → **웹 콘텐츠 만료**를 **즉시**로 둔다.
:::
::::

## 내 컴퓨터에서 미리 보기

서버에 올리기 전에 보고 싶으면 `site` 폴더에서 터미널을 열고

```text
python3 -m http.server 8800 --bind 127.0.0.1
```

(Windows는 `py -m http.server 8800 --bind 127.0.0.1`)을 실행한 뒤 브라우저로 `http://127.0.0.1:8800/`을 연다. `index.html`을 두 번 눌러 열면 수식 자리와 시뮬레이션 장면이 빈다. 브라우저가 파일로 연 쪽에서는 프로그램(모듈)을 막기 때문이며 서버 문제가 아니다.

## 문의

사이트 내용과 수정은 사이트 관리자(물리학과 일반물리 담당)에게 묻는다. 사이트 파일 원본은 GitHub 저장소 <https://github.com/nangman98/sogang-general-physics>에 있다. 고치는 방법은 `manual/관리_매뉴얼.pdf`에 있다.
