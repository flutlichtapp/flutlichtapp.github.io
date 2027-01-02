// 1.2.175 (Artem 05.12./07.12.: „Да, делай“): Belastung mit geschätzten Werten.
// Rund 60 % der Anwesenden bewerten. Die Wochensumme aus den EIGENEN
// Bewertungen sagte deshalb, wie oft einer getippt hat – Max: eine Bewertung
// in KW 44, zwei in KW 45 = „+100 %“, obwohl er in KW 44 dreimal da war.
// Jetzt: wer da war (A) und nicht bewertet hat, zählt mit dem Median der
// Einheit × seinen Minuten, sobald fünf bewertet haben; gekennzeichnet mit
// „≈“, nirgends gespeichert. Hinweise („Belastungssprung“, „unter dem
// Team-Median“) nur, wenn beide Wochen für den Spieler vollständig sind.
// Sa 07.11.2026 10:00. KW 44: Di 27.10, Fr 30.10, So 01.11. KW 45: Di 03.11,
// Fr 06.11 (erst 3 Bewertungen → kein Median; dann 6).
// 1.2.176 (Artem 09.12.: „да“): kein Hinweis für einen Spieler, dessen Wert
// für ein SPIEL geschätzt ist (echte Mediane: Spiele streuen über fast die
// ganze Skala). Die Tabelle behält die Schätzung. Deshalb hat Max im
// Wochenbericht keine Prozentzahl mehr (KW 44 mit geschätztem Spiel), und am
// Ende: Luca 10 Minuten im Spiel, nicht bewertet → kein Sprung; mit eigener
// Bewertung → Sprung.
// 1.2.179 (Artem 14.12., erste echte Hinweise): in einer Woche mit EINER
// Einheit ist die Wochensumme eine einzige Bewertung – zwei „Sprünge“ und zwei
// „unter dem Median“ waren Rauschen. Hinweise nur für Wochen mit mindestens
// zwei Einheiten (für den Sprung: beide Wochen). Am Ende: Mi 04.11. (KW 45 hat
// nur das Dienstagstraining) – kein Hinweis; Sa 07.11. – Hinweis.
// node tools/tests/t_last175.js [index.html] [shotdir]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
const out=process.argv[3]||'';
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const prep=()=>{
  const D=cd(),S=D.sessions,P=D.players;
  const si=d=>S.findIndex(s=>s.date===d);
  const set=(d,pi,st,r)=>{const i=si(d);P[pi].s[i]=st;if(!Array.isArray(P[pi].rpe))P[pi].rpe=[];if(r==null)delete P[pi].rpe[i];else P[pi].rpe[i]=r;};
  const days=['Di 27.10','Fr 30.10','So 01.11','Di 03.11','Fr 06.11'];
  days.forEach(d=>P.forEach((p,pi)=>set(d,pi,1,null)));               // everyone there, nobody rated
  [4,5,6,6,7,7,8].forEach((v,pi)=>{set('Di 27.10',pi,1,v);set('Di 03.11',pi,1,v);});   // median 6
  [0,1,2,4,5,6].forEach(pi=>{set('Fr 30.10',pi,1,5);set('So 01.11',pi,1,8);});         // six each: median 5 and 8 (Max, 3, not)
  [0,1,2].forEach(pi=>set('Fr 06.11',pi,1,6));                                         // three: no median yet
  set('Di 03.11',8,0,null);set('Fr 06.11',8,0,null);                  // Emil: away all week 45
  rpeMetaSet(P[9],S[si('Di 03.11')],{s:'p',t:Date.now(),nd:1});        // Ben: „Ich war nicht dabei“
  set('Fr 30.10',10,0,null);set('So 01.11',10,0,null);                // Luca: one session in week 44, two in week 45
  set('Fr 06.11',11,0,null);                                          // Paul: one of two in week 45
  const m=si('So 01.11');
  P[12].rpeMin=[];P[12].rpeMin[m]=20;                                 // Mats: 20 minutes
  P[13].rpeMin=[];P[13].rpeMin[m]=0;                                  // Elias: never on the pitch
  P[14].s[m]=5;                                                       // Mika: not in the squad
  window._si=si;
};
const cell=(pi,k)=>{const m=computeLoadMatrix(dbGetData(),6);const i=m.weeks.indexOf(k);return i<0?null:m.perPlayer[pi].row[i];};
const card=()=>{const b=document.getElementById('moDashboard');const q=s=>[...b.querySelectorAll(s)];
  const rows=q('.load-row').map(r=>({n:r.querySelector('.load-nm').textContent,c:[...r.querySelectorAll('.load-c')].map(c=>({t:c.textContent,est:c.classList.contains('est'),spike:c.classList.contains('spike'),tip:c.title,fit:c.scrollWidth<=c.clientWidth+1}))}));
  return {warn:q('.load-warn-row').map(r=>r.textContent.replace(/\s+/g,' ').trim()),quiet:q('.load-quiet .u-chip').map(r=>r.textContent.replace(/\s+/g,' ').trim()),
    note:(b.querySelector('.load-note')||{}).textContent||'',rows,
    tab:(()=>{const t=b.querySelector('.load-table');const l=[...b.querySelectorAll('.load-head .load-w')].pop();return !!t&&!!l&&t.scrollWidth<=t.clientWidth+1&&l.getBoundingClientRect().right<=innerWidth;})(),wk:q('.load-head .load-w').map(x=>x.textContent)};};
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:1536,height:864},{width:390,height:844},{width:360,height:640}]){
  const ph=vp.width<500,tag=ph?'Handy '+vp.width+': ':'';
  const c=await b.newContext({viewport:vp,hasTouch:ph,isMobile:ph});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(`(${prep.toString()})()`);
  await p.evaluate(`window._cell=${cell.toString()};window._card=${card.toString()};`);
  const N=await p.evaluate(()=>cd().players.map(x=>getDisplayName(x)));
  // ── the median ──
  let r=await p.evaluate(()=>{const D=cd(),S=D.sessions,P=D.players,m=d=>rpeSessMedian(P,S[_si(d)],_si(d));
    return {a:m('Di 03.11'),b:m('Fr 30.10'),c:m('Fr 06.11'),d:m('So 01.11')};});
  ok(r.a===6&&r.b===5&&r.d===8&&r.c===null,tag+'Median der Einheit: Di 03.11. = 6 (sieben Werte), Fr 30.10. = 5, So 01.11. = 8; Fr 06.11. mit drei Bewertungen: keiner');
  // ── week 44: complete through the estimate ──
  r=await p.evaluate(()=>({jonas:_cell(7,44),max:_cell(3,44),mats:_cell(12,44),elias:_cell(13,44),mika:_cell(14,44),jan:_cell(0,44)}));
  ok(r.jonas.load===1710&&r.jonas.est===3&&r.jonas.rated===0&&r.jonas.miss===0,tag+'Jonas (dreimal da, nie bewertet) KW 44: 6×90 + 5×90 + 8×90 = 1710, alles geschätzt');
  ok(r.max.load===1710&&r.max.rated===1&&r.max.est===2&&r.max.estLoad===1170,tag+'Max KW 44: eigene 540 + geschätzt 450 + 720 = 1710');
  ok(r.jan.load===1530&&r.jan.est===0,tag+'Jan (alles selbst bewertet): 1530, nichts geschätzt');
  ok(r.mats.load===540+450+160&&r.mats.est===3,tag+'Mats im Spiel 20 Min.: Median 8 × 20 = 160');
  ok(r.elias.load===990&&r.elias.est===2&&r.elias.miss===0,tag+'Elias im Spiel 0 Min. (nicht eingesetzt): echte 0, nicht geschätzt');
  ok(r.mika.load===990&&r.mika.est===2,tag+'Mika nicht im Kader: fürs Spiel nichts');
  // ── week 45, Friday with three ratings: incomplete ──
  r=await p.evaluate(()=>({jonas:_cell(7,45),ben:_cell(9,45),emil:_cell(8,45),luca:_cell(10,45)}));
  ok(r.jonas.load===540&&r.jonas.est===1&&r.jonas.miss===1,tag+'KW 45, Freitag erst drei Bewertungen: Jonas 540 (nur Dienstag geschätzt), eine Einheit ohne Wert');
  ok(r.ben.load===0&&r.ben.est===0&&r.ben.miss===1,tag+'Ben sagt „Ich war nicht dabei“ (Di): nichts geschätzt');
  ok(r.emil.load===0&&r.emil.there===0&&r.emil.miss===0,tag+'Emil fehlte die ganze Woche: 0, keine Einheit');
  await p.evaluate(()=>openDashboard());await p.waitForTimeout(500);
  r=await p.evaluate(()=>_card());
  const row=(R,pi)=>R.rows.find(x=>x.n===N[pi]);
  ok(r.wk.slice(-2).join()==='KW44,KW45',tag+'Statistik → Belastung: letzte Spalten KW44, KW45');
  let jz=row(r,7)&&row(r,7).c.slice(-1)[0];
  ok(!!jz&&jz.t==='≈540'&&jz.est&&/0\/2 bewertet · 1 geschätzt \(Median der Einheit\) · 1 ohne Wert/.test(jz.tip),tag+'Jonas KW 45: „≈540“, kursiv; Hinweis „0/2 bewertet · 1 geschätzt … · 1 ohne Wert“'+(jz?' ['+jz.t+' | '+jz.tip+']':''));
  ok(!r.warn.length,tag+'unvollständige Woche: kein „Belastungssprung“ (Luca 540 → 540 + ?)');
  // ── Friday gets three more ratings: median 6 ──
  const before=await p.evaluate(()=>{const P=cd().players,i=_si('Fr 06.11');[3,4,5].forEach(pi=>{P[pi].rpe[i]=6;});closeM('moDashboard');
    return JSON.stringify(G.db[UI.currentTeam+'__'+UI.currentSeason]);});
  await p.evaluate(()=>openDashboard());await p.waitForTimeout(500);
  r=await p.evaluate(()=>Object.assign(_card(),{jonas:_cell(7,45),luca44:_cell(10,44),luca45:_cell(10,45),max45:_cell(3,45),paul:_cell(11,45)}));
  ok(r.jonas.load===1080&&r.jonas.est===2&&r.jonas.miss===0,tag+'Freitag jetzt sechs Bewertungen: Jonas KW 45 = 540 + 540, vollständig');
  ok(r.warn.length===1&&r.warn[0].includes(N[10])&&/\+100 %/.test(r.warn[0])&&/≈540 → ≈1080/.test(r.warn[0]),tag+'„Belastungssprung“: genau Luca (eine Einheit → zwei), „+100% ≈540 → ≈1080“ ['+r.warn.join(' | ')+']');
  ok(r.max45.load===1080&&r.max45.est===0&&!r.warn.some(w=>w.includes(N[3])),tag+'Max: eigene Bewertungen 540 → 1080 (früher „+100 %“), mit Schätzung 1710 → 1080: kein Sprung');
  const lz=row(r,10)&&row(r,10).c.slice(-1)[0];
  ok(!!lz&&lz.spike&&lz.est&&lz.t==='≈1080',tag+'Lucas Zelle KW 45: Rahmen und „≈1080“');
  const mz=row(r,3)&&row(r,3).c.slice(-2);
  ok(!!mz&&mz[0].t==='≈1710'&&mz[0].est&&mz[1].t==='1080'&&!mz[1].est,tag+'Max: KW 44 „≈1710“ (teils geschätzt), KW 45 „1080“ (alles selbst)');
  ok(r.quiet.some(q=>q.startsWith(N[11]+' ')&&/≈540/.test(q))&&r.quiet.some(q=>q.startsWith(N[9]+' '))&&!r.quiet.some(q=>q.startsWith(N[8]+' '))&&r.quiet.length===2,
    tag+'„Deutlich unter dem Team-Median“: Paul und Ben (je eine von zwei Einheiten), nicht Emil (fehlte ganz) ['+r.quiet.join(' | ')+']');
  ok(/≈ = teils geschätzt/.test(r.note)&&/ab 5 Bewertungen/.test(r.note)&&/Rahmen = Anstieg über 30% zur Vorwoche/.test(r.note)&&/Hinweise nur für Wochen mit mindestens 2 Einheiten und wenn der Spieler seine Spiele selbst bewertet hat\./.test(r.note),tag+'Erklärung unter der Tabelle nennt „≈“, „ab 5 Bewertungen“, den Rahmen und „Hinweise nur für Wochen mit mindestens 2 Einheiten und wenn der Spieler seine Spiele selbst bewertet hat.“');
  ok(r.rows.every(x=>x.c.every(k=>k.fit)),tag+'jede Zahl passt in ihre Zelle (auch „≈1710“)');
  ok(r.tab,tag+'alle sechs Wochen ohne Querscrollen sichtbar – die neueste Woche steht nicht außerhalb');
  if(out){await p.evaluate(()=>{const e=document.querySelector('#moDashboard .load-table');if(e)e.scrollIntoView({block:'center'});});await p.waitForTimeout(200);await p.screenshot({path:out+'/last175_'+vp.width+'_tab.png'});
    await p.evaluate(()=>document.body.classList.add('hxk-dk'));await p.waitForTimeout(150);await p.screenshot({path:out+'/last175_'+vp.width+'_nacht.png'});await p.evaluate(()=>document.body.classList.remove('hxk-dk'));}
  // ── nothing stored, nothing for the players ──
  r=await p.evaluate(()=>{const sl=JSON.stringify(_pvBuildSync(UI.currentTeam,UI.currentSeason));return /"est"|estLoad|"med"/.test(sl);});
  ok(!r,tag+'im Ausschnitt der Spieler nichts von Schätzung oder Median');
  // ── Wochenbericht, week 45 ──
  await p.evaluate(()=>{closeM('moDashboard');_dbState.weekReportOffset=0;renderWeekReportModal();openM('moWeekReport');});await p.waitForTimeout(500);
  r=await p.evaluate(()=>{const b=document.getElementById('wr-content');const t=s=>[...b.querySelectorAll(s)].map(x=>x.textContent.replace(/\s+/g,' ').trim());
    return {flags:t('.wr2-flags > *'),rows:[...b.querySelectorAll('.wr2-lrow')].map(x=>({n:x.querySelector('.wr2-lnm').textContent,v:x.querySelector('.wr2-lv').textContent,ch:x.querySelector('.wr2-lch').textContent,est:!!x.querySelector('.wr2-lbar .est')})),
      note:t('.wr2s-load .wr2-muted').join(' | ')};});
  const wl=n=>r.rows.find(x=>x.n===n);
  ok(r.flags.some(f=>f.includes(N[10])&&/Belastung \+100 % zur Vorwoche/.test(f))&&!r.flags.some(f=>f.includes(N[3])&&/Belastung \+/.test(f)),tag+'Wochenbericht „Auffällig“: Luca „Belastung +100% zur Vorwoche“, Max nicht');
  ok(!!wl(N[7])&&wl(N[7]).v==='≈1080'&&wl(N[7]).est&&!!wl(N[3])&&wl(N[3]).v==='1080'&&!wl(N[3]).est,tag+'Wochenbericht Belastung: Jonas „≈1080“ (heller), Max „1080“');
  ok(!!wl(N[3])&&wl(N[3]).ch===''&&!!wl(N[10])&&wl(N[10]).ch==='+100 %',tag+'Veränderung: Luca +100 %; Max ohne Prozentzahl – sein Spiel in KW 44 ist geschätzt (1.2.176)');
  ok(/Nicht bewertet:/.test(r.note)&&/≈ = teils geschätzt: Median der Einheit × Minuten/.test(r.note),tag+'Wochenbericht nennt weiter „Nicht bewertet: …“ und erklärt „≈“');
  if(out){await p.evaluate(()=>{const e=document.querySelector('#wr-content .wr2s-load');if(e)e.scrollIntoView({block:'center'});});await p.waitForTimeout(200);await p.screenshot({path:out+'/last175_wb_'+vp.width+'.png'});}
  // ── nothing stored: Statistik and Wochenbericht only compute ──
  r=await p.evaluate(()=>({now:JSON.stringify(G.db[UI.currentTeam+'__'+UI.currentSeason]),jon:Array.isArray(cd().players[7].rpe)&&cd().players[7].rpe.some(v=>typeof v==='number')}));
  ok(r.now===before&&!r.jon,tag+'nichts gespeichert: Daten der Mannschaft nach Statistik und Wochenbericht unverändert, Jonas hat weiter keine Bewertung');
  // ── 1.2.176: an estimated match → no hint; his own match rating → hint ──
  await p.evaluate(()=>{closeM('moWeekReport');const P=cd().players,m=_si('So 01.11');P[10].s[m]=1;P[10].rpeMin=[];P[10].rpeMin[m]=10;openDashboard();});await p.waitForTimeout(500);
  r=await p.evaluate(()=>Object.assign(_card(),{c:_cell(10,44),d:_cell(10,45)}));
  let lu=row(r,10)&&row(r,10).c.slice(-2);
  ok(r.c.load===620&&r.c.estM===1&&r.d.load===1080&&!r.warn.length,tag+'Luca 10 Min. im Spiel, nicht bewertet: KW 44 = 540 + 8×10 = ≈620 mit geschätztem Spiel → kein „Belastungssprung“, obwohl 620 → 1080 = +74 %');
  ok(!!lu&&lu[0].t==='≈620'&&/Spiel geschätzt: kein Hinweis/.test(lu[0].tip)&&!lu[1].spike&&lu[1].t==='≈1080',tag+'Tabelle behält „≈620“, Hinweis in der Zelle „Spiel geschätzt: kein Hinweis“, KW 45 ohne Rahmen');
  ok(r.quiet.length===2,tag+'„unter dem Team-Median“ unverändert (KW 45 hat kein Spiel)');
  await p.evaluate(()=>{const P=cd().players,m=_si('So 01.11');P[10].rpe[m]=8;closeM('moDashboard');openDashboard();});await p.waitForTimeout(500);
  r=await p.evaluate(()=>Object.assign(_card(),{c:_cell(10,44)}));
  lu=row(r,10)&&row(r,10).c.slice(-2);
  ok(r.c.load===620&&r.c.estM===0&&r.c.est===1&&r.warn.length===1&&r.warn[0].includes(N[10])&&/\+74 %/.test(r.warn[0])&&!!lu&&lu[1].spike,tag+'Luca bewertet das Spiel selbst (8 × 10 Min.): „Belastungssprung +74%“ ['+r.warn.join(' | ')+']');
  await p.evaluate(()=>{closeM('moDashboard');_dbState.weekReportOffset=0;renderWeekReportModal();openM('moWeekReport');});await p.waitForTimeout(400);
  r=await p.evaluate(()=>[...document.querySelectorAll('#wr-content .wr2-flags > *')].map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  ok(r.some(f=>f.includes(N[10])&&/Belastung \+74 % zur Vorwoche/.test(f)),tag+'Wochenbericht: Luca „Belastung +74% zur Vorwoche“ mit eigener Spielbewertung');
  await p.evaluate(()=>{const P=cd().players,m=_si('So 01.11');delete P[10].rpe[m];renderWeekReportModal();});await p.waitForTimeout(300);
  r=await p.evaluate(()=>[...document.querySelectorAll('#wr-content .wr2-flags > *')].map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  ok(!r.some(f=>f.includes(N[10])&&/Belastung \+/.test(f)),tag+'Wochenbericht: ohne eigene Spielbewertung kein „Belastung +…“ für Luca');
  // ── 1.2.179: a week with one event gives no hint ──
  // Mika: week 44 only Tuesday (≈540), Tuesday of week 45 rated 10 (900 → +67 %). Tom rated that Tuesday 2 (180).
  await p.evaluate(()=>{closeM('moWeekReport');const P=cd().players,d=_si('Di 03.11');P[14].s[_si('Fr 30.10')]=0;P[14].rpe[d]=10;P[2].rpe[d]=2;});
  await p.clock.setSystemTime(new Date('2026-11-04T12:00:00+01:00'));
  await p.evaluate(()=>openDashboard());await p.waitForTimeout(500);
  r=await p.evaluate(()=>{const m=computeLoadMatrix(dbGetData(),6);return Object.assign(_card(),{nEv:m.nEv.slice(-2),wk:m.weeks.slice(-2),mika:_cell(14,45),mika44:_cell(14,44),tom:_cell(2,45)});});
  let mk=row(r,14)&&row(r,14).c.slice(-1)[0];
  ok(r.wk.join()==='44,45'&&r.nEv.join()==='3,1'&&r.mika44.load===540&&r.mika.load===900&&r.tom.load===180,tag+'Mi 04.11.: KW 45 hat eine Einheit; Mika 540 → 900 (+67 %), Tom 180 (Median der Woche weit darüber)');
  ok(!r.warn.length&&!r.quiet.length&&!!mk&&mk.t==='900'&&!mk.spike,tag+'Woche mit einer Einheit: kein „Belastungssprung“, kein „unter dem Team-Median“, kein Rahmen');
  await p.evaluate(()=>{closeM('moDashboard');_dbState.weekReportOffset=0;renderWeekReportModal();openM('moWeekReport');});await p.waitForTimeout(400);
  r=await p.evaluate(()=>({f:[...document.querySelectorAll('#wr-content .wr2-flags > *')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),ch:[...document.querySelectorAll('#wr-content .wr2-lrow')].map(x=>x.querySelector('.wr2-lch').textContent).filter(Boolean)}));
  ok(!r.f.some(f=>/Belastung \+/.test(f))&&!r.ch.length,tag+'Wochenbericht derselben Woche: kein „Belastung +…“, keine Prozentzahlen');
  await p.evaluate(()=>closeM('moWeekReport'));
  await p.clock.setSystemTime(NOW);
  await p.evaluate(()=>openDashboard());await p.waitForTimeout(500);
  r=await p.evaluate(()=>Object.assign(_card(),{nEv:computeLoadMatrix(dbGetData(),6).nEv.slice(-2),mika:_cell(14,45)}));
  ok(r.nEv.join()==='3,2'&&r.mika.load===1440&&r.warn.length===1&&r.warn[0].includes(N[14])&&/\+167 %/.test(r.warn[0]),tag+'Sa 07.11. (zwei Einheiten in KW 45): Mika 540 → ≈1440, „Belastungssprung +167%“ ['+r.warn.join(' | ')+']');
  ok(r.quiet.length===2&&!r.quiet.some(q=>q.startsWith(N[2]+' ')),tag+'„unter dem Team-Median“ wieder wie vorher (Paul, Ben), Tom mit 180 + 540 nicht');
  await p.evaluate(()=>closeM('moDashboard'));
  ok(!errs.length,tag+'keine Fehler'+(errs.length?': '+errs[0]:''));
  await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
