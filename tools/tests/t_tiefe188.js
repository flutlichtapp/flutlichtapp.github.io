// Kadertiefe (1.2.188): wer auf welcher Position steht, gezählt nach Personen, mit Trainings-
// beteiligung; „Ab Sommer“ ohne den älteren Jahrgang; die Zeile „Besetzung“ im Saisonkader sagt
// dasselbe; nichts davon steht in den Daten der Spieler.
// node tools/tests/t_tiefe188.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:393,height:851},{width:1366,height:768}]){const ph=vp.width<500,tag=ph?'Handy':'PC';
  const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);
  await p.evaluate(`(${setupTrainer.toString()})({})`);const w=ms=>p.waitForTimeout(ms||250);
  const txt=s=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\s+/g,' ').trim():'';},s);
  const tap=async s=>{const l=p.locator(s).locator('visible=true').first();await l.scrollIntoViewIfNeeded();if(ph)await l.tap();else await l.click();await w();};
  // 0 Jan TW, 1 Ali IV, 2 Tom IV, 3 Max RV, 4 Finn LV, 5 Noah 6er, 6 Leon 8er, 7 Jonas 8er, 8 Emil 10er, 9 Ben RF, 10 Luca LF, 11 Paul ST, 12 Mats ST, 13 Elias 6er, 14 Mika TW
  await p.evaluate(()=>{const D=cd();D.players.forEach((q,i)=>{q.birthdate=[1,3,9,11].includes(i)?'2008-03-0'+(1+i%8):i===4?'':'2009-05-0'+(1+i%8);});
    D.players[6].slv={IV:'k','6er':'k'};D.players[13].slv={IV:'l'};
    G.seasonLineups=[{id:'x1',teamSeason:'U19__2026/27',formation:'4-2-3-1',savedAt:Date.now(),slots:{gk:[0,14],rb:[3],cb1:[1,2,6],cb2:[2,1,6,13],lb:[4,3],dm1:[5,6],dm2:[13,5],mr:[9,10],mc:[8,6],ml:[10,9],st:[]}}];
    openSeasonLineup();});await w(600);
  const nz=await txt('.slp-gaps');ok(/Leer: ST/.test(nz)&&/Nur 1 Spieler: RV/.test(nz)&&/Knapp: IV \(3 Spieler für 2 Plätze\)/.test(nz)&&/6er \(3 Spieler für 2 Plätze\)/.test(nz),tag+': „Besetzung“ zählt Personen: '+nz);
  await tap('.slp-depth');ok(await p.evaluate(()=>document.getElementById('moDepth').classList.contains('open')),'„Kadertiefe ansehen“ öffnet das Fenster');
  const R=await p.evaluate(()=>depthData(false).rows.map(r=>[r.lbl,r.n,r.ok,r.st,r.lv,r.L.map(x=>x.p.name.split(' ')[0]+':'+x.lv).join(' ')]));
  ok(J(R.map(r=>r[0]))==='["TW","RV","IV","LV","6er","10er","RF","LF","ST"]','von hinten nach vorn, jede Position einmal');
  const by=l=>R.find(r=>r[0]===l);
  ok(J(by('IV').slice(1,5))==='[2,3,2,1]'&&/Leon:k/.test(by('IV')[5])&&/Elias:l$/.test(by('IV')[5]),'IV: drei Personen für zwei Plätze, wer es erst lernt, zählt nicht: '+J(by('IV')));
  ok(by('RV')[4]===2&&by('ST')[4]===3&&by('TW')[4]===0&&by('10er')[4]===0,'RV ohne Ersatz, ST unbesetzt, TW und 10er doppelt');
  const t1=await txt('#dp-b');ok(/Fehlt: ST · Kein Ersatz: RV · Knapp: IV, 6er/.test(t1),'oben steht, wo es eng ist: '+t1.slice(0,60));
  ok(/fehlt 1/.test(await txt('.dp-r.l3'))&&/niemand/.test(await txt('.dp-r.l3')),'ST: „niemand“, „fehlt 1“');
  ok(/Nicht eingeteilt: .*Paul/.test(t1)&&/Mats/.test(t1)&&/Jonas/.test(t1),'wer nicht eingeteilt ist, steht darunter');
  ok(/Ersatz auf mehreren Positionen: Leon \(IV, 6er, 10er\)/.test(t1),'Leon ist Ersatz auf drei Positionen');
  const tr=await p.evaluate(()=>{const D=cd(),q=D.players[0];let a=0,n=0;D.sessions.forEach((s,i)=>{if(s.type!=='training'||!sessTookPlace(s))return;const v=q.s[i];if(v===1)a++;if(v===0||v===1||v===2)n++;});return Math.round(a/n*100);});
  ok(new RegExp('Jan Stamm · '+tr+' %').test((await txt('.dp-c')).replace(/\u00a0/g,' ')),'Prozent = seine Trainings, ohne Spiele ('+tr+' %)');
  // ── next summer ──
  await tap('#dp-seg button:has-text("Ab Sommer 2027")');const t2=await txt('#dp-b');
  ok(/Im Sommer zu alt für die Mannschaft: Ali, Max, Ben, Paul \(4 von 15\)/.test(t2)&&/Ohne Geburtsdatum, daher offen: Finn/.test(t2),'ab Sommer: der ältere Jahrgang fehlt, ohne Geburtsdatum offen: '+t2.slice(0,170));
  const R2=await p.evaluate(()=>depthData(true).rows.map(r=>[r.lbl,r.lv,r.L.length]));ok(J(R2.find(r=>r[0]==='RV'))==='["RV",3,0]'&&R2.find(r=>r[0]==='IV')[1]===2,'… RV leer, IV ohne Ersatz');
  await p.evaluate(()=>{const R=G.db['U19__rules'];R.ak='b';});ok(await p.evaluate(()=>depthData(false).old.length)===14,'… nach der Altersklasse der Mannschaft (B: alle bis 2010)');
  await p.evaluate(()=>{delete G.db['U19__rules'].ak;depthRender();});
  await tap('#moDepth .dp-c');ok(await p.evaluate(()=>document.getElementById('moPlayer').classList.contains('open')&&!document.getElementById('moDepth').classList.contains('open')),'ein Tipp auf den Namen öffnet sein Profil');
  // ── empty plan, nothing for players ──
  await p.evaluate(()=>{closeM('moPlayer');G.seasonLineups=[];});ok(await p.evaluate(()=>{closeSeasonLineup();return depthData(false)===null;}),'ohne Kaderplan: nichts zu zeigen');
  const sl=await p.evaluate(()=>{cd().players[6].slv={IV:'k'};const r=_pvBuildSync('U19','2026/27');return JSON.stringify([r.shared,r.people.map(x=>x.obj)]);});ok(!/slv|seasonLineups|"IV":"k"/.test(sl),'in den Daten der Spieler steht nichts davon');
  ok(!errs.length,tag+': keine Fehler auf der Seite '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
