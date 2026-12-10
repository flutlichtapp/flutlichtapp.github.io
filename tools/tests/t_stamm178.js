// 1.2.178 (Artem 10.12.: „Согласен со всем“) — Saisonkader:
//  1. wer „Nicht mehr dabei“ ist, steht nicht mehr im Kaderplan, zählt nicht
//     bei der Besetzung und ist im Spieltag kein „… nicht dabei → Ersatz“;
//  2. höchstens zwei Stammpositionen je Spieler (nach Namen der Position): bei
//     der dritten fragt das Fenster, welche „kann auch“ wird; „kann auch“ und
//     „lernt“ bleiben unbegrenzt; wer durch Hinzufügen eine dritte bekäme, ist
//     dort „kann auch“;
//  3. das Profil zeigt die Zeile „Saisonkader“ (nur Trainer), im Fenster steht
//     „Profil: RV“, wenn die Stammposition nicht zum Profil passt.
// Sa 07.11.2026 10:00. Jan TW, Ali IV, Tom IV, Max RV, Finn LV, Noah 6er.
// node tools/tests/t_stamm178.js [index.html] [shotdir]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
const out=process.argv[3]||'';
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:1536,height:864},{width:390,height:844}]){
  const ph=vp.width<500,tag=ph?'Handy: ':'';
  const c=await b.newContext({viewport:vp,hasTouch:ph,isMobile:ph});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  const N=await p.evaluate(()=>cd().players.map(x=>({n:getDisplayName(x),pos:x.pos,pos2:x.pos2||''})));
  ok(N[1].pos==='IV'&&N[2].pos==='IV'&&N[3].pos==='RV'&&N[4].pos==='LV'&&N[5].pos==='6er',tag+'Testdaten: Ali IV, Tom IV, Max RV, Finn LV, Noah 6er');
  const slotClick=async id=>{await p.evaluate(s=>{document.querySelector('#slp-slots [data-slot-id="'+s+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));},id);await p.waitForTimeout(350);};
  const field=()=>p.evaluate(()=>{const o={};document.querySelectorAll('#slp-slots [data-slot-id]').forEach(g=>{o[g.getAttribute('data-slot-id')]=[...g.querySelectorAll('text[data-pi]')].map(t=>+t.getAttribute('data-pi'));});return o;});
  const head=()=>p.evaluate(()=>((document.getElementById('moSeasonLineup').textContent.replace(/\s+/g,' ').match(/\d+ von \d+ Spielern eingeteilt/)||[''])[0]));
  // a saved plan: Ali and Tom on both IV, Max on RV and 6er
  await p.evaluate(()=>{openSeasonLineup();slpState.slots={gk:[0],cb1:[1,2],cb2:[2,1],rb:[3],dm1:[5,3],dm2:[6]};slpSave();});await p.waitForTimeout(300);
  await p.evaluate(()=>closeSeasonLineup());await p.waitForTimeout(350);
  // ══ 1. Ali leaves ══
  await p.evaluate(()=>{cd().players[1].gone='2026-10-01';openSeasonLineup();});await p.waitForTimeout(500);
  let f=await field(),h=await head();
  let r=await p.evaluate(()=>({cb1:slpState.slots.cb1,cb2:slpState.slots.cb2,gaps:(document.getElementById('slp-gaps')||{}).textContent.replace(/\s+/g,' '),cover:_slpCover(_slpSlot('cb1')),saved:_slpLatestPlan().slots.cb1}));
  ok(!f.cb1.includes(1)&&!f.cb2.includes(1)&&f.cb1.includes(2)&&JSON.stringify(r.cb1)==='[2]',tag+'Ali „Nicht mehr dabei“: steht auf keiner IV mehr, Tom bleibt');
  ok(r.cover===1&&/Nur 1 Spieler:[^.]*IV/.test(r.gaps),tag+'Besetzung zählt ihn nicht: „'+r.gaps.replace(/.*(Nur 1 Spieler:[^L]*).*/,'$1').trim()+'“');
  ok(h==='5 von 14 Spielern eingeteilt',tag+'Kopf: „'+h+'“ (vorher 6 von 14 – einer davon nicht mehr dabei)');
  r=await p.evaluate(async()=>{const saved=JSON.stringify(_slpLatestPlan().slots.cb1);closeSeasonLineup();await new Promise(z=>setTimeout(z,350));
    return {saved,ask:!!document.querySelector('.mcd-list-title'),open:document.getElementById('moSeasonLineup').classList.contains('open')};});
  ok(!r.ask&&!r.open,tag+'Schließen ohne Änderung: keine Frage „Änderungen speichern?“');
  ok(r.saved==='[1,2]',tag+'der gespeicherte Plan ist bis zum nächsten Speichern unverändert');
  // Spieltag: he is no "nicht dabei → Ersatz"
  r=await p.evaluate(async()=>{const D=cd(),n=Date.now();const si=D.sessions.findIndex(s=>s.type==='match'&&_rpeStartMs(s)>n);openLineupPlanner(si);await new Promise(z=>setTimeout(z,600));
    const e=_lpErsInfo();const bar=(document.getElementById('lp-ers-bar')||{}).textContent||'';lpFromSeason();
    const on=Object.values(lpState.slots).filter(v=>typeof v==='number');
    return {n:e.length,txt:JSON.stringify(e),bar,ali:on.includes(1),tom:on.includes(2)};});
  ok(!/Ali/.test(r.bar)&&!/"gone":\[[^\]]*"pi":1\b/.test(r.txt),tag+'Spieltag: kein „Ali nicht dabei → Ersatz“ ['+r.bar.replace(/\s+/g,' ').slice(0,70)+']');
  ok(!r.ali&&r.tom,tag+'Spieltag „Aus dem Saisonkader“: Tom steht, Ali nicht');
  await p.evaluate(async()=>{lpState.slots={};lpState.subs=[];try{_lpSnapshot=_lpCapture&&_lpCapture();}catch(e){}document.getElementById('moLineup').classList.remove('open');try{hxGo('home');}catch(e){}});await p.waitForTimeout(300);
  // saving writes the plan without him
  r=await p.evaluate(async()=>{openSeasonLineup();await new Promise(z=>setTimeout(z,300));slpSave();return JSON.stringify(_slpLatestPlan().slots.cb1);});
  ok(r==='[2]',tag+'„Kaderplan speichern“: der Plan ist ohne Ali gespeichert');
  // ══ 2. at most two Stammpositionen ══
  await p.evaluate(()=>{slpState.slots.cb1=[2,3];slpRender();});
  r=await p.evaluate(()=>_slpStammOf(3));
  ok(JSON.stringify(r)==='["RV"]',tag+'Max (Profil RV) auf RV, 6er, IV: Stamm ist nur RV');
  await slotClick('dm1');
  await p.evaluate(()=>{[...document.querySelectorAll('#slp-popup-assigned .slp-assigned-row')].find(x=>/Max/.test(x.textContent)).querySelector('.slp-lv button').click();});await p.waitForTimeout(250);
  r=await p.evaluate(()=>({st:_slpStammOf(3),ask:!!document.querySelector('#slp-popup .slp-lvask')}));
  ok(r.st.length===2&&r.st.includes('RV')&&r.st.includes('6er')&&!r.ask,tag+'zweite Stammposition (6er): ohne Rückfrage');
  await p.evaluate(()=>slpClosePopup());await slotClick('cb1');
  await p.evaluate(()=>{[...document.querySelectorAll('#slp-popup-assigned .slp-assigned-row')].find(x=>/Max/.test(x.textContent)).querySelector('.slp-lv button').click();});await p.waitForTimeout(250);
  r=await p.evaluate(()=>{const a=document.querySelector('#slp-popup .slp-lvask');const P=cd().players;
    return {t:a?a.querySelector('.slp-lvask-t').textContent:'',b:a?[...a.querySelectorAll('button')].map(x=>({t:x.textContent,h:Math.round(x.getBoundingClientRect().height),in:x.getBoundingClientRect().bottom<=innerHeight&&x.getBoundingClientRect().top>=0})):[],
      lv:_slpLv(P[3],_slpSlot('cb1')),st:_slpStammOf(3)};});
  ok(r.t==='Max hat schon zwei Stammpositionen: RV und 6er. Welche wird „kann auch“?'&&r.b.map(x=>x.t).join('|')==='RV|6er|Abbrechen',tag+'dritte Stammposition (IV): Rückfrage „'+r.t+'“ ['+r.b.map(x=>x.t).join(' | ')+']');
  ok(r.lv==='k'&&r.st.length===2&&r.b.every(x=>x.h>=36&&x.in),tag+'bis zur Antwort bleibt IV „kann auch“; die Knöpfe sind sichtbar (≥ 36 px)');
  if(out)await p.screenshot({path:out+'/stamm178_'+(ph?'handy':'pc')+'_frage.png'});
  await p.evaluate(()=>{[...document.querySelectorAll('#slp-popup .slp-lvask button')].find(x=>x.textContent==='Abbrechen').click();});await p.waitForTimeout(200);
  r=await p.evaluate(()=>({ask:!!document.querySelector('#slp-popup .slp-lvask'),st:_slpStammOf(3),lv:_slpLv(cd().players[3],_slpSlot('cb1'))}));
  ok(!r.ask&&r.lv==='k'&&r.st.join()==='RV,6er',tag+'„Abbrechen“: nichts geändert');
  await p.evaluate(()=>{[...document.querySelectorAll('#slp-popup-assigned .slp-assigned-row')].find(x=>/Max/.test(x.textContent)).querySelector('.slp-lv button').click();});await p.waitForTimeout(200);
  await p.evaluate(()=>{[...document.querySelectorAll('#slp-popup .slp-lvask button')].find(x=>x.textContent==='RV').click();});await p.waitForTimeout(250);
  r=await p.evaluate(()=>{const P=cd().players;return {ask:!!document.querySelector('#slp-popup .slp-lvask'),st:_slpStammOf(3).sort(),rv:_slpLv(P[3],_slpSlot('rb')),iv:_slpLv(P[3],_slpSlot('cb1')),slv:P[3].slv};});
  ok(!r.ask&&r.st.join()==='6er,IV'&&r.rv==='k'&&r.iv==='s',tag+'Antwort „RV“: RV wird „kann auch“, IV und 6er sind Stamm');
  // "Profil: …" where Stamm and profile disagree
  r=await p.evaluate(()=>[...document.querySelectorAll('#slp-popup-assigned .slp-assigned-row')].map(x=>({n:x.querySelector('.name').childNodes[0].textContent,d:(x.querySelector('.slp-pfd')||{}).textContent||''})));
  ok(r.find(x=>x.n==='Max').d==='Profil: RV'&&r.find(x=>x.n==='Tom').d==='',tag+'im Fenster IV: bei Max „Profil: RV“, bei Tom (Profil IV) nichts');
  if(out)await p.screenshot({path:out+'/stamm178_'+(ph?'handy':'pc')+'_profil.png'});
  // kann auch / lernt: no limit
  r=await p.evaluate(()=>{const P=cd().players;const sl=fmtSlots(slpState.formation,slpState.customSlots);sl.forEach(x=>{if(!(slpState.slots[x.id]||[]).includes(7))(slpState.slots[x.id]=slpState.slots[x.id]||[]).push(7);});
    sl.forEach(x=>slpSetLv(x.id,7,'k'));const k=sl.filter(x=>_slpLv(P[7],x)==='k').length;sl.forEach(x=>slpSetLv(x.id,7,'l'));const l=sl.filter(x=>_slpLv(P[7],x)==='l').length;
    sl.forEach(x=>{slpState.slots[x.id]=(slpState.slots[x.id]||[]).filter(i=>i!==7);});slpRender();return {k,l,n:sl.length,ask:!!slpState.lvAsk};});
  ok(r.k===r.n&&r.l===r.n&&!r.ask,tag+'„kann auch“ und „lernt“ auf allen '+r.n+' Positionen: ohne Grenze, ohne Rückfrage');
  // adding him where it would be a third Stammposition → "kann auch" there
  r=await p.evaluate(()=>{const P=cd().players;slpClosePopup();P[2].slv={RV:'s','6er':'s'};
    slpAddToSlot('rb',2);const a=_slpStammOf(2).slice().sort();
    slpAddToSlot('dm2',2);const b2=_slpStammOf(2).slice().sort();
    const fl=(document.getElementById('lp-save-flash')||{}).textContent||'';
    P[4].slv={IV:'s',RV:'s'};slpAssignViaDrop('cb1',4);slpAssignViaDrop('rb',4);slpAssignViaDrop('lb',4);
    return {a,b:b2,six:_slpLv(P[2],_slpSlot('dm2')),fl,finn:_slpStammOf(4).slice().sort(),lv:_slpLv(P[4],_slpSlot('lb')),fl2:(document.getElementById('lp-save-flash')||{}).textContent||''};});
  ok(r.a.join()==='IV,RV'&&r.b.join()==='IV,RV'&&r.six==='k'&&/Stamm ist schon RV und IV – hier „kann auch“/.test(r.fl),tag+'Tom (IV, früher auch Stamm auf RV und 6er) kommt auf RV und 6er dazu: Stamm IV + RV, auf 6er „kann auch“ – „'+r.fl+'“');
  ok(r.finn.join()==='IV,RV'&&r.lv==='k'&&/hier „kann auch“/.test(r.fl2),tag+'Finn per Ziehen auf IV, RV, dann LV (seine Position im Profil): dort „kann auch“');
  // ══ 3. the profile shows the plan ══
  await p.evaluate(async()=>{slpSave();await closeSeasonLineup();await new Promise(z=>setTimeout(z,300));
    const d=document.querySelector('.mcd-list-title');if(document.getElementById('moSeasonLineup').classList.contains('open'))document.getElementById('moSeasonLineup').classList.remove('open');});
  const prof=async pi=>{await p.evaluate(i=>openPlayerStats(i),pi);await p.waitForTimeout(350);
    return p.evaluate(()=>{const row=[...document.querySelectorAll('#ps-note-display .tp-row')].find(x=>x.querySelector('.tp-l').textContent==='Saisonkader');return row?row.querySelector('.tp-v').textContent.replace(/\s+/g,' ').trim():null;});};
  r=await prof(3);
  ok(r==='IV Stamm · 6er Stamm · RV kann auch',tag+'Profil Max, Zeile „Saisonkader“: „'+r+'“');
  if(out)await p.screenshot({path:out+'/stamm178_'+(ph?'handy':'pc')+'_karte.png'});
  r=await prof(12);ok(r===null,tag+'Profil eines Spielers ohne Platz im Plan: keine Zeile');
  r=await prof(1);ok(r===null,tag+'Profil von Ali (nicht mehr dabei): keine Zeile');
  r=await p.evaluate(()=>{const s=JSON.stringify(_pvBuildSync(UI.currentTeam,UI.currentSeason));return /Saisonkader|"slv"|seasonLineup|lvAsk/.test(s);});
  ok(!r,tag+'im Ausschnitt der Spieler weder Plan noch Stufen');
  ok(!errs.length,tag+'keine Fehler'+(errs.length?': '+errs[0]:''));
  await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
