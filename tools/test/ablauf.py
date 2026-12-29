# Ablauf im Browser (Playwright). Vorher im Projektordner: python3 -m http.server 8765
import json,re,sys
from playwright.sync_api import sync_playwright
B='http://localhost:8765/'; FA=json.load(open('content/faelle/ao.json'))['faelle']
H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
remote={}
def handler(r):
    q=r.request
    if q.method=='OPTIONS': return r.fulfill(status=200,headers=H)
    if '/auth/' in q.url: return r.fulfill(headers=H,json={'access_token':'x','refresh_token':'y','expires_in':3600,'expires_at':9999999999,'user':{'id':'u1'}})
    if 'progress' in q.url:
        if q.method=='GET': return r.fulfill(headers=H,json=[remote] if remote else [])
        b=q.post_data_json; b=b[0] if isinstance(b,list) else b; remote.clear(); remote.update(b); return r.fulfill(headers=H,json=[])
    r.fulfill(status=404,headers=H,json={})
def ctx(b,w,h,theme='dark'):
    c=b.new_context(viewport={'width':w,'height':h},locale='de-DE'); c.route('**/*.supabase.co/**',handler); p=c.new_page(); p.goto(B)
    p.evaluate("t=>localStorage.setItem('paragraf.device',JSON.stringify({theme:t,fontScale:1,active:'p1',profiles:[{id:'p1',name:'Test',color:'#7aa',session:{access_token:'x',refresh_token:'y',expires_at:9999999999,user:{id:'u1'}}}]}))",theme); return c,p
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); c,p=ctx(b,390,844); errs=[]
    def watch(p): p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:m.type=='error' and errs.append(m.text))
    watch(p)
    def go(h,pg=None):
        pg=pg or p; pg.goto('about:blank'); pg.goto(B+h); pg.wait_for_timeout(500); o=pg.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and print('ÜBERBREITE',h,o)
    alt={'cards':{'alt-1':{'due':1,'ivl':9,'ease':2.5,'reps':4,'lapses':0,'t':1000}},'answers':{'q1':{'ok':[True],'t':1000}},'days':{'2026-12-01':7},'exams':[],'blocks':{'AO-01':{'status':2,'t':5}},'t':1000}
    p.evaluate("a=>localStorage.setItem('paragraf.p.p1',JSON.stringify(a))",alt)
    n=[0]
    def shot(name,pg=None): (pg or p).wait_for_timeout(300); (pg or p).screenshot(path=f'/tmp/s_{name}.png')
    go('#/heute'); shot('heute'); go('#/faelle'); shot('liste')
    for f in FA:
        go(f"#/faelle/{f['id']}"); f is FA[0] and shot('detail'); go(f"#/faelle/{f['id']}/lesen"); f is FA[0] and shot('lesen'); print(f['id'],'Normlinks',p.locator('.loesung .nl').count()); p.click('#weiter'); p.wait_for_timeout(200)
        sol=[m.split('|')[0] for l in f['loesung'] for m in re.findall(r'\{\{(.+?)\}\}',l.get('t',''))]
        assert p.locator('.lk').count()==len(sol)
        for i,s in enumerate(sol): p.locator('.lk').nth(i).fill('quatsch' if i==3 else s)
        p.click('#pruef'); print(p.inner_text('#erg').split('\n')[0]); f is FA[0] and shot('luecken'); p.click('#pruef'); p.wait_for_timeout(200)
        p.click('.notiz button'); assert p.locator('#fr').count(); p.fill('#fr','Honorar?\nSpende?'); p.fill('#no','173 AO\n§ 129 AO, § 355'); p.check('#ti'); p.click('.notiz button')
        p.click('#ab'); assert p.locator('#tx').count(),'zu kurz muss blocken'
        p.click('#abg'); p.click('.sheet button'); assert p.locator('.sheet').count(); p.fill('#a1','§ 129 AO'); p.fill('#a2','offenbare Unrichtigkeit'); p.fill('#a3','<img src=x onerror=alert(1)> war bekannt.'); p.click('.sheet button'); p.type('#tx','Weiter § 173 AO '*6); f is FA[0] and shot('schreiben')
        v=p.input_value('#tx'); go(f"#/faelle/{f['id']}/schreiben"); assert p.input_value('#tx')==v,'Entwurf weg'; print('Timer nach Neustart',p.inner_text('#timer'))
        p.click('#ab'); p.wait_for_timeout(200); assert p.locator('.eigener img').count()==0
        boxes=p.locator('[data-p]'); assert boxes.count()==len(f['punkte'])
        for i in range(0,boxes.count(),2): boxes.nth(i).check()
        f is FA[0] and shot('punkte'); go(f"#/faelle/{f['id']}/schreiben"); assert p.locator('[data-p]:checked').count()==(len(f['punkte'])+1)//2
        p.click('#fertig'); p.wait_for_timeout(200); print(p.inner_text('.result-big'),'Entwurf gelöscht:',p.evaluate("Object.keys(localStorage).filter(k=>k.includes('entwurf')).length")==0); f is FA[0] and shot('ergebnis')
    go('#/heute'); shot('heute2'); go('#/faelle/wiederholen'); start=int(p.inner_text('.session-top .small').split('/')[1]); k=0
    while p.locator('#antw').count() and k<80:
        p.fill('#antw textarea','x'); p.click('#antw button'); k==0 and shot('wdh'); p.click('[data-ok="%d"]'%(0 if k==0 else 1)); k+=1
    print('Wiederholung',start,'Punkte,',k,'Runden:',p.inner_text('h1')); go('#/faelle/wiederholen'); print(p.inner_text('h1'))
    d=json.loads(p.evaluate("localStorage.getItem('paragraf.p.p1')")); print('Altdaten',d['cards']['alt-1']['reps']==4,d['answers']['q1']['ok'],d['days']['2026-12-01'],d['blocks']['AO-01']['status'])
    p.wait_for_timeout(3200); print('Remote',len(remote['data']['punkte']),{k:len(v['versuche']) for k,v in remote['data']['faelle'].items()},'alt-1' in remote['data']['cards'])
    # zweites Gerät bekommt alles
    c2,p2=ctx(b,820,1180,'light'); watch(p2); go('#/faelle',p2); p2.wait_for_timeout(1200); go('#/faelle',p2); shot('ipad',p2); print('Gerät 2',p2.locator('.fall-karte .pill').all_inner_texts()); go('#/heute',p2); shot('ipad2',p2)
    # Speicher voll
    go(f"#/faelle/{FA[0]['id']}/schreiben"); p.evaluate("void(Storage.prototype.setItem=()=>{throw new Error('voll')})"); p.fill('#fr','a'); print('Speicher voll:',p.inner_text('#toast'))
    # falsche Adresse, offline
    go('#/faelle/gibtsnicht'); print(p.inner_text('h1')); p.wait_for_timeout(800); c.set_offline(True); go(f"#/faelle/{FA[1]['id']}/lesen"); print('offline',p.locator('.lz').count(),p.evaluate("document.fonts.check('16px Saira')")); c.set_offline(False)
    c3,p3=ctx(b,1180,820); watch(p3); go(f"#/faelle/{FA[0]['id']}/lesen",p3); p3.click('.loesung .nl'); shot('quer',p3); go('#/karten/faellig',p3); p3.click('#show'); shot('karte',p3)
    print('FEHLER',[e for e in errs if '404' not in e and 'ERR_INTERNET' not in e]); b.close()
