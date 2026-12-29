# Serverstörung: liefert der Server einzelne Dateien mit 503 aus, startet die App aus dem Cache.
import http.server, threading, functools, os
from playwright.sync_api import sync_playwright
kaputt = set()
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if any(k in self.path for k in kaputt): self.send_error(503); return
        super().do_GET()
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8766), functools.partial(H, directory=os.path.join(os.path.dirname(__file__), '../..')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    U = 'http://127.0.0.1:8766/'
    pg.goto(U); pg.wait_for_selector('.gate'); pg.evaluate('navigator.serviceWorker.ready.then(() => 1)'); pg.wait_for_timeout(1500)
    pg.reload(); pg.wait_for_selector('.gate')
    kaputt.add('js/faelle.js'); kaputt.add('content/blocks.json')
    for _ in range(2):
        pg.reload(); pg.wait_for_selector('.gate', timeout=5000)
    st = pg.evaluate("caches.match('js/faelle.js').then(r => r.status)")
    assert st == 200, st
    print('Störung überstanden, Cache unversehrt')
    b.close()
srv.shutdown()
