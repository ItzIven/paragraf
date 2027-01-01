# Gemischte Runden im Browser. Vorher: python3 -m http.server 8765 ; Aufruf: python3 tools/test/mischen.py <inhalte.json>...
import json,sys
from playwright.sync_api import sync_playwright
B='http://localhost:8765/'
packs=[json.load(open(f)) for f in sys.argv[1:]]
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for w,h in ((390,844),(820,1180),(1180,820)):
        c=b.new_context(viewport={'width':w,'height':h},service_workers='block'); c.route('**/*.supabase.co/**',lambda r:r.abort()); p=c.new_page(); errs=[]
        p.on('pageerror',lambda e:errs.append(str(e))); p.goto(B)
        p.evaluate("async a=>{localStorage.setItem('paragraf.device',JSON.stringify({theme:'dark',fontScale:1,active:'p1',profiles:[{id:'p1',name:'T',color:'#7aa'}]}));const i=await import('/js/idb.js');await i.set('paragraf.content.local',a)}",packs)
        def go(x): p.goto('about:blank'); p.goto(B+x); p.wait_for_timeout(700); assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),('zu breit',x,w)
        go('#/pruefen'); p.click('.mix-liste summary'); ids=[a.get_attribute('href') for a in p.locator('.mix-liste a').all()]; assert len(ids)==8,ids
        p.screenshot(path=f'/tmp/mix_liste_{w}.png')
        for href in ids:
            go(href); n=0
            while p.locator('#next').count():
                rand=p.inner_text('.ruled .margin'); assert '-' not in rand,('Block verraten',rand); assert 'Abgrenzung' not in p.inner_text('#view')
                if p.locator('#calc').count(): p.fill('#calc','1')
                else: p.locator('button.opt').first.click()
                p.click('#next'); assert p.locator('.why-list').count()>=1 and 'Abgrenzung' in p.inner_text('#view')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(href,w,p.evaluate("[...document.querySelectorAll('#view *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(-4).map(e=>e.className+'|'+e.innerText.slice(0,90))"))
                n==0 and href==ids[0] and p.screenshot(path=f'/tmp/mix_{w}.png',full_page=True)
                p.click('#next'); n+=1
            assert 'Auswertung' in p.inner_text('h1'); w==390 and print(href,n)
        go('#/pruefen/mix/gibtsnicht'); assert 'keine Fragen' in p.inner_text('#view')
        assert not errs,errs; print(w,'ok'); c.close()
    b.close()
