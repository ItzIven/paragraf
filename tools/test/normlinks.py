# Paragrafen-Links im Browser. Aufruf im Projektordner: python3 tools/test/normlinks.py <inhaltsdateien.json>
import http.server, threading, functools, sys, json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8767), functools.partial(H, directory='.')); threading.Thread(target=srv.serve_forever, daemon=True).start()
B = 'http://127.0.0.1:8767/'
Q = {'id': 't-q', 'block': 'AO-06', 'niveau': 1, 'sachverhalt': 'Bescheid nach § 164 AO. <b>x</b>', 'frage': 'Welche Norm greift?', 'norm': '§ 173 Abs. 1 Nr. 1, Nr. 2 AO; § 15 StGB',
     'erklaerung': 'Nicht nach § 129. Siehe § 361 Abs. 2.', 'optionen': [{'text': '§ 173 Abs. 1 Nr. 1 AO', 'richtig': True}, {'text': '§ 129 S. 1 AO', 'warum': 'Kein mechanisches Versehen (§ 129 S. 1 AO).'}]}
C = {'id': 't-c', 'block': 'AO-06', 'front': 'Was regelt § 169 AO?', 'back': 'Frist **vier Jahre** (§ 169 Abs. 2 S. 1 Nr. 2).', 'norm': '§ 169 Abs. 2 S. 1 Nr. 2 AO'}
S = {'id': 't-s', 'block': 'AO-06', 'titel': 'Test', 'schritte': [{'titel': 'Frist', 'norm': '§ 169 Abs. 1', 'detail': 'Beginn § 170 Abs. 2.'}, {'titel': 'Folge', 'norm': '§ 47 AO'}], 'hinweise': ['Hemmung § 171 Abs. 3 AO.']}
with sync_playwright() as pw:
    b = pw.chromium.launch(); errs = []
    for w, h in ((390, 844), (820, 1180)):
        c = b.new_context(viewport={'width': w, 'height': h}); c.route('**/*.supabase.co/**', lambda r: r.abort()); p = c.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto(B); p.wait_for_selector('#new')
        def lade(packs):
            p.evaluate("async a=>{localStorage.setItem('paragraf.device',JSON.stringify({theme:'dark',fontScale:1,active:'p1',profiles:[{id:'p1',name:'T',color:'#7aa'}]}));const i=await import('/js/idb.js');await i.set('paragraf.content.local',a)}", packs)
        def go(x): p.goto('about:blank'); p.goto(B + x); p.wait_for_timeout(500); assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), ('zu breit', x, w)
        def offen(sel, para, treffer=None):
            p.locator(sel).first.click(); p.wait_for_selector('#gesetz .ges-text'); t = p.inner_text('#gesetz .ges-titel b'); assert t == para, (t, para)
            if treffer: assert treffer in p.inner_text('#gesetz .treffer'), (para, p.inner_text('#gesetz .treffer')[:80])
            p.click('#gesetz [data-close]'); assert p.locator('#gesetz').is_hidden()
        lade([{'fach': 'AO', 'version': 't', 'cards': [C], 'questions': [Q], 'schemas': [S]}])
        # Karte: vorher nur der sichtbare Paragraf, nichts aus der Lösung
        go('#/karten/block/AO-06'); assert p.locator('.flash .nl').count() == 1 and p.inner_text('.ges-btn') == '§ Gesetz'
        offen('.q .nl', '§ 169 AO'); assert p.locator('#show').count(), 'Klick auf Norm darf nicht aufdecken'
        p.click('#show'); assert p.inner_text('.ges-btn') == '§ 169 AO'
        offen('.ges-btn', '§ 169 AO', 'vier Jahre'); offen('.a .margin .nl', '§ 169 AO', 'vier Jahre'); offen('.a .body .nl', '§ 169 AO', 'vier Jahre')
        # Frage: Optionen vorher ohne Link, nachher mit
        go('#/pruefen/block/AO-06'); 
        if p.locator('#next').count() == 0: p.locator('#go, .btn--primary').first.click(); p.wait_for_timeout(300)
        assert p.locator('.opt .nl').count() == 0 and p.locator('.flash .nl').count() == 1 and p.inner_text('.ges-btn') == '§ Gesetz'
        assert p.locator('.flash b:text-is("x")').count() == 0
        p.locator('button.opt', has_text='129').click(); assert p.locator('button.opt[aria-pressed=true]').count() == 1; p.click('#next')
        assert p.locator('.opt.wrong.gewaehlt').count() == 1 and p.locator('.opt.right').count() == 1
        offen('.opt.right .nl', '§ 173 AO', '1.'); offen('.opt.wrong .why .nl', '§ 129 AO'); offen('.a .margin .nl:nth-of-type(2)', '§ 173 AO', '2.'); offen('.a .body .nl:has-text("361")', '§ 361 AO', '(2)')
        a = p.locator('.a a.nl'); assert a.count() == 1 and a.get_attribute('href').endswith('/stgb/__15.html')
        p.screenshot(path=f'/tmp/frage_{w}.png', full_page=True)
        go('#/schemata/t-s'); offen('.step .norm .nl', '§ 169 AO'); offen('.step .detail .nl', '§ 170 AO', '(2)'); offen('.why-list .nl', '§ 171 AO', '(3)')
        go('#/suche'); p.locator('input[type=search], input').first.fill('vier jahre'); p.wait_for_timeout(500); p.locator('details.hit summary').first.click(); offen('.hit .muted .nl', '§ 169 AO', 'vier Jahre')
        # Klausurmodus und Rückblick
        c.close()
    # Alle echten Inhalte: jede Fundstelle in jedem Text muss einen vorhandenen Paragrafen öffnen
    if sys.argv[1:]:
        p = b.new_page(); p.goto(B); r = p.evaluate("""async packs=>{const N=await import('/js/normen.js'),G=await import('/js/gesetz.js');const I=(await(await fetch('/content/gesetze/index.json')).json()).gesetze;N.setLaws(I);const L={};for(const g of I)L[g.k]=new Map((await(await fetch(`/content/gesetze/${g.k.toLowerCase()}.json`)).json()).p.filter(x=>x.n).map(x=>[x.n,x.a]));
          const RI=await import('/js/richtlinien.js'),W=(await(await fetch('/content/richtlinien/index.json')).json()).werke;RI.setRili(W);for(const g of W)L[g.k]=new Map((await(await fetch(`/content/richtlinien/${g.k.toLowerCase()}.json`)).json()).p.map(x=>[x.n,x.a]));let n=0,leer=[],ohne=[];const t=(id,s,norm)=>{if(!s)return;const d=document.createElement('div');d.innerHTML=N.linkify(s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),{wahl:N.wahl(norm),rwahl:RI.rwahl(norm)});if(d.textContent!==s)leer.push(id+' Text verändert');for(const b of d.querySelectorAll('[data-ref]')){n++;const r=N.parseRef(b.dataset.ref),a=L[r.k].get(r.n);if(!a)leer.push(id+' '+b.dataset.ref);else if(RI.istRili(r.k)?(r.abs||r.nr)&&!r.wort&&(z=>z.hit==null&&!z.ganz)(G.rziel(a,r)):(r.abs||r.nr)&&G.ziel(a,r).hit==null)ohne.push(id+' '+b.textContent+' '+b.title);}};
          for(const d of packs){for(const x of d.cards)for(const s of[x.front,x.back,x.norm])t(x.id,s,x.norm);for(const x of d.questions)for(const s of[x.sachverhalt,x.frage,x.erklaerung,x.norm,...(x.optionen||[]).flatMap(o=>[o.text,o.warum])])t(x.id,s,x.norm);for(const x of d.schemas)for(const y of x.schritte)for(const s of[y.norm,y.detail,y.falle])t(x.id,s,y.norm)}return{n,leer,ohne}}""", [json.load(open(f)) for f in sys.argv[1:]])
        print(r['n'], 'Links; ins Leere:', len(r['leer']), r['leer'][:5], '; Absatz/Nummer nicht gefunden (öffnet am Anfang):', len(r['ohne'])); print('\n'.join(r['ohne'][:25])); assert not r['leer']
    print('FEHLER', errs); assert not errs
    b.close()
srv.shutdown()
