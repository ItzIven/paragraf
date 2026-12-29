// Logik des Falltrainers und Zusammenführen des Lernstands: node tools/test/faelle.mjs
import {readFileSync as r} from 'fs';
globalThis.localStorage={d:{},getItem(k){return this.d[k]??null},setItem(k,v){this.d[k]=v},removeItem(k){delete this.d[k]}};globalThis.window={addEventListener(){}};globalThis.document={addEventListener(){}};
const F=await import('../../js/faelle.js');const S=await import('../../js/store.js');
let bad=0;const t=(n,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log('FALSCH',n,a,b)}};
t('tipp',F.passt('grobes Verschuldn',['grobes Verschulden']),true);t('datum',F.passt('14.7.2025',['14.07.2025']),true);t('datum2',F.passt('15.07.2025',['14.07.2025']),false);t('zahl',F.passt('8.950 €',['8.950']),true);t('zahl0',F.passt('8950',['8.950','8950']),true);t('leer',F.passt('  ',['x']),false);t('unz',F.passt('unzulässig',['zulässig']),false);t('ae',F.passt('Aeusserung',['Äußerung']),true);t('kein',F.passt('einen',['keinen']),false);
t('p1',[...F.paragrafen('§ 173 Abs. 1 Nr. 1 AO, §§ 164, 165 AO\n129 AO\n- 177\n§ 173a')].sort(),['129','164','165','173','173a','177'].sort());
t('p2',[...F.paragrafen('Er zahlt 900 € am 14.07.2025')],[]);t('p3',[...F.paragrafen('§ 172 I 1 Nr. 2a, 110 AO')],['172','110']);
for(const f of JSON.parse(r(new URL('../../content/faelle/ao.json',import.meta.url))).faelle){const ids=new Set(f.punkte.map(p=>p.id)),l=f.loesung.filter(x=>x.p);t('alle punkte in lsg',l.map(x=>x.p).sort(),[...ids].sort());for(const x of l){const s=F.loesungen(x.t);if(!s.length)console.log('keine Lücke',f.id,x.p);for(const a of s)t(x.p,F.passt(a[0],a),true)}for(const p of f.punkte)if((p.art==='abgegrenzt')!==!!p.muster)console.log('muster?',p.id)}
// Merge über Sicherung (importData nutzt merge)
S.device.profiles.push({id:'a',name:'A'});S.loadProfile('a');S.progress.cards={c1:{reps:3,ivl:9,t:5}};S.progress.faelle={x:{gelesen:1,versuche:[{t:1,ok:[],n:2}],t:1}};
S.importData(JSON.stringify({app:'paragraf',progress:{cards:{c1:{reps:1,t:3},c2:{reps:1,t:3}},zukunft:{z:1},faelle:{x:{luecken:{r:1,n:2,t:4},versuche:[{t:2,ok:['p'],n:2}],t:9}},punkte:{'x:p':{due:'2026-01-01',t:1}}}}));
t('karte neuer',S.progress.cards.c1.reps,3);t('karte dazu',S.progress.cards.c2.reps,1);t('unbekannt',S.progress.zukunft,{z:1});t('versuche',S.progress.faelle.x.versuche.length,2);t('gelesen',S.progress.faelle.x.gelesen,1);
S.importData(JSON.stringify({app:'paragraf',progress:{cards:{}}}));t('alt ohne felder',S.progress.faelle.x.versuche.length,2);
console.log('Logik-Fehler:',bad);process.exit(bad?1:0);
