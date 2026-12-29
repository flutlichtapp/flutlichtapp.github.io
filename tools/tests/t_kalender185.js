// Kalender: blättern, an einem Tag eintragen, eigene Termine mit Teilnehmern, und die
// heruntergeladene Kalenderdatei (.ics). Bis 1.2.184 lief davon nichts in einem Test,
// und zwei Dinge stimmten nicht: wurde ein Spieler gelöscht, standen bei einem Termin
// danach die falschen Teilnehmer; und die Datei kannte die Dauer der Trainings nicht.
// node tools/tests/t_kalender185.js [index.html]
const fs=require('fs');const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:1440,height:900},{width:393,height:851}]){const ph=vp.width<500,tag=ph?'Handy':'PC';
 const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE',acceptDownloads:true});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
 await p.evaluate(()=>{window.__q=[];window.__ans=[];window.alert=m=>{window.__q.push('! '+m);};window.confirm=m=>{window.__q.push('? '+m);return window.__ans.length?window.__ans.shift():true;};G.pubCleanedAt=1;document.getElementById('homeOverlay').style.display='';hxGo('home');cd().players[5].shortname='Noah<b class="boese">!</b>';hxGo('cal');});
 const w=ms=>p.waitForTimeout(ms||250);const q=()=>p.evaluate(()=>window.__q.splice(0).join('\n'));const ev=()=>p.evaluate(()=>getCalEvents().map(e=>({d:e.date,t:e.time,n:e.name,p:e.players.map(i=>cd().players[i]?cd().players[i].name:'?')})));
 await w(400);
 const titel=()=>p.evaluate(()=>{const e=document.querySelector('#moCalendar .calx-title,#cal-title,#calTitle');return e?e.textContent.trim():[...document.querySelectorAll('#moCalendar *')].filter(x=>!x.children.length&&/^(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)( \d{4})?$/.test(x.textContent.trim())&&x.getClientRects().length).map(x=>x.textContent.trim())[0];});
 if(!ph){ // ── months ──
  const go=async n=>{for(let i=0;i<Math.abs(n);i++)await p.evaluate(d=>calNavMonth(d),Math.sign(n));return p.evaluate(()=>document.querySelector('.calx-grid').getAttribute('aria-label'));};
  const a=await go(0),z=await go(1),lo=await go(-14),hi=await go(20);await p.evaluate(()=>calGoToday());const t=await go(0);
  ok(a==='November 2026'&&z==='Dezember 2026'&&lo==='Juli 2026'&&hi==='Juni 2027'&&t==='November 2026',tag+', Monate: vor und zurück, nur innerhalb der Saison, „Heute“ ('+[a,z,lo,hi,t].join(', ')+')');
  // ── a free day: what do you want to enter ──
  const day=n=>p.locator('.calx-day:not(.out)').nth(n-1);await day(12).click({position:{x:8,y:8}});await w();ok(/Donnerstag, 12\. November 2026/.test(await p.innerText('#etc-date')),'… ein Tag angeklickt: „'+await p.innerText('#etc-date')+'“');
  await p.locator('#moEventTypeChooser button',{hasText:'Training'}).click();await w();const d1=await p.inputValue('#newDate');await p.evaluate(()=>closeM('moSession'));await day(12).click({position:{x:8,y:8}});await w();await p.locator('#moEventTypeChooser button',{hasText:'Spiel'}).first().click();await w();const d2=await p.inputValue('#newMatchDate');await p.evaluate(()=>closeM('moMatch'));
  await day(12).click({position:{x:8,y:8}});await w();await p.locator('#moEventTypeChooser button').last().click();await w();const d3=await p.inputValue('#ceDate');ok(d1==='2026-11-12'&&d2===d1&&d3===d1,'… Training, Spiel oder Termin: der Tag steht schon da');
 }else{await p.click('#cal-add-one');await p.locator('#calxMenu .calx-mi',{hasText:'Termin'}).click();await w();await p.fill('#ceDate','2026-11-12');
  const wk=()=>p.evaluate(()=>[document.querySelectorAll('.calm-wk').length,document.querySelector('.calm-wk').id==='calmCur']);const a=await wk();await p.evaluate(()=>_calmShowPast());const z=await wk();ok(a[1]&&!z[1]&&z[0]>a[0]+8,tag+': diese Woche steht oben, Früheres auf Wunsch ('+a[0]+' → '+z[0]+' Wochen)');}
 // ── an own event ──
 await p.click('#moCalEvent .bp');await w(80);ok(/Bitte einen Namen eingeben/.test(await q())&&!(await ev()).length,'Termin: ohne Namen geht es nicht');
 await p.fill('#ceName','Mannschaftsabend, bei Kai');await p.fill('#ceTime','19:30');await p.fill('#ceNote','Bitte Getränke mitbringen; Beginn pünktlich');
 const box=n=>p.locator('#ceTeilnList label',{hasText:n}).locator('input');await box('Jan').check();await box('Leon').check();await p.locator('#ceTeilnHdr [data-sort="name"]').click();const names=await p.evaluate(()=>[...document.querySelectorAll('#ceTeilnList label')].map(l=>l.children[2].textContent.trim()));await box('Mika').check();await box('Noah').check();
 ok(names[0].startsWith('Ali')&&await box('Jan').isChecked()&&await box('Leon').isChecked()&&await p.locator('#ceTeilnList b.boese').count()===0,'… nach Namen sortiert, die Auswahl bleibt; ein Name bleibt Text');
 await p.click('#moCalEvent .bp');await w(350);const E=await ev();ok(J(E)===J([{d:'Do 12.11',t:'19:30',n:'Mannschaftsabend, bei Kai',p:['Jan Hoffstedt','Noah Becker','Leon Schulz','Mika Busch']}]),'… gespeichert ('+J(E[0]&&[E[0].d,E[0].t,E[0].p.length])+')');
 const row=()=>p.locator('#cal-content button',{hasText:'Mannschaftsabend'}).first();ok(await row().count()===1&&/19:30/.test(await row().innerText()),'… steht im Kalender');
 // ── a player goes: the same people stay ──
 await p.evaluate(()=>{delPlayer(2);});await w(300);await p.click('#mcd-confirm');await w(400);const E2=await ev();ok(J(E2[0].p)===J(E[0].p),'Spieler gelöscht: beim Termin stehen weiter dieselben ('+E2[0].p.map(x=>x.slice(0,4)).join(', ')+')');
 await p.evaluate(()=>{const i=cd().players.findIndex(x=>/^Leon/.test(x.name));delPlayer(i);});await w(300);await p.click('#mcd-confirm');await w(400);ok(J((await ev())[0].p)===J(E[0].p.filter(x=>!/Leon/.test(x))),'… wer selbst gelöscht ist, steht nicht mehr dabei');await p.evaluate(()=>undo());await w(300);
 // ── look, change ──
 await p.evaluate(()=>hxGo('cal'));await w(300);await row().click();await w(300);const v=await p.evaluate(()=>({t:document.getElementById('moCalEventView').innerText.replace(/\s+/g,' '),x:document.querySelectorAll('#cevTeilnList b.boese').length}));ok(/Do 12\.11 · 🕒 19:30/.test(v.t.replace(/\u00a0/g,' ').replace(/\s+/g,' '))&&/Getränke mitbringen/.test(v.t)&&/Leon/.test(v.t)&&v.x===0,'angeklickt: Zeit, Notiz, Teilnehmer („'+v.t.slice(0,60)+'…“)');
 await p.locator('#cevTeilnList > span',{hasText:'Leon'}).click();await w(350);ok(/Leon/.test(await p.innerText('#ps-name'))&&await p.evaluate(()=>document.getElementById('moPlayer').classList.contains('open')),'… ein Name führt zum Spieler');await p.evaluate(()=>{closeM('moPlayer');closeM('moCalEventView');hxGo('cal');});await w(250);
 await row().click();await w(250);await p.click('#cevEditBtn');await w();await p.fill('#ceDate','2026-11-19');await p.click('#moCalEvent .bp');await w(300);ok((await ev()).length===1&&(await ev())[0].d==='Do 19.11','ändern verschiebt ihn, keine Kopie');
 // ── the file ──
 await p.evaluate(()=>{const s=cd().sessions.find(x=>x.date==='Di 10.11');s.duration=60;s.time='17:00';const m=cd().sessions.find(x=>x.date==='So 15.11');m.label='Müller; Söhne, FC';});
 await p.click('#cal-more');await p.locator('#calxMenu .calx-mi',{hasText:'Kalender abonnieren'}).click();await w(300);for(const x of ['trainings','matches','termine'])await p.uncheck('#ics-'+x);await p.locator('#moExportIcs button',{hasText:/erunterladen|xport/}).last().click();await w(100);ok(/mindestens eine Kategorie/.test(await q()),'Datei: ohne Auswahl ein Hinweis');
 for(const x of ['trainings','matches','termine','birthdays'])await p.check('#ics-'+x);const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('#moExportIcs button',{hasText:/erunterladen|xport/}).last().click()]);const ics=fs.readFileSync(await dl.path(),'utf8');
 const evs=ics.split('BEGIN:VEVENT').slice(1).map(x=>x.replace(/\r\n /g,''));const f=re=>evs.find(x=>re.test(x))||'';const tr=f(/DTSTART;TZID=Europe\/Berlin:20261110T170000/),ma=f(/20261115T130000/),te=f(/Mannschaftsabend/),bd=f(/🎂 Ali/);
 ok(/\.ics$/.test(dl.suggestedFilename())&&evs.length===await p.evaluate(()=>cd().sessions.length+1+cd().players.length)&&ics.startsWith('BEGIN:VCALENDAR\r\n')&&/END:VCALENDAR$/.test(ics)&&/BEGIN:VTIMEZONE\r\nTZID:Europe\/Berlin/.test(ics)&&!ics.split('\r\n').some(l=>Buffer.byteLength(l)>90),'… alle Termine, mit Zeitzone ('+dl.suggestedFilename()+', '+evs.length+')');
 ok(/DTEND;TZID=Europe\/Berlin:20261110T180000/.test(tr)&&/DTEND;TZID=Europe\/Berlin:20261115T144500/.test(ma),'… das Training von 17 Uhr mit 60 Minuten endet um 18 Uhr, ein Spiel nach 105 Minuten');
 ok(/SUMMARY:⚽ Müller\\; Söhne\\, FC/.test(ma)&&/DTSTART;TZID=Europe\/Berlin:20261119T193000/.test(te)&&/SUMMARY:📌 Mannschaftsabend\\, bei Kai/.test(te)&&/RRULE:FREQ=YEARLY/.test(bd)&&/DTSTART;VALUE=DATE:2008\d{4}/.test(bd),'… Zeichen maskiert, eigener Termin und Geburtstage dabei');
 ok(/DTSTAMP:20261107T0900\d\dZ/.test(tr)&&!/frohlinde/i.test(ics),'… Zeitstempel in UTC, kein fremder Vereinsname');
 // ── looking only, deleting ──
 await p.evaluate(()=>{CU={name:'Vera Zuschau',role:'viewer',teams:['U19'],loginAt:Date.now()};applyRoleUI();hxGo('cal');});await w(300);await row().click();await w(250);const ro=await p.evaluate(()=>[document.getElementById('cevEditBtn').getClientRects().length,document.querySelectorAll('.calx-add').length]);ok(J(ro)==='[0,0]','„Nur ansehen“: kein Bearbeiten, kein Plus');await p.evaluate(()=>{closeM('moCalEventView');CU={name:'Admin',role:'admin',teams:[],loginAt:Date.now()};applyRoleUI();hxGo('cal');});await w(250);
 await row().click();await w(250);await p.click('#cevEditBtn');await w();await p.evaluate(()=>{window.__ans=[false];});await p.click('#ceDelBtn');await w(100);const k=(await ev()).length;await p.click('#ceDelBtn');await w(300);ok(k===1&&(await ev()).length===0,'löschen fragt vorher');
 ok(!errs.length,tag+': keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
