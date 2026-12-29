// Lernplan: Verteilung, Wochenziel, Zusammenführen. node tools/test/plan.mjs
globalThis.localStorage={d:{},getItem(k){return this.d[k]??null},setItem(k,v){this.d[k]=v},removeItem(k){delete this.d[k]}};globalThis.window={addEventListener(){}};globalThis.document={addEventListener(){}};
const S=await import('../../js/store.js');const P=await import('../../js/plan.js');const C=await import('../../js/content.js');const R=await import('../../js/srs.js');
let bad=0;const t=(n,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log('FALSCH',n,a,b)}};
const p={...P.STANDARD,phasen:[{von:'2027-01-11',bis:'2027-03-31',art:'theorie'}]};
for(const n of [976,14,1,153,5000]){let o=n,max=0,sum={};for(let d='2026-12-29';d<=p.kartenBis;d=P.plus(d,1)){const k=P.neueAm(o,0,d,p);max=Math.max(max,k);(sum[P.artAm(d,p)]||=[]).push(k);o-=k}t(`Rest ${n}`,o,0);if(n===976)console.log('976 Karten: höchstens',max,'am Tag; Praxis Ø',(sum.praxis.reduce((a,b)=>a+b)/sum.praxis.length).toFixed(1),'Theorie Ø',(sum.theorie.reduce((a,b)=>a+b)/sum.theorie.length).toFixed(1))}
// jeder zweite Tag ausgelassen: trotzdem fertig
{let o=976,i=0;for(let d='2026-12-29';d<=p.kartenBis;d=P.plus(d,1))if(i++%2===0||d===p.kartenBis)o-=P.neueAm(o,0,d,p);t('mit Pausen',o,0)}
t('gleich am Tag',P.neueAm(970,6,'2026-12-29',p),P.neueAm(976,0,'2026-12-29',p));t('nach Prüfung',P.neueAm(50,0,'2027-09-01',p),0);t('Nachzügler',P.neueAm(28,0,'2027-06-10',p),2);
t('Woche Praxis',P.wochenziel('2026-12-29',p),5*3600);t('Woche Theorie',P.wochenziel('2027-02-10',p),10*3600);t('Montag',P.montag('2027-03-28'),'2027-03-22');t('Sommerzeit',P.tage('2027-03-27','2027-03-29'),2);
t('Überschneidung',!!P.pruefePlan({...p,phasen:[...p.phasen,{von:'2027-03-31',bis:'2027-04-05',art:'praxis'}]}),true);t('verdreht',!!P.pruefePlan({...p,phasen:[{von:'2027-04-05',bis:'2027-04-01',art:'praxis'}]}),true);t('gültig',P.pruefePlan(p),null);t('Karten nach Prüfung',!!P.pruefePlan({...p,kartenBis:'2027-08-02'}),true);
S.device.profiles.push({id:'a',name:'A'});S.device.id='g1';S.loadProfile('a');P.setPlan({praxis:6});S.progress.zeit={'2026-12-29':{g1:600,'g1+':0}};
S.importData(JSON.stringify({app:'paragraf',progress:{plan:{praxis:9,t:1},zeit:{'2026-12-29':{g1:300,g2:900,'g1+':1800}},settings:{newPerDay:3},t:9e15}}));
t('eigener Plan jünger',P.plan().praxis,6);t('Zeit beider Geräte',P.zeitAm('2026-12-29'),1500);S.importData(JSON.stringify({app:'paragraf',progress:{plan:{praxis:7,t:9e15}}}));t('fremder Plan jünger',P.plan().praxis,7);
C.db.blocks=[{id:'a',prio:'A'},{id:'b',prio:'B/C'},{id:'c',prio:'A/B'}];S.progress.settings.faecher=['AO','ESt'];
C.db.cards=[{id:1,fach:'AO',block:'b'},{id:2,fach:'AO',block:'a'},{id:3,fach:'ESt',block:'c'},{id:4,fach:'ESt',block:'a'},{id:5,fach:'ESt',block:'a'}];t('Prio A zuerst',R.buildQueue(C.db.cards,{newLimit:9}).map(c=>c.id),[2,4,5,3,1]);
console.log('Plan-Fehler:',bad);process.exit(bad?1:0);
