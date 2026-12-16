---
title: 미리보기 켜고 끄기
lead: 고친 결과를 올리기 전에 내 컴퓨터에서 확인하려면 미리보기 서버를 켠다. 파일을 고칠 때마다 켜 두고 쓴다.
---

## 왜 미리보기 서버가 있어야 하나

html 파일을 더블클릭해서 브라우저로 열면 쪽 모양은 나오지만 **수식이 모두 빈칸이 되고 시뮬레이션 장면이 하얗게 빈다.** 사이트의 프로그램(js)이 모듈 방식이라 브라우저가 파일을 직접 열 때는 실행하지 않기 때문이다.

![html 파일을 더블클릭해서 연 시뮬레이션 쪽. 빨간 식 자리(①)와 장면(②)이 비어 있다](img/file-open.webp)

주소창이 `file:///C:/Users/…`나 `file:///Users/…`로 시작하면 이렇게 연 것이다. 미리보기 서버로 열면 주소가 `http://127.0.0.1:8800/…`이 된다.

## 켜기

::: steps
1. VS Code에서 사이트 폴더를 연다([GitHub 계정과 사이트 파일 받기](get-files.html#vs-code로-사이트-폴더-열기))
2. 메뉴 **터미널(Terminal) → 새 터미널(New Terminal)**을 누른다. 화면 아래에 글자를 입력하는 창이 열린다
3. 아래 명령을 입력하고 <kbd>Enter</kbd>를 누른다

    :::: tabs
    ::: {.tab os=Windows}
    ```text
    py tools/serve.py
    ```
    :::
    ::: {.tab os=Mac}
    ```text
    python3 tools/serve.py
    ```
    :::
    ::::

4. 아래 글이 나오고 브라우저가 저절로 열려 목차가 보인다

    ```output
    미리보기 켜짐  http://127.0.0.1:8800/
    끄려면 이 창에서 Ctrl+C
    ```

5. 터미널은 닫지 않고 둔다. 닫으면 미리보기도 꺼진다
:::

브라우저가 저절로 열리지 않으면 브라우저 주소창에 직접 넣는다.

```text
http://127.0.0.1:8800
```

::: warn
명령은 **사이트 폴더에서** 실행해야 한다. 터미널 맨 앞(프롬프트)에 `sogang-general-physics`가 보이는지 확인한다. 다른 폴더에서 실행하면 "No such file or directory" 또는 "can't open file"이 나온다.
:::

::: info
`localhost:8800`도 같은 곳이지만 컴퓨터에 따라 연결이 안 되는 일이 있다. 이 매뉴얼은 늘 `127.0.0.1`을 쓴다.
:::

## 특정 쪽 열기

주소 뒷부분이 파일 위치와 같다. 사이트 폴더 안의 `chapters/ch05/law-sim.html`은 이 주소다.

```text
http://127.0.0.1:8800/chapters/ch05/law-sim.html
```

목차에서 카드를 눌러 찾아가도 된다. 주소로 파일을 찾는 법은 [고칠 파일 찾기](find.html)에 있다.

## 고친 뒤 보기

::: steps
1. VS Code에서 파일을 고치고 저장한다(<kbd>Ctrl</kbd>+<kbd>S</kbd>, Mac은 <kbd>Cmd</kbd>+<kbd>S</kbd>)
2. 브라우저에서 새로고침한다(<kbd>F5</kbd>, Mac은 <kbd>Cmd</kbd>+<kbd>R</kbd>)
:::

미리보기 서버는 브라우저에게 "저장해 두지 말라"고 알리므로 보통 새로고침 한 번이면 바뀐다. 그래도 예전 모습이면 강력 새로고침을 한다(<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>, Mac은 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd>).

::: warn
VS Code 탭 이름 옆에 흰 동그라미(●)가 있으면 아직 저장하지 않은 것이다. 저장해야 브라우저에 반영된다.
:::

## 끄기

터미널 창을 한 번 누르고 <kbd>Ctrl</kbd>+<kbd>C</kbd>를 누른다(Mac도 <kbd>Ctrl</kbd>+<kbd>C</kbd>).

```output
미리보기 꺼짐
```

VS Code를 닫아도 같이 꺼진다.

## 미리보기를 켠 채로 다른 명령 쓰기

목차 다시 만들기처럼 다른 명령을 실행할 때는 터미널을 하나 더 연다. 터미널 창 오른쪽 위 **+** 단추를 누르면 새 터미널이 열린다. 미리보기가 켜진 첫 터미널은 그대로 둔다.

터미널 사이를 오갈 때는 터미널 창 오른쪽의 목록에서 고른다.

## 이미 켜져 있다고 나올 때

```output
8800번 포트를 이미 쓰고 있다. 미리보기가 이미 켜져 있으면 브라우저에서 http://127.0.0.1:8800/ 을 연다.
```

다른 터미널에서 미리보기가 이미 켜져 있다는 뜻이다. 그대로 브라우저에서 열면 된다. 다른 프로그램이 8800번을 쓰고 있어서 목차가 안 나오면 다른 번호로 켠다.

:::: tabs
::: {.tab os=Windows}
```text
py tools/serve.py 8801
```
:::
::: {.tab os=Mac}
```text
python3 tools/serve.py 8801
```
:::
::::

그러면 주소도 `http://127.0.0.1:8801`이 된다.

## 휴대폰 화면 미리 보기

미리보기 서버는 내 컴퓨터 안에서만 열린다. 휴대폰으로는 열 수 없다. 대신 브라우저의 개발자 도구로 휴대폰 크기를 흉내 낸다(Chrome, Edge).

::: steps
1. 볼 쪽을 연 채로 <kbd>F12</kbd>(Mac은 <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd>)를 누른다
2. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd>(Mac은 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd>)를 누른다. 화면이 휴대폰 크기로 바뀐다
3. 위쪽 **Dimensions** 목록에서 iPhone이나 Galaxy를 고른다
4. 다 봤으면 <kbd>F12</kbd>를 다시 눌러 닫는다
:::

올린 뒤에는 실제 휴대폰으로 사이트 주소를 열어 한 번 더 본다.

## 미리보기 서버가 하는 일

`tools/serve.py`는 Python에 들어 있는 웹 서버(`http.server`)에 두 가지를 더했다.

| 더한 것 | 까닭 |
|---|---|
| 파일 형식을 직접 정한다(`.js`는 `text/javascript` 등) | 일부 Windows 컴퓨터는 설정 때문에 `.js`를 글 파일로 보내 시뮬레이션이 빈 화면이 된다 |
| 브라우저에게 저장해 두지 말라고 알린다(`Cache-Control: no-store`) | 고친 파일이 새로고침에 바로 보이게 한다 |

`python -m http.server 8800 --bind 127.0.0.1`로 켜도 대부분 되지만 위 두 문제가 생길 수 있어 `serve.py`를 쓴다.
