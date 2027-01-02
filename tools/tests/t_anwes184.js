// Anwesenheit eintragen – die Wege, die Trainer jeden Tag gehen. Bis 1.2.183
// lief keiner davon in einem Test (die alten gingen am 11.11. verloren):
//  1. Tabelle am Computer: Tippen auf eine Zelle schaltet weiter, bei vergangenen
//     Terminen öffnet sich ein Menü; „Nur ansehen“ ändert nichts; Strg+Z
//  2. Fenster des Termins: Tippen auf einen Namen → Menü; Tore und Vorlagen
//  3. „Anwesenheit erfassen“: Rest anwesend, nur offene, Fertig
//  4. Liste am Handy: Knöpfe je nach Zeit (vor dem Termin Zusage, danach anwesend)
//  5. Fenster des Spielers, „Alle Einheiten“: dasselbe Menü (1.2.185; davor ging es
//     am Handy außerhalb des Bildes auf)
// Jeder Weg schreibt dieselben Daten, und die anderen Ansichten zeigen es gleich.
// node tools/tests/t_anwes184.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 const page=async(vp,night)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({night:${!!night}})`);
  // the overview counts along; „Ole Test“ is at work, not the admin
  await p.evaluate(()=>{G.pubCleanedAt=1;CU={name:'Ole Test',role:'trainer',teams:['U19'],loginAt:Date.now()};applyRoleUI();document.getElementById('homeOverlay').style.display='';homeOpen();hxRender();});await p.waitForTimeout(200);return {c,p};};
 const ix=(p,d)=>p.evaluate(d=>cd().sessions.findIndex(s=>s.date===d),d);
 const st=(p,pi,si)=>p.evaluate(([pi,si])=>{const x=cd().players[pi];return {v:x.s[si],ay:(x.ay||[])[si]??null,ex:(x.excOK||[])[si]??null};},[pi,si]);
 const cell=(pi,si)=>`#tBody td.cs[data-pi="${pi}"][data-si="${si}"]`;
 const log=p=>p.evaluate(()=>{const a=G.auditLog[G.auditLog.length-1]||{};return [a.action,a.target,a.details,a.user].join(' | ');});
 const PC={width:1536,height:864},PH={width:393,height:851};

 // ── 1. the table ──
 {const {c,p}=await page(PC);const di=await ix(p,'Di 10.11'),fr=await ix(p,'Fr 06.11'),so=await ix(p,'So 25.10');
  await p.evaluate(()=>{hxGo('table');mxFold();});await p.waitForTimeout(500);
  const seq=[];for(let i=0;i<4;i++){await p.click(cell(3,di));await p.waitForTimeout(60);const x=await st(p,3,di);x.t=await p.evaluate(s=>document.querySelector(s).textContent,cell(3,di));seq.push(x);}
  ok(J(seq.map(x=>[x.v,x.t]))==='[[0,"F"],[2,"E"],[3,"?"],[4,"M"]]','Tabelle, Termin in der Zukunft: Tippen schaltet M → F → E → ? → M ('+J(seq.map(x=>x.t))+')');
  ok(seq.every(x=>!x.ay)&&seq[1].ex===true&&seq[2].ex===null,'… das automatische „dabei“ gilt danach nicht mehr als automatisch, ein E ist von den Trainern entschuldigt');
  ok(/Status geändert \| Max Neumann \| Di 10\.11 \(Training\): .*Angemeldet/.test(await log(p)),'… und steht im Verlauf ('+(await log(p))+')');
  // the past: a menu instead of a switch
  const v0=(await st(p,3,fr)).v;await p.click(cell(3,fr));await p.waitForTimeout(100);
  const menu=()=>p.evaluate(()=>{const m=document.getElementById('cellStMenu');return m.style.display==='block'?[...m.querySelectorAll('button')].map(x=>x.textContent.trim()):null;});
  const m1=await menu();ok(J(m1)===J(['AAnwesend','FFehlend','EEntschuldigt'])&&(await st(p,3,fr)).v===v0,'Tabelle, vergangenes Training: erst ein Menü, nichts ändert sich von selbst ('+J(m1)+')');
  await p.click(cell(3,fr));await p.waitForTimeout(60);ok(await menu()===null,'… zweites Tippen schließt es');
  const pct=()=>p.evaluate(()=>{const r=document.querySelector('#tBody td.cs[data-pi="3"]').closest('tr');return r.querySelector('.c3')?r.querySelector('.c3').textContent:'';});const q0=await pct();
  await p.click(cell(3,fr));await p.waitForTimeout(60);await p.click('#cellStMenu .ssx-menu-i:nth-of-type('+(v0===0?1:2)+')');await p.waitForTimeout(150);
  const v1=(await st(p,3,fr)).v,q1=await pct();ok(v1===(v0===0?1:0)&&await menu()===null&&q1!==q0&&await p.evaluate(s=>document.querySelector(s).textContent,cell(3,fr))===(v1?'A':'F'),'… Auswahl gilt, die Spalte „Saison“ rechnet mit ('+q0+' → '+q1+')');
  await p.click(cell(3,so));await p.waitForTimeout(100);ok(J(await menu())===J(['AAnwesend','FFehlend','EEntschuldigt','NNicht im Kader']),'Tabelle, vergangenes Spiel: dazu „Nicht im Kader“');await p.keyboard.press('Escape');await p.mouse.click(700,40);
  await p.keyboard.press('Control+z');await p.waitForTimeout(300);ok((await st(p,3,fr)).v===v0,'Strg+Z nimmt es zurück');
  // read only
  await p.evaluate(()=>{CU={name:'Vera Zuschau',role:'viewer',teams:['U19'],loginAt:Date.now()};applyRoleUI();render();});await p.waitForTimeout(200);const a=J([await st(p,3,di),await st(p,3,fr)]);
  await p.click(cell(3,di),{force:true});await p.click(cell(3,fr),{force:true});await p.waitForTimeout(80);ok(J([await st(p,3,di),await st(p,3,fr)])===a&&await menu()===null,'„Nur ansehen“: Tippen ändert nichts');
  ok(!p.errs.length,'Tabelle: keine Fehler '+p.errs.join(' | '));await c.close();}

 // ── 2. the window of an event ──
 for(const vp of [PC,PH]){const tag=vp===PC?'PC':'Handy';const {c,p}=await page(vp);const di=await ix(p,'Di 10.11'),so=await ix(p,'So 25.10');
  await p.evaluate(d=>openSessStats(d),di);await p.waitForTimeout(500);
  const grp=()=>p.evaluate(()=>{const o={};document.querySelectorAll('#ss-hx-att .ssx-grp').forEach(g=>{o[g.dataset.pnl]=[...g.querySelectorAll('.ssx-chip')].map(x=>x.textContent);});o.sum=document.querySelector('#ss-hx-att .ssx-sum').textContent;return o;});
  const g0=await grp();const chip=n=>p.locator('#ss-hx-att .ssx-chip',{hasText:n}).first();
  const Y=Object.keys(g0)[0];ok(/Verfügbar/i.test(Y)&&g0[Y].length===15&&/^15von 15 verfügbar/.test(g0.sum),tag+', Fenster: alle 15 stehen unter „'+Y+'“ ('+g0.sum+')');
  await chip('Tom').click();await p.waitForTimeout(120);
  const mt=()=>p.evaluate(()=>{const m=document.getElementById('ssx-menu');return m&&m.classList.contains('open')?[...m.querySelectorAll('button')].map(x=>x.textContent.trim()):null;});
  ok(J(await mt())===J(['MZugesagt','EEntschuldigt','FAbgesagt','?Offen','Länger nicht da …','Pause ab hier …','Spielerprofil']),tag+', Fenster: Tippen auf den Namen öffnet das Menü ('+J(await mt())+')');
  await chip('Tom').click();await p.waitForTimeout(100);ok(await mt()===null,tag+', Fenster: zweites Tippen schließt es');
  await chip('Tom').click();await p.waitForTimeout(100);await p.click('#ssx-menu .ssx-menu-i:nth-of-type(3)');await p.waitForTimeout(250);const g1=await grp();
  ok((await st(p,2,di)).v===0&&g1[Y].length===14&&g1.Abgesagt&&g1.Abgesagt.length===1&&/Tom/.test(g1.Abgesagt[0])&&/^14von 15/.test(g1.sum),tag+', Fenster: „Abgesagt“ – er steht in der anderen Gruppe, die Zahl stimmt ('+g1.sum+')');
  const beh=await p.evaluate(d=>({home:[...document.querySelectorAll('#hxHome *')].some(e=>!e.children.length&&/^1$/.test(e.textContent)&&/abgesagt/i.test((e.parentElement||{}).textContent||'')),cell:(document.querySelector('#tBody td.cs[data-pi="2"][data-si="'+d+'"]')||{}).textContent,ma:document.getElementById('maList').children.length}),di);
  ok(vp===PC?beh.cell==='F':beh.ma>0,tag+': die Ansicht dahinter ist schon auf dem Stand ('+J(beh)+')');
  // goals and assists of a match that is over
  await p.evaluate(()=>{closeM('moSession2');});await p.evaluate(d=>openSessStats(d),so);await p.waitForTimeout(450);const more=()=>p.evaluate(()=>document.querySelector('#ss-hx-att .ssx-more').textContent);const l0=await more();
  await p.evaluate(d=>{closeM('moSession2');G.db.U19__rules=Object.assign({},G.db.U19__rules,{ast:true});openSessStats(d);},so);await p.waitForTimeout(450);const l1=await more();
  ok(l0==='Tore eintragen'&&l1==='Tore und Vorlagen eintragen',tag+', Spiel vorbei: Vorlagen nur, wenn die Mannschaft sie zählt („'+l0+'“ / „'+l1+'“)');
  await p.locator('#ss-hx-att .ssx-more').click();await p.waitForTimeout(400);
  const who=await p.evaluate(()=>{const r=document.querySelector('#ss-att-body .ssa-row');return r.querySelector('.ssa-nm').textContent;});const wi=await p.evaluate(n=>cd().players.findIndex(x=>getDisplayName(x)===n),who);
  const g=p.locator('#ss-att-body .ssa-row').first().locator('.ssa-gs-b');await g.nth(0).click();await g.nth(0).click();await g.nth(1).click();await g.nth(0).click({button:'right'});await p.waitForTimeout(100);
  const n=await p.evaluate(([i,s])=>[cd().players[i].goals[s],cd().players[i].assists[s],G.auditLog.slice(-4).map(x=>x.action+' '+x.details).join('; ')],[wi,so]);
  ok(n[0]===1&&n[1]===1&&/Tor erfasst 0 → 1; Tor erfasst 1 → 2; Vorlage erfasst 0 → 1; Tor erfasst 2 → 1/.test(n[2]),tag+', Tore und Vorlagen: zweimal Tor, eins zurück, eine Vorlage ('+J(n)+')');
  await p.locator('#ss-att-body .ssa-row').first().locator('button.ssa-st').click();await p.waitForTimeout(120);await p.locator('#ssa-menu .ssa-menu-i',{hasText:'Fehlend'}).click();await p.waitForTimeout(200);
  ok((await st(p,wi,so)).v===0&&!(await p.evaluate(()=>document.querySelector('#ss-att-body').textContent)).includes(who),tag+', die Liste „Anwesend“: auf „Fehlend“ gesetzt, er ist nicht mehr darin');
  await p.locator('#moSessAtt .ps-title-row button').click();await p.waitForTimeout(250);
  ok(await p.evaluate(()=>!document.getElementById('moSessAtt').classList.contains('open')&&document.getElementById('moSession2').classList.contains('open')),tag+': ✕ schließt nur die Liste, das Fenster des Spiels bleibt');
  ok(!p.errs.length,tag+', Fenster: keine Fehler '+p.errs.join(' | '));await c.close();}

 // ── 3. „Anwesenheit erfassen“ ──
 {const {c,p}=await page(PH);const fr=await ix(p,'Fr 06.11');
  await p.evaluate(s=>{const P=cd().players;P.forEach((x,i)=>{x.s[s]=i<4?1:i===4?0:i===5?2:i<9?4:3;});P[14].trial='2026-11-01';setUserPref('rvAsk',false);render();rcOpen(s);},fr);await p.waitForTimeout(400);
  const pr=()=>p.evaluate(()=>[document.getElementById('rc-prog').textContent,[...document.querySelectorAll('#rc-list .rc-row')].map(r=>r.querySelector('.rc-name').textContent.replace(/^\d+/,'')+':'+((r.querySelector('.rc-b.sel-a,.rc-b.sel-f,.rc-b.sel-e,.rc-b[class*="sel-"]')||{}).title||(r.querySelector('.rc-hint')||{}).textContent||'–'))]);const a0=await pr();
  ok(a0[0]==='6 von 14 erfasst'&&a0[1].length===15&&a0[1].includes('Finn:Fehlend')&&a0[1].includes('Leon:verfügbar')&&a0[1].includes('Luca:keine Antwort'),'Erfassen: sechs sind erfasst, die anderen mit ihrer Antwort („'+a0[0]+'“)');
  await p.click('#rc-filter');await p.waitForTimeout(150);const only=await pr();ok(only[1].length===9&&!only[1].some(x=>/^(Jan|Finn|Noah)/.test(x)),'„Nur offene“ zeigt nur, wer noch fehlt ('+only[1].length+')');
  const tap=async(n,t)=>{await p.locator('#rc-list .rc-row',{hasText:n}).locator('.rc-b[title="'+t+'"]').click();await p.waitForTimeout(80);};
  await tap('Leon','Entschuldigt');const a1=await pr();ok(a1[0]==='7 von 14 erfasst'&&a1[1].length===8,'… ein Tipp erfasst ihn, die Zeile verschwindet („'+a1[0]+'“)');
  await p.click('#rc-filter');await p.waitForTimeout(100);await tap('Leon','Entschuldigt');const a2=await pr();ok(a2[0]==='6 von 14 erfasst'&&(await st(p,6,fr)).v===3,'… noch einmal auf denselben Knopf: wieder offen („'+a2[0]+'“)');
  await p.evaluate(()=>{window.__dl.length=0;});await p.click('#rc-rest');await p.waitForTimeout(250);
  const r=await p.evaluate(s=>({s:cd().players.map(x=>x.s[s]).join(''),dl:window.__dl[0]}),fr);
  ok(r.s==='111102111111113'&&/8 offene Spieler als anwesend markieren/.test(r.dl),'„Rest anwesend“: fragt nach, setzt nur die offenen; F und E bleiben, Probetraining auch ('+r.s+')');
  await p.click('#rcOverlay .rc-fb-done');await p.waitForTimeout(400);
  ok(await p.evaluate(()=>!document.getElementById('rcOverlay').classList.contains('open')&&!/Anwesenheit fehlt/.test(document.getElementById('hxHome').innerText)),'„Fertig“ schließt; die Übersicht erinnert nicht mehr an dieses Training');
  ok(!p.errs.length,'Erfassen: keine Fehler '+p.errs.join(' | '));await c.close();}

 // ── 4. the list on the phone ──
 {const {c,p}=await page(PH);const di=await ix(p,'Di 10.11'),fr=await ix(p,'Fr 06.11');
  await p.evaluate(d=>{hxGo('table');maSelectSession(d);},di);await p.waitForTimeout(400);
  const bt=()=>p.evaluate(()=>{const x=[...document.querySelectorAll('#maList .ma-card')].find(e=>/Finn/.test(e.textContent));return [...x.querySelectorAll('.ma-card-actions button')].map(b=>b.textContent.trim()+(/\bon\b|active|sel/.test(b.className)||b.getAttribute('aria-pressed')==='true'?'*':''));});
  const hd=()=>p.evaluate(()=>document.querySelector('#maSessHead .hxl-att').innerText.replace(/\s+/g,' '));
  const b0=await bt(),h0=await hd();ok(b0.length===4&&!b0.some(x=>/^A/.test(x))&&/^15 von 15/.test(h0),'Handy, Liste: vor dem Training vier Möglichkeiten, keine „Anwesend“ ('+J(b0)+', „'+h0+'“)');
  const tap=async t=>{await p.evaluate(t=>{const x=[...document.querySelectorAll('#maList .ma-card')].find(e=>/Finn/.test(e.textContent));[...x.querySelectorAll('.ma-card-actions button')].find(b=>b.textContent.trim()===t||b.getAttribute('title')===t||b.getAttribute('aria-label')===t).click();},t);await p.waitForTimeout(200);};
  await tap(b0.find(x=>/✗|F/.test(x)).replace('*',''));const h1=await hd();ok((await st(p,4,di)).v===0&&/^14 von 15/.test(h1)&&/1 abgesagt/.test(h1),'… abgesagt: gespeichert, die Zahlen oben stimmen („'+h1+'“)');
  const un=await p.evaluate(d=>{const x=()=>cd().players[4].s[d],a=[undoStack.length];maSetStatus(4,d,0);a.push(undoStack.length);maSetStatus(4,d,2);a.push(undoStack.length,x());undo();a.push(x());undo();a.push(x());return a.map((v,i)=>i<3?v-a[0]:v);},di);
  ok(J(un)==='[0,0,1,2,0,4]','… ein Tipp ist ein Schritt für „Rückgängig“, ein Tipp auf den gleichen Stand keiner ('+J(un)+')');
  await tap('E');const x1=await st(p,4,di);await tap('M');const x2=await st(p,4,di);ok(x1.v===2&&x1.ex===true&&x2.v===4&&!x2.ex,'… „E“: von den Trainern entschuldigt; zugesagt nimmt es zurück ('+J([x1,x2])+')');
  await p.evaluate(d=>maSelectSession(d),fr);await p.waitForTimeout(300);const b2=await bt();ok(!b2.some(x=>/^M/.test(x)),'… vergangenes Training: „Zugesagt“ gibt es nicht mehr ('+J(b2)+')');
  const v=await p.evaluate(s=>{const x=cd().players[4].s[s];maSetStatus(4,s,4);return [x,cd().players[4].s[s]];},fr);ok(v[0]===v[1],'… auch nicht über einen alten Knopf');
  await p.evaluate(()=>mxpView('players'));await p.waitForTimeout(300);ok(await p.evaluate(()=>document.getElementById('mxPlayers').getClientRects().length>0&&document.querySelectorAll('#mxpList .mxp-row').length===15&&!document.getElementById('maSessBar').getClientRects().length),'Handy, „Spieler“: jeder mit seinen letzten Terminen');
  await p.evaluate(()=>mxpView('sess'));await p.waitForTimeout(250);ok(await p.evaluate(()=>!document.getElementById('mxPlayers').getClientRects().length&&document.querySelectorAll('#maSessBar .hxl-sess').length>20),'… und zurück zu „Termine“');
  ok(!p.errs.length,'Handy, Liste: keine Fehler '+p.errs.join(' | '));await c.close();}
 // ── 5. the list of events in the player window ──
 for(const vp of [PC,PH]){const tag=vp===PC?'PC':'Handy';const {c,p}=await page(vp);const fr=await ix(p,'Fr 06.11'),di=await ix(p,'Di 10.11'),v0=(await st(p,3,fr)).v;
  await p.evaluate(()=>{hxGo('team');openPlayerStats(3);document.querySelector('#moPlayer .ps-more').open=true;});await p.waitForTimeout(400);
  const row=d=>p.locator('#ps-sessions .sr',{hasText:d}).locator('button.sr-st');const menu=()=>p.evaluate(()=>{const m=document.getElementById('ssx-menu');if(!m||!m.classList.contains('open'))return null;const r=m.getBoundingClientRect();return [r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,m.querySelector('.ssx-menu-h').textContent,...[...m.querySelectorAll('button')].map(x=>x.textContent.trim())];});
  await row('Fr 06.11').scrollIntoViewIfNeeded();await row('Fr 06.11').click();await p.waitForTimeout(150);const m1=await menu();ok(J(m1)===J([true,'Fr 06.11','AAnwesend','FFehlend','EEntschuldigt','Länger nicht da …','Pause ab hier …']),tag+', Fenster des Spielers: Tippen auf den Status öffnet das Menü im Bild ('+J(m1)+')');
  const sc=()=>p.evaluate(()=>Math.round(document.querySelector('#moPlayer .mob').scrollTop)),s0=await sc();await p.locator('#ssx-menu .ssx-menu-i').nth(v0===0?0:1).click();await p.waitForTimeout(300);const n1=(await st(p,3,fr)).v;
  ok(n1===(v0===0?1:0)&&await row('Fr 06.11').textContent()===(n1?'Anwesend':'Fehlend')&&await p.evaluate(()=>document.getElementById('moPlayer').classList.contains('open')&&document.querySelector('#moPlayer .ps-more').open)&&Math.abs(await sc()-s0)<3&&!await menu(),'… gespeichert, die Liste zeigt es, das Fenster bleibt, wo es war');
  await row('Di 10.11').scrollIntoViewIfNeeded();await row('Di 10.11').click();await p.waitForTimeout(150);const m2=await menu();await p.locator('#ssx-menu .ssx-menu-i',{hasText:'Abgesagt'}).click();await p.waitForTimeout(250);ok(J(m2.slice(2,6))===J(['MZugesagt','EEntschuldigt','FAbgesagt','?Offen'])&&(await st(p,3,di)).v===0&&/^14 von 15|^14von 15/.test(await p.evaluate(d=>{openSessStats(d);return document.querySelector('#ss-hx-att .ssx-sum').textContent;},di)),'… vor dem Termin: zugesagt, entschuldigt, abgesagt, offen – wie im Termin selbst');
  ok(!p.errs.length,tag+', Fenster des Spielers: keine Fehler '+p.errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
