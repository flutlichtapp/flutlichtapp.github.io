// Ein Trainer trägt eine Abwesenheit von … bis … ein (1.2.188): alle Termine darin auf einmal,
// ändern, löschen, später dazugekommene Termine, die Anzeige am Termin und beim Spieler, „Doch
// früher zurück“ vom Spieler selbst, Pause ab zwei Wochen; nicht bei „Nur ansehen“.
// node tools/tests/t_abwesend188.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const PC={width:1366,height:768},PH={width:393,height:851};
(async()=>{const b=await chromium.launch();
 for(const vp of [PH,PC]){const ph=vp===PH,tag=ph?'Handy':'PC';
  const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);
  await p.evaluate(`(${setupTrainer.toString()})({})`);const w=ms=>p.waitForTimeout(ms||200);
  const tap=async s=>{const l=p.locator(s).locator('visible=true').first();await l.scrollIntoViewIfNeeded();if(ph)await l.tap();else await l.click();await w();};
  const st=(pi,ds)=>p.evaluate(([pi,ds])=>{const D=cd(),q=D.players[pi];return ds.map(d=>{const i=D.sessions.findIndex(s=>s.date===d);return [q.s[i],(q.excOK||[])[i]??null,(q.ay||[])[i]??null];});},[pi,ds]);
  const rec=pi=>p.evaluate(pi=>JSON.parse(JSON.stringify(cd().players[pi].abw||{})),pi);
  const txt=s=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\s+/g,' ').trim():'';},s);
  const D3=['Di 10.11','Fr 13.11','So 15.11'],D5=[...D3,'Di 17.11','Fr 20.11'];
  // ── enter it from the profile ──
  await p.evaluate(()=>{G.db['U19__rules'].abs={m:'app'};openPlayerStats(2);});await w(300);
  await tap('#moPlayer .pst-link:has-text("länger nicht da")');
  ok(/Länger nicht da · Tom/.test(await txt('#abn-t'))&&await p.isHidden('#abn-del'),tag+': im Profil „länger nicht da …“ öffnet das Fenster, noch ohne „Löschen“');
  ok(await p.inputValue('#abn-f')==='2026-11-07'&&await p.inputValue('#abn-u')==='2026-11-13','… vorgeschlagen ist eine Woche ab heute');
  await p.fill('#abn-f','2026-11-09');await p.evaluate(()=>document.getElementById('abn-f').blur());await w();
  ok(await p.inputValue('#abn-u')==='2026-11-15','… ein neuer Anfang behält die Dauer');
  const pv=await txt('#abn-prev');ok(/3 Termine/.test(pv)&&/Di 10\.11\. Training E/.test(pv)&&/So 15\.11\. Spiel gegen/.test(pv),'… die Termine darin stehen da: '+pv.slice(0,90));
  ok(await txt('#abn-pz')==='','… Pause erst ab zwei Wochen');
  await tap('#abn-ok');
  const r1=await rec(2);ok(r1.b20261109&&r1.b20261109.u===20261115&&r1.b20261109.tr===1&&r1.b20261109.ok.how==='E'&&r1.b20261109.ok.by==='Admin'&&!('g' in r1.b20261109),'eingetragen, ohne Grund: '+J(r1));
  ok(J(await st(2,D5))===J([[2,true,0],[2,true,0],[2,true,0],[4,null,1],[4,null,1]]),'… die drei Termine E, die danach wie vorher');
  ok(await p.evaluate(()=>G.auditLog.some(a=>a.action==='Abwesenheit eingetragen'&&/3× E/.test(a.details||''))),'… im Protokoll');
  const ps=await txt('#ps-sec-status');ok(/Abgemeldet Mo 9\.11\. – So 15\.11\. entschuldigt, eingetragen von Admin Ändern/.test(ps),'… im Profil: '+ps);
  ok(!/länger nicht da/.test(await txt('#ps-note-display')),'… und kein zweiter Knopf daneben');
  // ── at the event ──
  await p.evaluate(()=>{closeM('moPlayer');const D=cd();openSessFromMain(D.sessions.findIndex(s=>s.date==='Fr 13.11'));});await w(400);
  ok((await txt('.ssx-chip:has(.ssx-abw)')).replace(/\s+/g,' ').includes('Tom bis 15.11.'),'am Termin steht, bis wann: '+await txt('.ssx-chip:has(.ssx-abw)'));
  ok(await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Fr 13.11');return (_rcHint(D.players[2],i,D.sessions[i])||{}).t;})==='nicht da Mo 9.11. – So 15.11.','… beim Erfassen auch');
  await tap('.ssx-chip:has(.ssx-abw)');ok(/Nicht da Mo 9\.11\. – So 15\.11\./.test(await txt('#ssx-menu')),'… im Menü des Spielers');
  await tap('#ssx-menu button:has-text("Nicht da")');
  // ── longer, then an event is added in it ──
  await tap('#abn-q button:has-text("2 Wochen")');ok(/Als Pause zählen/.test(await txt('#abn-pz')),'ab zwei Wochen: Hinweis auf die Pause');
  await tap('#abn-ok');ok(J((await st(2,D5)).map(x=>x[0]))==='[2,2,2,2,2]'&&(await rec(2)).b20261109.u===20261122,'zwei Wochen: alle fünf entschuldigt');
  await p.evaluate(()=>{closeM('moSession2');const D=cd();D.sessions.push({date:'Mi 18.11',month:moFromDisp('Mi 18.11'),type:'training',time:'18:30',dur:90});D.players.forEach(q=>{q.s.push(3);q.ay.push(null);});render();});await w(300);
  ok(J(await st(2,['Mi 18.11']))==='[[2,true,0]]'||(await st(2,['Mi 18.11']))[0][0]===2,'ein Termin, der später dazukommt, ist auch entschuldigt');
  // ── shorter ──
  await p.evaluate(()=>abwNew(2,{key:'b20261109'}));await w();ok(/Abwesenheit ändern/.test(await txt('#abn-t'))&&await p.isVisible('#abn-del'),'ändern: mit „Löschen“');
  await p.fill('#abn-u','2026-11-12');await p.evaluate(()=>document.getElementById('abn-u').blur());await w();await tap('#abn-ok');await w(300);
  const s2=await st(2,['Di 10.11','Fr 13.11','So 15.11','Mi 18.11']);ok(s2[0][0]===2&&s2.slice(1).every(x=>x[0]===4&&x[1]==null),'kürzer: danach ist er wieder eingeplant '+J(s2));
  // ── "nicht entschuldigt", although the team's rule excuses everything ──
  await p.evaluate(()=>{abwNew(5,{f:20261109});});await w();await tap('#abn-how button:has-text("Nicht entschuldigt")');await tap('#abn-ok');
  ok(J((await st(5,D3)).map(x=>[x[0],x[1]]))==='[[0,null],[0,null],[0,null]]','nicht entschuldigt: F, F, F');
  await p.evaluate(()=>{const D=cd();D.sessions.push({date:'Do 12.11',month:moFromDisp('Do 12.11'),type:'training',time:'18:30',dur:90});D.players.forEach(q=>{q.s.push(3);q.ay.push(null);});render();});await w(300);
  ok((await st(5,['Do 12.11']))[0][0]===0&&(await st(2,['Do 12.11']))[0][0]===2,'… auch für einen Termin, der dazukommt; bei Tom ist er entschuldigt');
  // ── who was there stays, also "nicht im Kader" ──
  await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Fr 06.11'),j=D.sessions.findIndex(s=>s.date==='So 08.11');D.players[7].s[i]=1;D.players[7].s[j]=5;D.players[7].s[D.sessions.findIndex(s=>s.date==='Di 03.11')]=0;D.players[7].physio=[];D.players[7].physio[D.sessions.findIndex(s=>s.date==='Di 10.11')]=true;abwNew(7,{f:20261102});});await w();
  const pv7=await txt('#abn-prev');await p.fill('#abn-u','2026-11-15');await p.evaluate(()=>document.getElementById('abn-u').blur());await w();await tap('#abn-ok');
  const s7=(await st(7,['Di 03.11','Fr 06.11','So 08.11','Di 10.11'])).map(x=>x[0]);ok(J(s7)==='[2,1,5,2]'&&/war da/.test(pv7)&&/nicht im Kader/.test(pv7),'auch nachträglich: F wird E, „war da“ und „nicht im Kader“ bleiben '+J(s7));
  ok(await p.evaluate(()=>{const D=cd();return D.players[7].physio[D.sessions.findIndex(s=>s.date==='Di 10.11')];})!==true,'… sein Platz beim Physio ist wieder frei');
  // ── his own report, made longer by a trainer: the reason stays his ──
  await p.evaluate(()=>{const D=cd();pvApply(D,3,{a:'abs',f:20261109,u:20261115,g:'u',v:1,t:Date.now(),st:Date.now()},teamRules('U19'));abwConfirmOpen(3,'b20261109');abwConfirm('E');openPlayerStats(3);});await w(300);
  await tap('#ps-sec-status button:has-text("Ändern")');await p.fill('#abn-u','2026-11-18');await p.evaluate(()=>document.getElementById('abn-u').blur());await w();await tap('#abn-ok');
  const r3=(await rec(3)).b20261109;ok(r3.u===20261118&&r3.g==='u'&&!r3.tr&&(await st(3,['Di 17.11']))[0][0]===2,'vom Spieler gemeldet, vom Trainer verlängert: '+J(r3));
  // ── delete, undo ──
  await p.evaluate(()=>{closeM('moPlayer');abwNew(2,{key:'b20261109'});});await w();await tap('#abn-del');await w(200);
  const r4=(await rec(2)).b20261109;ok(!!r4.x&&!r4.ok&&(await st(2,['Di 10.11']))[0][0]===4&&await p.evaluate(()=>abwList(cd().players[2]).length)===0,'gelöscht: wieder eingeplant');
  await p.evaluate(()=>undo());await w(200);ok(!(await rec(2)).b20261109.x&&(await st(2,['Di 10.11']))[0][0]===2,'… und mit „Rückgängig“ wieder da');
  // ── Pause ──
  await p.evaluate(()=>abwNew(8,{f:20261109}));await w();await tap('#abn-q button:has-text("3 Wochen")');await tap('#abn-pz button');
  ok(await p.evaluate(()=>document.querySelector('#moPSt input[value=pause]').checked)&&await p.inputValue('#pst-pf')==='2026-11-09'&&await p.inputValue('#pst-pt')==='2026-11-29','Pause: das Fenster ist mit dem Zeitraum ausgefüllt');
  await p.evaluate(()=>closeM('moPSt'));
  // ── "Nur ansehen" ──
  await p.evaluate(()=>{window.__ce=canEdit;canEdit=()=>false;abwNew(9);});await w();ok(!await p.evaluate(()=>document.getElementById('moAbwN').classList.contains('open')),'„Nur ansehen“: kein Eintragen');
  // the reason he chose himself is for the trainers only
  {const see=async()=>{await p.evaluate(()=>{closeM('moPlayer');openPlayerStats(9);});await w(250);return txt('#ps-sec-status');};
   await p.evaluate(()=>{canEdit=window.__ce;cd().players[9].abw={a20261109:{f:20261109,u:20261112,t:Date.now(),st:Date.now(),g:Object.keys(ABW_G)[0]}};});
   const why=await p.evaluate(()=>Object.values(ABW_G)[0]),tr=await see();
   await p.evaluate(()=>{canEdit=()=>false;});const vi=await see();
   ok(tr.includes(why)&&/Abgemeldet Mo 9\.11\. – Do 12\.11\./.test(vi)&&!vi.includes(why),'… und den Grund, den der Spieler gewählt hat, sieht dort nur ein Trainer: '+vi);
   await p.evaluate(()=>{canEdit=window.__ce;delete cd().players[9].abw;closeM('moPlayer');});}
  // ── the player sees it and comes back earlier ──
  const pl=await p.evaluate(()=>{const D=cd(),q=D.players[2],o={};const r=_pvBuildSync('U19','2026/27').people.find(x=>x.pi===2);o.me=r.obj.me?r.obj.me.abw:r.obj.abw;
    const keep=window._pv;_pv=_pv||{};o.card=(()=>{const d=document.createElement('div');d.innerHTML=_abwWeekHtml(q);return d.innerText.replace(/\s+/g,' ').trim();})();_pv=keep;
    const e={a:'abs',f:20261109,u:20261110,v:1,t:Date.now()+1000,st:Date.now()+1000};pvApply(D,2,e,teamRules('U19'));o.after=JSON.parse(JSON.stringify(q.abw.b20261109));return o;}).catch(e=>({err:e.message}));
  ok(/Von deinen Trainern eingetragen · entschuldigt/.test(pl.card||''),'der Spieler liest: '+(pl.card||J(pl)));
  ok(pl.after&&pl.after.u===20261110&&pl.after.ok&&pl.after.ok.how==='E'&&(await st(2,['Do 12.11']))[0][0]===4,'… und kann selbst früher zurückkommen');
  ok(!errs.length,tag+': keine Fehler auf der Seite '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
