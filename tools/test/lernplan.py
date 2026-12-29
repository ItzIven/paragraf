# Lernplan im Browser. Vorher im Projektordner: python3 -m http.server 8765. Inhalte optional aus ../paragraf-inhalte
import json,os,re
from playwright.sync_api import sync_playwright
B='http://localhost:8765/'; H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
packs=[json.load(open(f'../paragraf-inhalte/{f}.json')) for f in ['ao','ust','est','bilr','bdg']] if os.path.exists('../paragraf-inhalte/ao.json') else []
rows=[{'fach':d['fach'],'version':d['version'],'updated_at':'x','data':d} for d in packs]
def handler(r):
    u=r.request.url
    if r.request.method=='OPTIONS': return r.fulfill(status=200,headers=H)
    if 'versionen' in u: return r.fulfill(headers=H,json=[{k:p[k] for k in('fach','version','updated_at')} for p in rows])
    if 'mit_code' in u: return r.fulfill(headers=H,json=rows)
    r.fulfill(status=404,headers=H,json={})
def ctx(b,w,h,theme='dark',uhr='2026-12-29T10:00:00'):
    c=b.new_context(viewport={'width':w,'height':h},locale='de-DE',timezone_id='Europe/Berlin'); c.route('**/*.supabase.co/**',handler); p=c.new_page(); p.clock.install(time=uhr); p.goto(B)
    p.evaluate("t=>{localStorage.setItem('paragraf.device',JSON.stringify({theme:t,fontScale:1,active:'p1',profiles:[{id:'p1',name:'Test',color:'#7aa'}]}));localStorage.setItem('paragraf.zugang','testcode1')}",theme); return c,p
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); c,p=ctx(b,390,844); errs=[]
    def watch(p): p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:m.type=='error' and errs.append(m.text))
    watch(p)
    def go(h,g=None):
        g=g or p; g.goto('about:blank'); g.goto(B+h); g.wait_for_selector('#view > *'); g.wait_for_timeout(500); o=g.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and print('ÜBERBREITE',h,o)
    def shot(n,g=None): (g or p).wait_for_timeout(200); (g or p).screenshot(path=f'/tmp/p_{n}.png',full_page=n.startswith('plan'))
    alt={'cards':{'ao-c-011':{'due':1,'ivl':9,'ease':2.5,'reps':4,'lapses':0,'t':1000,'first':5}},'answers':{'q1':{'ok':[True],'t':1000}},'days':{'2026-12-01':7},'exams':[],'blocks':{'AO-01':{'status':2,'t':5}},'settings':{'dailyGoal':40,'newPerDay':20,'faecher':['AO','ESt','USt','BdG','BilR']},'t':1000}
    p.evaluate("a=>localStorage.setItem('paragraf.p.p1',JSON.stringify(a))",alt)
    go('#/heute'); print(re.sub(r'\n+',' | ',p.inner_text('.hero'))); shot('heute')
    assert p.locator('.todo.dran').count()==1
    # Liste abarbeiten
    for _ in range(12):
        x=p.locator('.hero .btn--primary'); href=x.get_attribute('href') if x.count() else ''
        if href=='#/pruefen/grundlagen':
            go(href); n=0
            while p.locator('.opt, #calc').count() and n<40:
                n+=1
                if p.locator('.opt').count(): p.locator('.opt').first.click()
                else: p.fill('#calc','1')
                p.click('#next'); p.click('#next')
            print('Grundlagenrunde',n,'Fragen'); go('#/heute'); continue
        if not href.startswith('#/karten/'): break
        go(href)
        while p.locator('#show').count(): p.click('#show'); p.click('[data-g="3"]')
        go('#/heute')
    print(re.sub(r'\n+',' | ',p.inner_text('.hero'))); shot('heute2')
    go('#/karten/neu'); print('Limit hält:',p.inner_text('.empty b')); p.click('text=10 weitere Karten'); p.wait_for_timeout(200); print('mehr:',p.inner_text('.session-top .small'))
    # Plan eingeben
    go('#/plan'); shot('plan1'); p.fill('#von','2027-04-10'); p.fill('#bis','2027-04-01'); p.click('#ph .btn--block'); print(p.inner_text('#toast')); p.fill('#bis','2027-04-20'); p.click('#ph .btn--block'); assert p.locator('.phase').count()==1
    p.fill('#von','2027-04-15'); p.fill('#bis','2027-04-30'); p.click('#ph .btn--block'); print(p.inner_text('#toast')); assert p.locator('.phase').count()==1
    p.fill('#von',''); p.click('#ph .btn--block'); print(p.inner_text('#toast'))
    p.fill('#kb','2027-09-01'); p.click('#f .btn--primary'); print(p.inner_text('#toast')); p.fill('#kb','2027-05-31'); p.fill('#pr','2027-08-24'); p.fill('#hp','abc') if 0 else p.fill('#hp',''); p.click('#f .btn--primary'); print(p.inner_text('#toast'),p.inner_text('.sub'),'| Hinweis weg:',p.locator('.notice').count()==0,'| Praxis:',p.input_value('#hp'))
    p.uncheck('#au'); p.fill('#np','2'); p.click('#f .btn--primary'); print(p.inner_text('section.panel p >> nth=0')); p.check('#au'); p.click('#f .btn--primary')
    p.fill('#hand','90'); p.press('#hand','Tab'); p.wait_for_timeout(200); shot('plan2'); go('#/heute'); print(p.inner_text('.ring').replace('\n',' '))
    # Lernzeit: aktiv zählt, Pause nicht
    def zeit(): return p.evaluate("()=>import('./js/plan.js').then(m=>m.wochenzeit())")
    go('#/karten/faellig') if 0 else go('#/schemata'); z=zeit()
    for _ in range(6): p.mouse.wheel(0,50); p.mouse.click(5,5); p.clock.run_for(10000)
    a=zeit()-z; p.clock.run_for(600000); print('60 s aktiv gezählt:',a,'| 10 min untätig zusätzlich:',zeit()-z-a); go('#/heute'); z=zeit(); p.mouse.click(5,5); p.clock.run_for(60000); print('auf Heute gezählt:',zeit()-z)
    d=json.loads(p.evaluate("localStorage.getItem('paragraf.p.p1')")); print('Altdaten:',d['answers']['q1']['ok'],d['days']['2026-12-01'],d['blocks']['AO-01']['status'],d['cards']['ao-c-011']['reps'],d['settings']['dailyGoal'])
    stand=json.dumps(d)
    # andere Zeitpunkte
    for t,n in (('2027-02-10T10:00:00','studium'),('2027-06-15T10:00:00','klausur'),('2027-09-10T10:00:00','vorbei')):
        k,q=ctx(b,390,844,uhr=t); watch(q); q.evaluate("s=>localStorage.setItem('paragraf.p.p1',s)",stand); go('#/heute',q); print(n,re.sub(r'\n+',' | ',q.inner_text('.hero'))[:260]); shot(n,q); go('#/plan',q); print(q.inner_text('.sub'),'|',q.inner_text('section.panel p >> nth=0')); k.close()
    k,q=ctx(b,820,1180,'light'); watch(q); q.evaluate("s=>localStorage.setItem('paragraf.p.p1',s)",stand); go('#/heute',q); shot('ipad',q); go('#/plan',q); shot('planipad',q); go('#/einstellungen',q)
    p.wait_for_timeout(500); c.set_offline(True); go('#/plan'); print('offline',p.inner_text('h1'))
    print('FEHLER',[e for e in errs if '404' not in e and 'ERR_' not in e]); b.close()
