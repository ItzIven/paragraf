// Lernplan: Verteilung, Wochenziel, Zusammenführen. node tools/test/plan.mjs
globalThis.localStorage={d:{},getItem(k){return this.d[k]??null},setItem(k,v){this.d[k]=v},removeItem(k){delete this.d[k]}};globalThis.window={addEventListener(){}};globalThis.document={addEventListener(){}};
const S=await import('../../js/store.js');const P=await import('../../js/plan.js');const C=await import('../../js/content.js');const R=await import('../../js/srs.js');
let bad=0;const t=(n,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log('FALSCH',n,a,b)}};
const p={...P.STANDARD,phasen:[{von:'2027-04-01',bis:'2027-04-30',art:'praxis'}]};
for(const n of [976,14,1,153]){let o=n,max=0,sum={};for(let d='2026-12-29';d<=p.kartenBis;d=P.plus(d,1)){const k=P.neueAm(o,0,d,p);max=Math.max(max,k);(sum[P.artAm(d,p)]||=[]).push(k);o-=k}t(`Rest ${n}`,o,0);if(n===976)console.log('976 Karten: höchstens',max,'am Tag; Praxis Ø',(sum.praxis.reduce((a,b)=>a+b)/sum.praxis.length).toFixed(1),'Theorie Ø',(sum.theorie.reduce((a,b)=>a+b)/sum.theorie.length).toFixed(1))}
// freie Tage: einer je Woche lässt höchstens 1 % übrig, jeder zweite lässt nur einen kleinen Rest (unter 10 %) für Juni
for(const [n,frei,max] of [['ein Tag je Woche',(i)=>i%7===6,10],['jeder zweite Tag',(i)=>i%2===1,97]]){let o=976,i=0;for(let d='2026-12-29';d<=p.kartenBis;d=P.plus(d,1))if(!frei(i++))o-=P.neueAm(o,0,d,p);console.log('frei:',n,'-> Rest am 31.05.:',o);t(n,o<=max,true)}
{let o=350,i=0;for(let d='2026-12-29';d<='2027-01-31';d=P.plus(d,1))if(i++%7!==6)o-=P.neueAm(o,0,d,{...p,kartenBis:'2027-01-31'});console.log('Grundgerüst mit einem freien Tag je Woche, Rest am 31.01.:',o);t('Grundgerüst mit Pausen',o,0)}
t('gleich am Tag',P.neueAm(970,6,'2026-12-29',p),P.neueAm(976,0,'2026-12-29',p));t('nach Prüfung',P.neueAm(50,0,'2027-09-01',p),0);t('Nachzügler',P.neueAm(28,0,'2027-06-10',p),2);t('Obergrenze',P.neueAm(5000,0,'2026-12-29',p),17);t('Rest wird gemeldet',P.uebrig(5000,'2027-01-31','2026-12-29',p)>4000,true);
t('Woche Praxis',P.wochenziel('2026-12-29',p),5*3600);t('Woche Theorie',P.wochenziel('2027-02-10',p),10*3600);t('Montag',P.montag('2027-03-28'),'2027-03-22');t('Sommerzeit',P.tage('2027-03-27','2027-03-29'),2);
t('Überschneidung',!!P.pruefePlan({...p,phasen:[...p.phasen,{von:'2027-03-31',bis:'2027-04-05',art:'praxis'}]}),true);t('verdreht',!!P.pruefePlan({...p,phasen:[{von:'2027-04-05',bis:'2027-04-01',art:'praxis'}]}),true);t('gültig',P.pruefePlan(p),null);t('Karten nach Prüfung',!!P.pruefePlan({...p,kartenBis:'2027-08-02'}),true);
S.device.profiles.push({id:'a',name:'A'});S.device.id='g1';S.loadProfile('a');P.setPlan({praxis:6});S.progress.zeit={'2026-12-29':{g1:600,'g1+':0}};
S.importData(JSON.stringify({app:'paragraf',progress:{plan:{praxis:9,t:1},zeit:{'2026-12-29':{g1:300,g2:900,'g1+':1800}},settings:{newPerDay:3},t:9e15}}));
t('eigener Plan jünger',P.plan().praxis,6);t('Zeit beider Geräte',P.zeitAm('2026-12-29'),1500);S.importData(JSON.stringify({app:'paragraf',progress:{plan:{praxis:7,t:9e15}}}));t('fremder Plan jünger',P.plan().praxis,7);
// Grundgerüst bis 31.01. fertig, danach alles bis 31.05.
{let b=350,r=626,max=0;for(let d='2026-12-29';d<=p.kartenBis;d=P.plus(d,1)){const k=P.tagesmenge({offen:b+r,basis:b},d,p);max=Math.max(max,k);const x=Math.min(b,k);b-=x;r-=k-x;if(d==='2027-01-31')t('Grundgerüst fertig',b,0)}t('alles fertig',r,0);console.log('mit Grundgerüst höchstens',max,'neue Karten am Tag')}
t('gleich im Tageslauf',P.tagesmenge({offen:970,schon:6,basis:307,basisSchon:6},'2026-12-29',p),P.tagesmenge({offen:976,basis:313},'2026-12-29',p));
t('Abschnitte',['2027-01-31','2027-02-01','2027-06-01','2027-08-02'].map(d=>P.abschnitt(d,p)),['fit','karten','klausur','vorbei']);
C.db.blocks=[{id:'a',prio:'A'},{id:'b',prio:'B/C'},{id:'c',prio:'A/B'},{id:'g',prio:'A/B',stufe:1},{id:'h',prio:'A',stufe:3}];S.progress.settings.faecher=['AO','ESt'];
C.db.cards=[{id:1,fach:'AO',block:'b'},{id:2,fach:'AO',block:'a'},{id:3,fach:'ESt',block:'c'},{id:4,fach:'ESt',block:'a'},{id:5,fach:'ESt',block:'a'},{id:6,fach:'AO',block:'g'},{id:7,fach:'AO',block:'h'}];t('Reihenfolge',R.buildQueue(C.db.cards,{newLimit:9}).map(c=>c.id),[6,2,4,5,7,3,1]);
console.log('Plan-Fehler:',bad);process.exit(bad?1:0);
