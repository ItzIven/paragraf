# Richtlinien im Browser: python3 tools/test/richtlinien.py (startet eigenen Server)
import http.server, threading, functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8768), functools.partial(H, directory='.')); threading.Thread(target=srv.serve_forever, daemon=True).start()
B = 'http://127.0.0.1:8768/'
K = [{'id': 'r1', 'block': 'E-07', 'front': 'AfA-Bemessungsgrundlage?', 'back': 'Siehe R 7.4 Abs. 2 EStR und H 7.3 „Kaufpreisaufteilung“ EStH.\n| a | b |\n|---|---|\n| H 15.7 (4) EStH | x |', 'norm': '§ 7 Abs. 4 EStG; R 7.3 EStR; AEAO zu § 122 Nr. 2.12; Abschn. 3.12 Abs. 1 UStAE'}]
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    for w, h in ((390, 844), (1180, 820)):
        c = b.new_context(viewport={'width': w, 'height': h}); c.route('**/*.supabase.co/**', lambda r: r.abort()); p = c.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto(B); p.wait_for_selector('#new')
        p.evaluate("async a=>{localStorage.setItem('paragraf.device',JSON.stringify({theme:'dark',fontScale:1,active:'p1',profiles:[{id:'p1',name:'T',color:'#7aa'}]}));const i=await import('/js/idb.js');await i.set('paragraf.content.local',a)}", [{'fach': 'ESt', 'version': 't', 'cards': K, 'questions': [], 'schemas': []}])
        def go(x): p.goto('about:blank'); p.goto(B + x); p.wait_for_timeout(500)
        def offen(sel, titel, treffer=None):
            p.locator(sel).first.click(); p.wait_for_selector('#gesetz .ges-text'); t = p.inner_text('#gesetz .ges-titel b'); assert t == titel, (t, titel)
            if treffer: assert treffer in p.locator('#gesetz .treffer, #gesetz .absatz').first.inner_text(), (titel, p.locator('#gesetz .treffer').first.inner_text()[:90])
            assert 'Bundesministerium der Finanzen' in p.inner_text('#gesetz') or titel.startswith('§')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        zu = lambda: p.click('#gesetz [data-close]')
        go('#/karten/block/E-07'); assert p.locator('.flash .nl').count() == 0; p.click('#show'); assert p.inner_text('.ges-btn') == '§ 7 EStG'
        offen('.a .body .nl:has-text("R 7.4")', 'R 7.4 EStR', 'auf das Jahr der Anschaffung'); p.screenshot(path=f'/tmp/r74_{w}.png'); zu()
        offen('.a .body .nl:has-text("H 7.3")', 'H 7.3 EStH', 'Kaufpreisaufteilung'); p.screenshot(path=f'/tmp/h73_{w}.png')
        q = p.locator('#gesetz .ges-text .nl'); assert q.count() > 0; zu()
        offen('.a table .nl', 'H 15.7 (4) EStH'); zu()
        offen('.a .margin .nl:has-text("AEAO")', 'AEAO zu § 122', '2.12'); p.screenshot(path=f'/tmp/aeao_{w}.png'); zu()
        offen('.a .margin .nl:has-text("3.12")', 'Abschn. 3.12 UStAE', 'Lieferungen gelten'); zu()
        offen('.norm-chips .chip:has-text("R 7.3")', 'R 7.3 EStR'); href = p.get_attribute('#gesetz .ges-text a[target]:last-of-type', 'href'); assert 'esth.bundesfinanzministerium.de/esth/2025/' in href and '#anchor' in href, href
        # Weiterblättern, Inhalt, Gruppe
        p.locator('#gesetz .ges-fuss [data-p]').last.click(); p.wait_for_timeout(150); assert p.inner_text('#gesetz .ges-titel b') == 'H 7.3 EStH'
        p.click('#gesetz [data-inhalt]'); p.wait_for_selector('#gesetz .ges-inhalt'); p.fill('#gesetz input', '7.4'); p.wait_for_timeout(300); assert p.locator('#gesetz .ges-inhalt [data-n]').first.inner_text().startswith('R 7.4'); zu()
        go('#/gesetze'); p.wait_for_selector('form input'); p.screenshot(path=f'/tmp/start_{w}.png', full_page=True)
        for e, t in (('R 7.4', 'R 7.4 EStR'), ('h 7.3 esth', 'H 7.3 EStH'), ('R 4.2 (3)', 'R 4.2 (3) EStR'), ('AEAO 122', 'AEAO zu § 122'), ('Abschn. 3.12', 'Abschn. 3.12 UStAE'), ('173 AO', '§ 173 AO'), ('R 8.5 KStR', 'R 8.5 KStR')):
            go('#/gesetze'); p.fill('form input', e); p.press('form input', 'Enter'); p.wait_for_selector('.ges-text'); assert p.inner_text('.ges-titel b') == t, (e, p.inner_text('.ges-titel b'))
        for e in ('R 99.9', '<img src=x>', 'EStR'): go('#/gesetze'); p.fill('form input', e); p.press('form input', 'Enter'); p.wait_for_timeout(300)
        go('#/gesetze'); p.fill('form input', 'R 5.7'); p.press('form input', 'Enter'); p.wait_for_selector('[data-sec]'); p.locator('[data-sec]').nth(6).click(); p.wait_for_timeout(200); assert 'R 5.7 (' in p.inner_text('.ges-titel b'); p.click('[data-back]'); p.wait_for_selector('[data-sec]')
        c.close()
    # offline: nach dem Vorladen auch ohne Netz lesbar
    c = b.new_context(); c.route('**/*.supabase.co/**', lambda r: r.abort()); p = c.new_page(); p.goto(B); p.wait_for_selector('#new'); p.evaluate("localStorage.setItem('paragraf.device',JSON.stringify({theme:'dark',fontScale:1,active:'p1',profiles:[{id:'p1',name:'T',color:'#7aa'}]}))"); p.reload(); p.wait_for_timeout(9000)
    p.evaluate('navigator.serviceWorker.ready.then(()=>1)'); p.reload(); p.wait_for_timeout(1500); c.set_offline(True); p.goto(B + '#/gesetze/UStAE/3.12'); p.reload(); p.wait_for_selector('.ges-text'); print('offline', p.inner_text('.ges-titel b'))
    print('FEHLER', errs); assert not errs; b.close()
srv.shutdown()
