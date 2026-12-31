// Kleines aus 1.2.188: Übersicht nach einer Pause („Zuletzt · KW 50“ statt „KW 53 –“), Spielbericht mit
// vielen Wechseln (Minute bleibt, „… und nächster“), Suche (Positionen, Seiten der App), eine getippte
// Uhrzeit wird einmal gespeichert, Thema der Woche ohne Einsatz.
// node tools/tests/t_januar188.js [index.html]
const {chromium}=require('playwright');const {setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 const open=async(when,vp)=>{const ph=vp.width<500,c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:new Date(when)});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
  p.txt=s=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\s+/g,' ').trim():'';},s);return p;};
 const PH={width:393,height:851},PC={width:1366,height:768};
 // ── the overview: the last training was on 20.11. (KW 47), then nothing ──
 for(const [when,exp] of [['2026-12-15T10:00:00+01:00','Zuletzt · KW 47'],['2026-12-18T10:00:00+01:00','Zuletzt · KW 47'],['2026-11-24T10:00:00+01:00','Letzte Woche · KW 47'],['2026-11-20T21:00:00+01:00','KW 47 bisher']]){
  const p=await open(when,PC);await p.evaluate(()=>{const D=cd();D.players.forEach(q=>{q.s=q.s.map(v=>v===4||v===3?1:v);});const h=document.getElementById('homeOverlay');h.style.display='';hxGo('home');homeRender();});await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{const c=document.querySelector('.hx-a-last');return {t:c.querySelector('.hx-meta').textContent,b:[...c.querySelectorAll('.hx-bar span')].map(e=>e.textContent),e:[...c.querySelectorAll('.hx-bar em')].map(e=>e.textContent),big:c.querySelector('.hx-big b').textContent};});
  ok(r.t===exp&&J(r.b)==='["42","43","44","45","46","47"]'&&!r.e.includes('–')&&/%$/.test(r.big),when.slice(0,10)+': „'+r.t+'“, sechs Wochen ohne Lücke ('+r.b.join(' ')+')');
  if(/Zuletzt/.test(exp)&&/-15T/.test(when)){await p.evaluate(()=>document.querySelector('.hx-a-last .hx-link').click());await p.waitForTimeout(300);ok(/KW 47/.test(await p.txt('#moWeekReport')),'… und „Wochenbericht öffnen“ zeigt diese Woche');}
  ok(!p.errs.length,'… keine Fehler '+p.errs.join(' | '));await p.context().close();}
 // ── many changes at half-time ──
 let p=await open('2026-11-08T15:30:00+01:00',PH);
 await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='So 08.11');D.players.forEach(q=>{q.s[i]=1;});D.sessions[i].rep={f:1,a:1,st:D.players.slice(0,11).map(q=>q.name),sub:[],ban:{},t:1,by:'x'};window.__i=i;sbOpen(i);});await p.waitForTimeout(200);
 const sub=async(btn,o,i,m)=>{if(m!=null){await p.fill('#sb-sub-m',String(m));}await p.selectOption('#sb-sub-i',i);await p.selectOption('#sb-sub-o',o);await p.locator(btn).click();await p.waitForTimeout(120);};
 await p.locator('#sb-body .sb-add').click();await p.waitForTimeout(120);ok(await p.inputValue('#sb-sub-m')==='60'&&await p.isDisabled('#sb-sub-nx'),'Wechsel: vorgeschlagen 60. Minute, ohne Spieler gesperrt');
 await sub('#sb-sub-nx','Ali Kaya','Paul Richter',46);ok(await p.isVisible('#sb-sub-i')&&await p.inputValue('#sb-sub-m')==='46'&&await p.inputValue('#sb-sub-i')==='','„… und nächster“: gespeichert, das Formular bleibt, wieder 46. Minute');
 await sub('#sb-sub-nx','Tom Berg','Mats Lange');await sub('#sb-sub-ok','Max Neumann','Elias Roth');
 const s3=await p.evaluate(()=>cd().sessions[window.__i].rep.sub);ok(s3.length===3&&s3.every(x=>x.m===46)&&!await p.isVisible('#sb-sub-i'),'drei Wechsel in der 46. Minute, „Wechsel speichern“ schließt das Formular');
 await p.evaluate(()=>{sbClose();closeM('moSession2');const D=cd(),j=D.sessions.findIndex(s=>s.date==='So 01.11');D.sessions[j].rep={f:0,a:0,st:D.players.slice(0,11).map(q=>q.name),sub:[],ban:{},t:1,by:'x'};D.players.forEach(q=>{q.s[j]=1;});sbOpen(j);});await p.waitForTimeout(200);await p.locator('#sb-body .sb-add').click();await p.waitForTimeout(120);ok(await p.inputValue('#sb-sub-m')==='60','bei einem anderen Spiel wieder die 60.');
 ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();
 // ── search ──
 p=await open('2026-11-07T10:00:00+01:00',PC);const find=async q=>{await p.evaluate(()=>openSearch());await p.fill('#search-input',q);await p.waitForTimeout(80);return p.evaluate(()=>[...document.querySelectorAll('#search-results .sr-item')].map(e=>[e.querySelector('.sr-label').textContent.trim(),(e.querySelector('.sr-meta')||{textContent:''}).textContent.trim(),!!e.querySelector('.sr-icon svg')]));};
 const iv=await find('iv');ok(iv.some(x=>x[0]==='Ali Kaya')&&iv.some(x=>x[0]==='Tom Berg')&&/Nr\. 4 · IV/.test(iv.find(x=>x[0]==='Ali Kaya')[1]),'Suche „iv“ findet die Innenverteidiger: '+J(iv.map(x=>x[0])));
 const e0=await find('');ok(e0.length===8&&e0.every(x=>x[2])&&e0[0][0]==='Anwesenheit erfassen'&&/Fr 06\.11/.test(e0[0][1])&&e0.some(x=>x[0]==='Training planen'&&/Di 10\.11/.test(x[1])),'ohne Eingabe: was man oft braucht, mit Linien-Symbolen: '+J(e0.map(x=>x[0])));
 for(const [q,t] of [['wochenbericht','Wochenbericht'],['kadertiefe','Kadertiefe'],['spieltag','Spieltag'],['gespräch','Gesprächsbögen drucken'],['verlauf','Verlauf']]){const r=await find(q);ok(r.some(x=>x[0]===t),'… „'+q+'“ → '+t);}
 await find('kadertiefe');await p.locator('#search-results .sr-item').first().click();await p.waitForTimeout(200);ok(await p.evaluate(()=>document.getElementById('moDepth').classList.contains('open'))&&/Noch niemand im Saisonkader/.test(await p.txt('#dp-b')),'… öffnet das Fenster, auch ohne Kaderplan');await p.evaluate(()=>closeM('moDepth'));
 // ── a time typed on the keyboard: one entry in the journal, not one per digit ──
 await p.evaluate(()=>{openSessFromMain(cd().sessions.findIndex(s=>s.date==='Di 10.11'));});await p.waitForTimeout(300);await p.locator('#ss-edit-toggle').click();await p.waitForTimeout(200);
 const cnt=await p.evaluate(()=>{window.__u=0;const o=updSessTime;updSessTime=function(){window.__u++;return o.apply(this,arguments);};return 1;});await p.locator('#ss-e-time').focus();await p.keyboard.type('1915');await p.waitForTimeout(80);const mid=await p.evaluate(()=>window.__u);await p.keyboard.press('Enter');await p.waitForTimeout(120);
 const tm=await p.evaluate(()=>[window.__u,cd().sessions.find(s=>s.date==='Di 10.11').time]);ok(mid===0&&tm[0]===1&&/^\d\d:\d\d$/.test(tm[1])&&tm[1]!=='18:30','Uhrzeit getippt: erst am Ende gespeichert, einmal '+J([mid,tm,cnt]));
 await p.fill('#ss-e-time','17:45');await p.waitForTimeout(80);ok(await p.evaluate(()=>cd().sessions.find(s=>s.date==='Di 10.11').time)==='17:45','… mit der Uhr gewählt: sofort');
 // ── the theme ──
 await p.evaluate(()=>{closeM('moSession2');G.db['U19__rules'].wt=['Breite','Tiefe'];cd().wk={w20261102:'Breite'};openSessFromMain(cd().sessions.findIndex(s=>s.date==='So 08.11'));});await p.waitForTimeout(300);
 const th=await p.txt('#ss-evaltopic');await p.evaluate(()=>{G.db['U19__rules'].perf=true;renderEvalTopicRow(cd().sessions.findIndex(s=>s.date==='So 08.11'));});const th2=await p.txt('#ss-evaltopic');
 ok(!/Bewertungsthema/i.test(th)&&(th===''||/Thema der Woche/i.test(th))&&(th===''||/Bewertungsthema/i.test(th2)),'ohne Einsatz „Thema der Woche“, mit Einsatz „Bewertungsthema“ ('+th+' | '+th2+')');
 ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
