"""Pelayan tempatan tanpa cache: pengganti `python -m http.server`.

`python -m http.server` tidak menghantar Cache-Control, jadi browser boleh terus guna js/*.js lama
(modul ES dicache secara heuristik) walaupun fail sudah berubah. Pelayan ini minta browser sentiasa
menyemak semula (304 kalau tak berubah), jadi muat semula biasa sentiasa dapat binaan terkini.

Guna: python tools/serve.py [port]   (lalai 8123), kemudian buka http://127.0.0.1:<port>/
"""
import functools, http.server, os, sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, must-revalidate')
        super().end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    handler = functools.partial(NoCache, directory=root)
    print(f'Pusaka Kampung: http://127.0.0.1:{port}/  (tanpa cache, folder {root})')
    http.server.ThreadingHTTPServer(('127.0.0.1', port), handler).serve_forever()
