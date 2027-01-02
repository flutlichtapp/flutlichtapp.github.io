// Gesprächsbogen (1.2.188): eine Seite je Spieler mit Training, Spielen, Belastung und Zielen der
// Hinrunde, Zahlen nachgerechnet; keine Notizen, kein Einsatz; alle Spieler auf einmal; ab März die
// Saison; nur für Trainer. node tools/tests/t_bogen188.js [index.html]
const {chromium}=require('playwright');const {setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 const start=async(when,vp)=>{const ph=vp.width<500,c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:new Date(when)});await p.goto('file://'+HTML);await p.waitForTimeout(500);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(()=>{const D=cd(),P=D.players,S=D.sessions,q=P[6];
   // Leon: every value is set by hand
   const T=S.map((s,i)=>i).filter(i=>S[i].type==='training'),M=S.map((s,i)=>i).filter(i=>S[i].type==='match');
   P.forEach(x=>{x.s=S.map(()=>1);x.ay=[];x.rpe=[];x.goals=[];x.assists=[];x.cards=[];x.perf=[];x.note='';});
   q.s[T[0]]=2;q.s[T[1]]=0;q.s[T[2]]=0;q.s[M[5]]=5;q.note='GEHEIME NOTIZ';q.perf[T[4]]=3;
   T.forEach((i,k)=>{if(k>2&&k<13)q.rpe[i]=k%2?7:6;});P.forEach((x,k)=>{if(k!==6&&k<10)T.forEach(i=>{x.rpe[i]=4;});});
   q.goals[M[0]]=2;q.goals[M[3]]=1;q.cards[M[1]]='y';q.cards[M[2]]='y';q.birthdate='2008-06-11';q.pos2='6er';
   const n=P.map(x=>x.name),el=n.filter(x=>x!==q.name).slice(0,11),mit=[...n.slice(0,6),q.name,...n.slice(7,11)];
   M.forEach((i,k)=>{const s=S[i];s.duration=90;s.rep=k<4?{f:2,a:1,st:mit,sub:[],ban:{},t:1,by:'x'}:k<6?{f:0,a:0,st:el,sub:k===4?[{m:60,i:q.name,o:el[10]}]:[],ban:{},t:1,by:'x'}:undefined;if(k>5)delete s.rep;});
   q.ziele=[{id:'z1',area:'takt',txt:'Nach Ballverlust sofort nachsetzen',bis:1,t:1,fb:[{v:1,d:'2026-11-12',c:'Schon besser <b>x</b>',by:'Ole Test',t:2}]},{id:'z2',area:'tech',txt:'Linker Fuß',bis:2,t:1}];
   P[14].trial='2026-11-01';P[13].gone='2026-10-01';});
  return p;};
 const page=async(p,pi)=>p.evaluate(pi=>{const d=document.createElement('div');d.innerHTML=_gbPage(_gbCtx(cd(),'2026/27','U19'),pi);const t=s=>[...d.querySelectorAll(s)].map(e=>e.textContent.replace(/[\s\u00a0]+/g,' ').trim());return {all:d.textContent.replace(/[\s\u00a0]+/g,' '),r:t('.r'),mon:t('.mon div'),big:t('.big')[0],ld:t('.ld')[0],zl:t('.zl li'),h1:t('h1')[0],sub:t('.sub')[0],hr:t('.hr')[0],w:t('.w h2'),b:d.querySelectorAll('.zl b').length,on:[...d.querySelectorAll('.zl li')].map(l=>l.querySelectorAll('.st i.on').length)};},pi);
 const p=await start('2027-01-07T10:00:00+01:00',{width:1366,height:768});
 const x=await page(p,6),N=await p.evaluate(()=>cd().sessions.filter(s=>s.type==='training').length);
 ok(x.h1==='Leon Schulz'&&/Nr\. 8/.test(x.sub)&&/8er \/ 6er/.test(x.sub)&&/Jahrgang 2008/.test(x.sub)&&/^Hinrunde 2026\/27Stand 07\.01\.2027$/.test(x.hr),'Kopf: '+x.h1+' | '+x.sub+' | '+x.hr);
 ok(x.big===`${Math.round((N-3)/N*100)} %${N-3} von ${N} TrainingsMannschaft im Schnitt ${await p.evaluate(()=>{const X=_gbCtx(cd(),'2026/27','U19');return X.avg;})} %1× entschuldigt, 2× gefehlt`,'Training: '+x.big);
 ok(x.mon.length===3&&/^67 %Sep6\/9$/.test(x.mon[0])&&x.mon.slice(1).every(m=>/^100 %/.test(m)),'je Monat: '+x.mon.join(' | '));
 // six reports: 4× from the start (360), once from the 60th minute (30), once not in the squad (N)
 const G=o=>x.r.find(r=>r.startsWith(o));ok(G('Spielzeit')==='Spielzeit390 Min.72 % von 540'&&G('Startelf')==='Startelf4×'&&G('Eingewechselt')==='Eingewechselt1×'&&G('Nicht im Kader')==='Nicht im Kader1×','Spiele: '+x.r.join(' | '));
 ok(G('Tore')==='Tore3'&&G('Karten')==='Karten2× Gelb','Tore und Karten stimmen');
 ok(/^6,5 im Schnitt/.test(x.ld)&&/10 von \d+ bewertet/.test(x.ld)&&/Mannschaft in denselben Trainings 4,[23]/.test(x.ld),'Belastung: '+x.ld);
 ok(x.zl.length===2&&/Taktik/.test(x.zl[0])&&/Auf dem Weg/.test(x.zl[0])&&/Ole, 12\.11/.test(x.zl[0])&&x.on[0]===2&&x.on[1]===0&&x.b===0,'Ziele mit letzter Rückmeldung, Text nur als Text: '+J(x.zl));
 ok(!/GEHEIME|schwach|Einsatz▲|▼/i.test(x.all)&&/Nur für das Trainerteam/.test(x.all),'keine Notiz, kein Einsatz; „Nur für das Trainerteam“');
 ok(J(x.w)==='["Das lief gut","Daran arbeiten wir","Was ihm wichtig ist","Vereinbart bis zum Sommer"]','vier Felder zum Schreiben');
 const y=await page(p,12);ok(/Für diese Zeit ist kein Ziel/.test(y.all)&&!/Belastung/.test(y.all),'ohne Ziele und Werte: gesagt bzw. weggelassen');
 // ── the window: one page each ──
 const sheet=async f=>{const w=p.context().waitForEvent('page');await f();const q=await w;await q.waitForTimeout(500);const r=await q.evaluate(()=>({t:document.title,n:[...document.querySelectorAll('main.gb h1')].map(h=>h.textContent),bar:!!document.querySelector('.bar button')}));const pdf=await q.pdf({preferCSSPageSize:true});r.pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;await q.close();return r;};
 await p.evaluate(()=>openPlayerStats(6));await p.waitForTimeout(300);
 const one=await sheet(async()=>{await p.locator('#ps-gb-btn').scrollIntoViewIfNeeded();await p.locator('#ps-gb-btn').click();});ok(one.pages===1&&J(one.n)==='["Leon Schulz"]'&&one.bar&&/Gespräch-Leon-Schulz-2026-27/.test(one.t),'aus dem Profil: ein Blatt, eine Seite ('+one.t+')');
 await p.evaluate(()=>{closeM('moPlayer');openDashboard();});await p.waitForTimeout(500);
 const all=await sheet(()=>p.evaluate(()=>{const d=[...document.querySelectorAll('#db-export-dd button')].find(e=>/Gesprächsbögen/.test(e.textContent));d.click();}));
 ok(all.pages===13&&all.n.length===13&&!all.n.includes('Mika Busch')&&!all.n.includes('Elias Roth')&&all.n[0]==='Jan Hoffstedt'&&/Paul|Mats/.test(all.n[12]),'aus der Statistik: alle 13, eine Seite je Spieler, ohne Probetraining und Abgänge, vom Tor nach vorn');
 // ── very long goals: still one page ──
 await p.evaluate(()=>{const q=cd().players[6];q.name='Leon Maximilian Alexander von Hohenstein-Schulzenburg';q.ziele=[1,2,3,4,5].map(i=>({id:'l'+i,area:'pers',txt:'Sehr langer Text zu einem Ziel, das sich über mehr als eine Zeile zieht und deshalb umbricht '.repeat(2),bis:1,t:1,fb:[{v:2,d:'2026-12-01',c:'Eine lange Rückmeldung mit vielen Worten, wie sie im Alltag vorkommt. '.repeat(3),by:'Kai',t:3}]}));});
 const lang=await sheet(()=>p.evaluate(()=>gbPrint(6)));ok(lang.pages===1,'lange Ziele: bleibt eine Seite');
 await p.evaluate(()=>{window.__ce=canEdit;canEdit=()=>false;openPlayerStats(2);});await p.waitForTimeout(300);ok(!await p.isVisible('#ps-gb-btn'),'„Nur ansehen“: kein Knopf');await p.evaluate(()=>{canEdit=window.__ce;});
 ok(!p.errs.length,'keine Fehler auf der Seite '+p.errs.join(' | '));await p.context().close();
 // ── from March: the season so far ──
 const m=await start('2027-03-15T10:00:00+01:00',{width:393,height:851});const z=await page(m,6);ok(/^Saison 2026\/27/.test(z.hr)&&z.w[3]==='Vereinbart','ab März: „Saison 2026/27“, nicht mehr „bis zum Sommer“');await m.context().close();
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
