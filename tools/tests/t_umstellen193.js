// Ein Spiel wird nachträglich zum Turnier (1.2.193, Artem 31.12.: „не будет ли в статистике никаких багов потом?“).
// Zwei gleiche Mannschaften: bei A war der 21.12. von Anfang an ein Turnier, bei B ein Spiel mit allem – Aufstellungen
// beider Trainer, Bericht, Tore, Karten, Minuten, Belastung, Wahl – und wurde umgestellt. Jede Auswertung und jede Seite
// muss gleich sein, am selben Tag und im März. Zurückgestellt ist alles wieder wie vorher.
// Bis 1.2.192 zählten Belastung, Gelbe Karten und die Wahl weiter, und der Wochenbericht nannte bei jedem Turnier „Nicht bewertet“.
// node tools/tests/t_umstellen193.js [index.html]
const {chromium}=require('playwright');const {open}=require('./winter.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
// o.b: entered as a match first; o.red: with a red card as well; o.stay: not switched yet
const make=o=>{const D=cd(),nm=i=>D.players[i].name;insertSorted(D,Object.assign({date:'Mo 21.12',month:moFromDisp('Mo 21.12'),type:'match',homeAway:'away',label:'Hallenturnier Lindenau',time:'10:00',duration:o.b?90:240,location:'Sporthalle Lindenau',comments:[]},o.b?{mk:'test'}:{mk:'tur'}));
 const si=D.sessions.findIndex(x=>x.date==='Mo 21.12'),s=D.sessions[si];D.players.forEach((q,i)=>{q.s[si]=i<13?1:i===13?2:0;q.ay[si]=null;});s.squad={p:D.players.slice(0,12).map(q=>q.name),out:[nm(12)],meet:'09:00',where:'Bahnhof',t:_rpeStartMs(s)-864e5,by:'Ole Test'};
 G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));
 if(o.b){const E=cd(),z=E.sessions[si],P=E.players;
  G.matchLineups[_mlKey('U19','2026/27',si)]={sessDate:'Mo 21.12',season:'2026/27',formation:'4-2-3-1',matchKind:'test',slots:{gk:0,lb:4,rb:3,cb1:1,cb2:2,dm1:5,dm2:13,cam:8,lw:10,rw:9,st:11},subs:[6,7,12],src:'t_ole_test',vars:{t_ole_test:{by:'Ole Test',savedAt:1,formation:'4-2-3-1',slots:{gk:0,lb:4,rb:3,cb1:1},subs:[6]},admin:{by:'Admin',savedAt:2,formation:'4-3-3',slots:{gk:14,lb:2,rb:3},subs:[7]}}};
  z.rep={f:5,a:3,st:[0,4,3,1,2,5,13,8,10,9,11].map(i=>P[i].name),sub:[{m:30,i:P[6].name,o:P[5].name},{m:50,i:P[7].name,o:P[8].name}],by:'Ole Test',t:1};z.subIn=[P[6].name];
  P[1].goals[si]=2;P[8].goals[si]=3;P[9].assists[si]=2;P.forEach((q,i)=>{if(i<9){q.rpe[si]=7;(q.rpeMin=q.rpeMin||[])[si]=17;}q.perf[si]=i%3?1:3;});
  [['y',3],['gr',4]].concat(o.red?[['r',5]]:[]).forEach(([c,i])=>{(P[i].cards=P[i].cards||[])[si]=c;});if(o.red)z.rep.why={[P[5].name]:'tg'};
  z.mvp={c:{[P[1].name]:4,[P[8].name]:2}};z.rpeGrp={t:_rpeStartMs(z)+72e5,by:'Ole Test'};
  G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));render();if(!o.stay&&!_mkSet(si,'tur'))throw new Error('nicht umgestellt');}
 G.auditLog=[];undoStack.length=0;hxGo('home');render();return si;};
// every number the app works out, by name
const numbers=()=>{const D=cd(),S='2026/27',out={},t=(k,f)=>{try{out[k]=JSON.stringify(f());}catch(e){out[k]='Fehler '+e.message;}},
  data=()=>({team:'U19',season:S,block:D,sessions:D.sessions,players:D.players});
 t('Startelf und Positionen',()=>D.players.map((p,pi)=>computePlayerLineups([{p,pi,block:D,team:'U19',season:S}])));t('Karte des Spielers',()=>D.players.map(p=>cardData(p,D,S)));
 t('Spielzeit',()=>computePlayTime(D,S,'U19').rows.map(x=>[x.p.name,x.poss,x.mins]));t('Belastung',()=>{const m=computeLoadMatrix({block:D,season:S,players:D.players},8);return [m.weeks,Object.values(m.perPlayer).map(x=>x.row)];});
 t('Karten und Sperren',()=>D.players.map(p=>[sbCardCounts(p,D,S),sbYellow(p,D,S),D.sessions.map((s,i)=>s.type==='match'&&sbBanAt(p,i,D,S)?i:0).filter(Boolean)]));
 t('Spieler des Monats',()=>['2026-12','2027-01','2027-02'].map(m=>{const c=_somCands(D,S,m);return c&&c.rows?c.rows.map(r=>[r.p.name,_somFacts(r)]):null;}));t('Gesprächsbogen',()=>D.players.map((p,pi)=>_gbPage(_gbCtx(D,S,'U19'),pi)));
 t('Tabelle',()=>_statsPlayerTable(D,{}));t('gemeinsame Daten der Spieler',()=>JSON.stringify(_pvBuildSync('U19',S).shared).replace(/"publishedAt":\d+/g,''));
 t('Glocke',()=>computeNotifications().map(n=>[n.id,n.title,n.sub]));t('Im Blick',()=>{hxRender();return (window._hxFlagsList||[]).map(f=>[f.lv,f.who,f.what]);});
 t('Wochenberichte',()=>[0,-1,-2,-3].map(o=>{const d=dbBuildReportSnapshot(data(),o,false);delete d.publishedAt;return d;}));t('Gegner',()=>_collectTeamOpponents());return out;};
const PAGES=si=>[['Übersicht',"hxGo('home');"],['Tabelle',"hxGo('table');mxRange('all');"],['Statistik',"hxGo('stats');"],['alle Bewertungen',"openRpeOverview();"],['Kalender',"hxGo('cal');for(let i=0;i<4&&!/Dezember/.test(document.getElementById('moCalendar').innerText);i++)calNavMonth(-1);"],
 ['Woche -1','openWeekReport(-1);'],['Woche -2','openWeekReport(-2);'],['Fenster','openSessStats('+si+');'],['Anwesenheit','rcOpen('+si+');'],['Ergebnisse','sbOpen('+si+');'],['Tafel','openSpieltagKader('+si+');'],
 ...[1,3,4,8].map(i=>['Spieler '+i,`openPlayerStats(${i});document.querySelectorAll('#moPlayer details').forEach(d=>d.open=true);`]),...[1,4].map(i=>['alle Statistiken '+i,`openPlayerStats(${i});openPlayerStatsExt();`])];
const close=()=>{for(let i=0;i<6;i++){const o=[...document.querySelectorAll('.mo.open')].pop();if(!o)break;try{closeM(o.id);}catch(e){}o.classList.remove('open');}try{rcClose();}catch(e){}try{sbClose();}catch(e){}hxGo('home');const n=document.getElementById('mobNav');if(n)n.style.display='none';};
const text=()=>[document.body.innerText,...[...document.querySelectorAll('input,select,textarea')].filter(e=>e.checkVisibility()).map(e=>(e.id||e.className)+'='+(e.type==='checkbox'?e.checked:e.value))].join('\n').split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
(async()=>{const b=await chromium.launch();
 for(const [when,o,tag] of [['2026-12-31T19:00:00+01:00',{phone:true},'31.12., Handy'],['2027-03-03T09:00:00+01:00',{w:1366,h:768},'3.3., Computer']]){
  const [x,y]=await Promise.all([open(b,when,o),open(b,when,o)]);const si=await x.evaluate(make,{}),sj=await y.evaluate(make,{b:1});for(const p of [x,y])await p.evaluate(()=>{window.open=()=>null;window.alert=()=>{};window.confirm=()=>true;});
  const [na,nb]=await Promise.all([x.evaluate(numbers),y.evaluate(numbers)]);const bad=Object.keys(na).filter(k=>na[k]!==nb[k]||/^"?Fehler/.test(na[k]));
  ok(si===sj&&!bad.length&&Object.keys(na).length===13,tag+': '+Object.keys(na).length+' Auswertungen gleich'+bad.map(k=>{let i=0;while(na[k][i]&&na[k][i]===nb[k][i])i++;return ' · '+k+': …'+na[k].slice(Math.max(0,i-40),i+60)+' ≠ …'+nb[k].slice(Math.max(0,i-40),i+60);}).join(''));
  const off=[];for(const [name,code] of PAGES(si)){const t=await Promise.all([x,y].map(async p=>{await p.evaluate(close);await p.evaluate(`(()=>{${code}})()`);await p.waitForTimeout(220);return p.evaluate(text);}));if(t[0].join('\n')!==t[1].join('\n')){const A=new Set(t[0]),C=new Set(t[1]);off.push(name+' ('+t[0].filter(z=>!C.has(z)).slice(0,2).join(' / ')+' ≠ '+t[1].filter(z=>!A.has(z)).slice(0,2).join(' / ')+')');}
  }
  ok(!off.length,tag+': '+PAGES(si).length+' Seiten gleich '+off.join(' · ').slice(0,900));
  if(/31\.12/.test(tag)){await x.evaluate(close);await x.evaluate(()=>openWeekReport(-1));await x.waitForTimeout(300);const w=(await x.evaluate(()=>document.getElementById('moWeekReport').innerText)).replace(/\s+/g,' ');ok(/Hallenturnier Lindenau/.test(w)&&!/Nicht bewertet/.test(w),'Wochenbericht: niemand steht unter „Nicht bewertet“ – gefragt wurde ja keiner');
   // where it has gone, and back again
   await y.evaluate(close);await y.evaluate(si=>{openSessStats(si);toggleSessEdit();},si);await y.waitForTimeout(250);ok(/Aufstellung von vorher bleibt gespeichert/.test(await y.innerText('#ss-edit'))&&(await x.evaluate(si=>{openSessStats(si);toggleSessEdit();return document.getElementById('ss-edit').innerText;},si)).indexOf('Aufstellung')<0,'„Bearbeiten“ sagt, dass die Aufstellung noch da ist – nur, wenn es eine gibt');}
  // the player who scored, was rated and voted for: his own app
  const pl=[];for(const p of [x,y]){await p.evaluate(()=>{for(let i=0;i<6;i++){const o=[...document.querySelectorAll('.mo.open')].pop();if(!o)break;o.classList.remove('open');}});
   await p.evaluate(()=>{const r=_pvBuildSync('U19','2026/27'),q=r.people.find(x=>x.pi===8),P=JSON.parse(JSON.stringify(Object.assign({},q.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'})));window._hubMode=true;window._hubAction=null;_pvAdopt({pk:'p'.repeat(64),t:Date.now(),P,T:JSON.parse(JSON.stringify(r.shared)),mvp:{},inbox:{}},q.tok);_pmEnterSlice(q.tok);fbDb={ref:()=>({set:()=>Promise.resolve(),once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};window._hubAction=null;renderPlayerMode();});
   await p.waitForTimeout(250);let t=await p.innerText('#playerModeWrap');await p.evaluate(()=>{window._hubAction='card';renderPlayerMode();});await p.waitForTimeout(250);t+=' ⏎ '+await p.innerText('#playerModeWrap')+' ⏎ '+await p.evaluate(()=>JSON.stringify(cardData(cd().players[CU.playerIdx],cd(),UI.currentSeason)));pl.push(t.replace(/\s+/g,' '));}
  ok(pl[0]===pl[1]&&pl[0].length>400,tag+': in der App des Spielers alles gleich ('+pl[0].length+' Zeichen)'+(pl[0]===pl[1]?'':(()=>{let i=0;while(pl[0][i]===pl[1][i])i++;return ' …'+pl[0].slice(i-40,i+80)+' ≠ …'+pl[1].slice(i-40,i+80);})()));
  ok(!x.errs.length&&!y.errs.length,tag+': keine Fehler '+x.errs.concat(y.errs).join(' | '));await x.context().close();await y.context().close();}
 // ── back to a friendly: everything as before ──
 {const p=await open(b,'2026-12-31T19:00:00+01:00',{w:1366,h:768}),si=await p.evaluate(make,{b:1,stay:1}),st=()=>p.evaluate(si=>JSON.stringify([cd().sessions[si],G.matchLineups[_mlKey('U19','2026/27',si)],cd().players.map(q=>[q.s[si],q.rpe[si],q.goals[si],(q.cards||[])[si],(q.rpeMin||[])[si]])]),si);
  const n0=await p.evaluate(numbers),s0=await st();await p.evaluate(si=>_mkSet(si,'tur'),si);const n1=await p.evaluate(numbers),k=Object.keys(n0).filter(k=>n0[k]!==n1[k]);
  ok(k.length>=8,'als Testspiel zählt es, als Turnier nicht: '+k.join(', '));await p.evaluate(si=>_mkSet(si,'test'),si);const n2=await p.evaluate(numbers),d=Object.keys(n0).filter(k=>n0[k]!==n2[k]);ok(!d.length&&await st()===s0,'zurück auf Testspiel: Aufstellungen, Bericht und alle Zahlen wie vorher '+d.join(', '));
  await p.evaluate(si=>openSessStats(si),si);await p.waitForTimeout(250);ok(await p.evaluate(()=>document.getElementById('ss-lineup-view-wrap').style.display==='block'),'… und „Aufstellung ansehen“ ist wieder da');ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 // ── a red card is reported and suspends, wherever he got it; yellow and yellow-red stay at the tournament ──
 {const p=await open(b,'2027-01-08T19:00:00+01:00',{w:1366,h:768}),si=await p.evaluate(make,{b:1,red:1});
  const r=await p.evaluate(()=>{const D=cd(),S='2026/27',at=d=>D.sessions.findIndex(s=>s.date===d),n=at('So 10.01'),l=at('So 21.02'),P=D.players;return [sbCardCounts(P[5],D,S),!!sbBanAt(P[5],n,D,S),sbCardCounts(P[3],D,S),sbCardCounts(P[4],D,S),!!sbBanAt(P[4],l,D,S),!!sbBanAt(P[4],n,D,S)];});
  ok(JSON.stringify(r)==='[{"y":0,"gr":0,"r":1},true,{"y":0,"gr":0,"r":0},{"y":0,"gr":0,"r":0},false,false]','Rot beim Turnier sperrt weiter, Gelb und Gelb-Rot zählen nicht für die Saison '+JSON.stringify(r));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
