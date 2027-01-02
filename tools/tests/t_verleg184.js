// „Trainingszeiten ändern“ und „Trainingspause“ (Kalender → ⋯): was die Vorschau
// sagt, geschieht – und nur das. Spiele, Vergangenes, Antworten, Aufstellungen und
// die Fristen bleiben beim richtigen Termin; mit Backup, Papierkorb, „Rückgängig“
// und Mitteilung an die Spieler. Der alte Test (resched, 76 Prüfungen) ging am
// 11.11. verloren; danach lief rsApply/psApply in keinem Test.
// node tools/tests/t_verleg184.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
 const page=async vp=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);await p.evaluate(`(${setupTrainer.toString()})({})`);await p.evaluate(`(${installFake.toString()})()`);await p.evaluate(`window.startSync=${startSync.toString()}`);await p.clock.resume();
  await p.evaluate(()=>{window.__q=[];window.__ans=[];window.__wa=[];window.alert=m=>{window.__q.push('! '+m);};window.confirm=m=>{window.__q.push('? '+m);return window.__ans.length?window.__ans.shift():true;};window.open=u=>{window.__wa.push(u);return null;};
   const D=cd(),ix=d=>D.sessions.findIndex(s=>s.date===d),di=ix('Di 10.11'),fr=ix('Fr 13.11'),so=ix('So 15.11'),P=D.players;
   P[2].s[di]=0;P[2].ay[di]=0;P[5].s[di]=2;P[5].excOK=[];P[5].excOK[di]=true;P[6].ay[di]=0;P[7].physio=[];P[7].physio[fr]=true;
   D.sessions[di].rsvpUntil=new Date('2026-11-10T16:30:00+01:00').getTime();D.sessions[di].focus='Pressing';D.sessions[di].comments=[{id:'c',text:'Hütchen mitbringen',author:'Ole Test',ts:1}];
   G.matchLineups={[_mlKey('U19','2026/27',so)]:{fmt:'4-3-3',slots:{a:3,b:4},subs:[5]}};P.forEach((x,i)=>{if(i<4)x.push={t:1};});
   G.pubCleanedAt=1;document.getElementById('homeOverlay').style.display='';hxGo('home');startSync({server:G,local:G});});await wait(400);await p.evaluate(()=>{_fbConnState='connected';});return {c,p};};
 const st=p=>p.evaluate(()=>{const D=cd(),o={};D.sessions.forEach((s,i)=>{o[s.date]=[s.type==='match'?'S':'T',s.time,D.players.map(x=>x.s[i]).join(''),s.location||''].join(' ');});o.Aufstellung=Object.keys(G.matchLineups||{}).map(k=>(D.sessions[+k.split('__').pop()]||{}).date).join();return o;});
 const srv=p=>p.evaluate(()=>{const D=fbDecode(__FB.get('fcf_data')).db['U19__2026/27'];return D.sessions.map(s=>s.date+' '+s.time).join();});
 const loc=p=>p.evaluate(()=>cd().sessions.map(s=>s.date+' '+s.time).join());
 const prev=(p,id)=>p.evaluate(id=>[...document.querySelectorAll('#'+id+' .rs-g')].map(g=>g.querySelector('.rs-n').textContent+' '+g.querySelector('b').textContent+': '+[...g.querySelectorAll('.rs-items > span')].map(x=>x.textContent).join(' | ')).concat([...document.querySelectorAll('#'+id+' .rs-empty,#'+id+' .rs-foot')].map(x=>x.innerText.replace(/\n/g,' / '))),id);
 const go=async(p,what)=>{await p.evaluate(()=>hxGo('cal'));await wait(300);await p.click('#cal-more');await p.locator('#calxMenu .calx-mi',{hasText:what}).click();await wait(300);};
 const diff=(a,b,keep)=>Object.keys(a).filter(k=>a[k]!==b[k]&&!keep.includes(k)).concat(Object.keys(b).filter(k=>!(k in a)&&!keep.includes(k)));
 const PC={width:1440,height:900},PH={width:393,height:851};

 for(const vp of [PC,PH]){const tag=vp===PC?'PC':'Handy';const {c,p}=await page(vp);const s0=await st(p),l0=await loc(p);const undo=async()=>{await p.evaluate(()=>undo());await wait(1400);};
  // ── nothing changed yet ──
  await go(p,'Trainingszeiten ändern');let v=await prev(p,'rsPrev');
  ok(await p.evaluate(()=>document.getElementById('rsFrom').value+' '+[...document.querySelectorAll('#rsDays .sel')].map(x=>x.textContent).join('')+' '+[...document.querySelectorAll('#rsRows .rs-t')].map(x=>x.value).join())==='2026-11-09 DiFr 18:30,18:30'&&/Keine Änderung/.test(v[0])&&await p.isDisabled('#rsGo'),tag+', Trainingszeiten: ab nächstem Montag, wie es jetzt ist; ohne Änderung kein Knopf ('+J(v)+')');
  // ── only the time of Tuesday ──
  await p.fill('#rsRows .rs-row[data-d="2"] .rs-t','19:15');await wait(100);v=await prev(p,'rsPrev');
  ok(v[0]==='2 Gleicher Tag, neu: Uhrzeit: Di 10.11, 19:15 | Di 17.11, 19:15'&&/2 Trainings passen schon/.test(v[1])&&/2 Änderungen übernehmen/.test(await p.innerText('#rsGo')),'… Di auf 19:15: '+J(v));
  await p.click('#rsGo');await wait(1500);let s1=await st(p);
  ok(s1['Di 10.11']===s0['Di 10.11'].replace('18:30','19:15')&&s1['Di 17.11']===s0['Di 17.11'].replace('18:30','19:15')&&!diff(s0,s1,['Di 10.11','Di 17.11']).length&&await srv(p)===await loc(p),'… genau die zwei, Antworten bleiben, alles andere wie vorher; auch auf dem Server');
  ok(await p.evaluate(()=>{const s=cd().sessions.find(x=>x.date==='Di 10.11');return new Date(s.rsvpUntil).toISOString()==='2026-11-10T16:15:00.000Z';})&&await p.evaluate(()=>Object.values(__FB.get('__backups')||{}).some(x=>/Trainingszeiten geändert/.test(x.label))),'… die Antwortfrist geht mit (17:15 statt 16:30), vorher ein Backup');
  ok(await p.evaluate(()=>{const a=G.auditLog[G.auditLog.length-1];return a.action+' | '+a.details;})==='Trainingszeiten geändert | 2 angepasst','… und steht im Verlauf');
  await undo();ok(J(await st(p))===J(s0)&&await srv(p)===l0,'… „Rückgängig“: alles wie vorher');
  // ── Tuesday becomes Wednesday ──
  await go(p,'Trainingszeiten ändern');await p.click('#rsDays [data-d="2"]');await p.click('#rsDays [data-d="3"]');await wait(100);v=await prev(p,'rsPrev');
  ok(/^2 Auf einen anderen Tag: Di 10\.11 → Mi 11\.11, 18:30 2 Antworten|^2 Auf einen anderen Tag: Di 10\.11 → Mi 11\.11, 18:30 3 Antworten/.test(v[0])&&/Di 17\.11 → Mi 18\.11/.test(v[0]),'… Di → Mi: '+J(v));
  await p.click('#rsGo');await wait(1500);s1=await st(p);const m=await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Mi 11.11'),s=D.sessions[i],so=D.sessions.findIndex(s=>s.date==='So 15.11');return {f:s.focus,n:(s.comments||[]).length,exc:(D.players[5].excOK||[])[i],ay:D.players.map(x=>(x.ay||[])[i]??0).join(''),lu:Object.keys(G.matchLineups).join()===_mlKey('U19','2026/27',so),phy:D.players[7].physio[D.sessions.findIndex(s=>s.date==='Fr 13.11')],ord:D.sessions.every((x,k)=>!k||dispToSortKey(D.sessions[k-1].date)<=dispToSortKey(x.date))};});
  ok(!s1['Di 10.11']&&!s1['Di 17.11']&&s1['Mi 11.11']==='T 18:30 444442444444444 Kunstrasen'&&m.ay==='111110111111111'&&!diff(s0,s1,['Di 10.11','Di 17.11','Mi 11.11','Mi 18.11']).length,'… verlegt: Zu- und Absagen beginnen neu (wieder automatisch dabei), die Entschuldigung bleibt ('+s1['Mi 11.11']+')');
  ok(m.f==='Pressing'&&m.n===1&&m.exc===true&&m.lu&&m.phy===true&&m.ord,'… Schwerpunkt und Notiz gehen mit, die Aufstellung bleibt beim Spiel, der Physio beim Freitag ('+J(m)+')');await undo();ok(J(await st(p))===J(s0),'… „Rückgängig“');
  // ── one day more, one day less ──
  await go(p,'Trainingszeiten ändern');await p.click('#rsDays [data-d="4"]');await wait(100);v=await prev(p,'rsPrev');ok(/^2 Neu: Do 12\.11, 18:30 \| Do 19\.11, 18:30/.test(v[0]),'… dazu Do: '+J(v));
  await p.click('#rsGo');await wait(1400);s1=await st(p);ok(/^T 18:30 4{15} Kunstrasen/.test(s1['Do 12.11'])&&!diff(s0,s1,['Do 12.11','Do 19.11']).length,'… zwei neue Trainings am selben Ort, sonst nichts ('+s1['Do 12.11']+')');await undo();
  await go(p,'Trainingszeiten ändern');await p.click('#rsDays [data-d="2"]');await wait(100);v=await prev(p,'rsPrev');ok(/^2 Fallen weg: Di 10\.11 3 Antworten \| Di 17\.11|^2 Fallen weg: Di 10\.11/.test(v[0]),'… nur noch Fr: '+J(v));
  await p.click('#rsGo');await wait(1400);s1=await st(p);ok(!s1['Di 10.11']&&!s1['Di 17.11']&&!diff(s0,s1,['Di 10.11','Di 17.11']).length&&await p.evaluate(()=>G.trash.length)===2,'… die zwei liegen im Papierkorb');await undo();ok(J(await st(p))===J(s0)&&await p.evaluate(()=>(G.trash||[]).length)===0,'… „Rückgängig“: zurück und nicht mehr im Papierkorb');
  // ── what does not go ──
  await go(p,'Trainingszeiten ändern');const chk=async(f,re)=>{await p.evaluate(f);await wait(80);const x=await prev(p,'rsPrev');return re.test(x[0]||'')&&await p.isDisabled('#rsGo');};
  const inp=(id,val)=>`(()=>{const e=document.querySelector('${id}');e.value='${val}';e.dispatchEvent(new Event('input'));})()`;
  ok(await chk(inp('#rsRows .rs-row[data-d="5"] .rs-t',''),/für jeden Tag eine Uhrzeit/)&&await chk(inp('#rsRows .rs-row[data-d="5"] .rs-t','18:30'),/Keine Änderung/)&&await chk(inp('#rsTo','2026-11-01'),/Bitte einen Zeitraum wählen/)&&await chk(inp('#rsTo','2026-11-30'),/Keine Änderung/)&&await chk("[...document.querySelectorAll('#rsDays .sel')].forEach(x=>x.click())",/Mindestens einen Trainingstag/),'… ohne Uhrzeit, Zeitraum oder Tag: ein Hinweis, kein Knopf');await p.evaluate(()=>closeM('moResched'));

  // ── the break, with a message to the players ──
  await go(p,'Trainingspause');v=await prev(p,'psPrev');ok(/^2 Fallen aus: Di 10\.11 (2|3) Antworten \| Fr 13\.11/.test(v[0])&&/Das Spiel in diesem Zeitraum bleibt/.test(v[1])&&await p.innerText('#psGo')==='2 Trainings absagen','Trainingspause: '+J(v));
  await p.fill('#psWhy','Hallensperre');await p.check('#psNotify');await wait(100);const msg=await p.innerText('#psMsg');ok(/Vom Mo 9\.11\. bis So 15\.11\. ist kein Training \(Hallensperre\)\. Das Spiel findet statt\./.test(msg)&&/4 von 15 bekommen es aufs Handy/.test(await p.innerText('#psNotifyHint')),'… was die Spieler lesen, steht vorher da („'+msg.replace(/\s+/g,' ')+'“)');
  await p.evaluate(()=>{window.__q.length=0;});await p.click('#psGo');await wait(1500);s1=await st(p);const n=await p.evaluate(()=>({q:window.__q.join(),wa:window.__wa.map(decodeURIComponent).join(),n:G.db.U19__news&&{t:G.db.U19__news.title,b:G.db.U19__news.body},tr:G.trash.length}));
  ok(!s1['Di 10.11']&&!s1['Fr 13.11']&&!diff(s0,s1,['Di 10.11','Fr 13.11']).length&&n.tr===2&&await srv(p)===await loc(p),'… zwei Trainings weg, das Spiel und alles andere bleiben');
  ok(/4 Spieler bekommen die Nachricht/.test(n.q)&&/11 Spieler haben keine Erinnerungen/.test(n.q)&&/wa\.me.*Trainingspause/s.test(n.wa)&&/kein Training \(Hallensperre\)/.test(n.n.b),'… Mitteilung gespeichert; für die übrigen elf der Text für die WhatsApp-Gruppe');
  // back from the bin: with what everybody had said
  await p.evaluate(()=>openTrash());await wait(250);await p.locator('#trash-list .trash-item',{hasText:'Di 10.11'}).locator('.bp-re').click();await wait(600);s1=await st(p);ok(s1['Di 10.11']===s0['Di 10.11'],'… eins aus dem Papierkorb zurück: mit allen Antworten ('+s1['Di 10.11']+')');
  // the message can be taken back
  await p.evaluate(()=>{window.__q.length=0;newsManage();});await wait(200);ok(await p.evaluate(()=>!!G.db.U19__news.off)&&/Zurücknehmen\?/.test(await p.evaluate(()=>window.__q.join())),'… die Mitteilung lässt sich zurücknehmen');
  await p.evaluate(()=>{hxGo('cal');CU={name:'Vera Zuschau',role:'viewer',teams:['U19'],loginAt:Date.now()};applyRoleUI();});await wait(200);await p.click('#cal-more');const it=await p.evaluate(()=>[...document.querySelectorAll('#calxMenu .calx-mi')].map(x=>x.querySelector('span').firstChild.textContent));await p.evaluate(()=>{openResched();openPause();});ok(!it.some(x=>/Training/.test(x))&&await p.evaluate(()=>!document.querySelector('#moResched.open,#moPause.open')),'„Nur ansehen“: beides gibt es nicht ('+J(it)+')');
  ok(!p.errs.length,tag+': keine Fehler '+p.errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
