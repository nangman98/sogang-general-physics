"""사이트 미리보기 서버. 사이트 폴더 맨 위에서

    python3 tools/serve.py        (Windows는 py tools/serve.py)

를 실행하면 http://127.0.0.1:8800 에서 사이트가 열리고 브라우저도 자동으로 뜬다. 끄려면 Ctrl+C.
python -m http.server 와 같지만, Windows 레지스트리 설정 때문에 .js 파일이 글자 파일로
전달되어 시뮬레이션이 빈 화면이 되는 일을 막으려고 파일 형식을 직접 정해 둔다.
"""
import functools
import http.server
import pathlib
import sys
import webbrowser

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8800


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
        '.html': 'text/html', '.svg': 'image/svg+xml', '.webp': 'image/webp',
        '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')   # 고친 파일이 새로고침에 바로 보이게
        super().end_headers()

    def log_message(self, *args):
        pass


def main():
    url = f'http://127.0.0.1:{PORT}/'
    try:
        server = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Handler, directory=str(ROOT)))
    except OSError:
        print(f'{PORT}번 포트를 이미 쓰고 있다. 미리보기가 이미 켜져 있으면 브라우저에서 {url} 을 연다.')
        webbrowser.open(url)
        return
    print(f'미리보기 켜짐  {url}')
    print('끄려면 이 창에서 Ctrl+C')
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n미리보기 꺼짐')


if __name__ == '__main__':
    main()
