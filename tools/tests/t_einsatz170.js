// 1.2.170 (Artem 01.12.):
//  • Einsatz (▲/▼): „я бы тоже спрятал.. но если вдруг решим позже
//    использовать?“ — a switch in the team settings, off by default. Off: no
//    Einsatz in "Anwesenheit erfassen", the session panel, the profile, the
//    statistics table and topic card, "Wer braucht Aufmerksamkeit?", the
//    weekly report and Spieler des Monats; grades already given stay in the
//    data and come back when it is switched on.
//  • Spieler des Spiels „только из тех, кто выходил на поле“ → „я тоже“: who
//    was never on the pitch by the match report is not to be chosen; votes for
//    him (given before the report) do not count. Without a report as before.
// node tools/tests/t_einsatz170.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility!=='hidden';};
(async()=>{const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:1536,height:864}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  // Old grades in the data: Max weak twice in the last weeks, everybody graded on Fr 06.11
  await p.evaluate(()=>{const D=cd(),S=D.sessions,f=S.findIndex(s=>s.date==='Fr 06.11'),t=S.findIndex(s=>s.date==='Di 03.11');
    D.players.forEach((q,i)=>{q.perf=q.perf||[];q.s[f]=1;q.s[t]=1;q.perf[f]=1+(i%3);});D.players[3].perf[t]=3;D.players[3].perf[f]=3;saveG();
    window._before=JSON.stringify(D.players.map(q=>q.perf));});
  const look=()=>p.evaluate(async()=>{
    const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility!=='hidden';};
    const D=cd(),S=D.sessions,f=S.findIndex(s=>s.date==='Fr 06.11');
    const o={on:perfOn()};
    // the switch in the team settings
    hxGo('settings');await new Promise(r=>setTimeout(r,150));cardRulesRender();
    const sw=document.getElementById('perf-on');o.sw=sw?sw.checked:null;
    const row=sw&&sw.closest('.setting-row');o.swTxt=row?row.innerText.replace(/\s+/g,' '):'';
    // "Anwesenheit erfassen"
    rcOpen(f);await new Promise(r=>setTimeout(r,150));
    const tabs=document.getElementById('rc-tabs');o.rcTab=!!tabs&&!tabs.hidden&&vis(tabs.querySelector('[data-m="grade"]'));
    rcClose();
    // the session panel
    openSessStats(f);await new Promise(r=>setTimeout(r,200));
    o.btn=[...document.querySelectorAll('#moSession2 *')].filter(e=>!e.children.length&&/[▲▼]|Einsatz/.test(e.textContent)&&vis(e)).length;
    try{closeM('moSession2');}catch(e){}
    // the profile
    openPlayerStats(3);await new Promise(r=>setTimeout(r,200));
    o.card=/Einsatz/.test(document.querySelector('#moPlayer .mob').innerText);
    openPlayerStatsExt();await new Promise(r=>setTimeout(r,250));
    o.prof=[...document.querySelectorAll('#moPlayerStatsExt .pse-h')].some(e=>/Einsatz/.test(e.textContent)&&vis(e));
    try{closeM('moPlayerStatsExt');}catch(e){}
    try{closeM('moPlayer');}catch(e){}
    // statistics: table, topic card, attention
    o.col=/⭐ Einsatz/.test(_statsPlayerTable(D,{noHead:true}));
    o.topic=dbRenderTopicCard({team:'U19',season:UI.currentSeason,block:D,sessions:S,players:D.players})!=='';
    o.att=_attCompute(D,UI.currentSeason).rows.some(r=>(r.group&&r.group.length?r.group:[r]).some(g=>(g.why||[]).some(w=>w.k==='perf')));
    o.get=getPerf(3,f);o.grade=canGradeSession(f);
    o.same=JSON.stringify(D.players.map(q=>q.perf))===window._before;
    return o;});

  // ── A: off by default — nothing of Einsatz anywhere, the grades are kept ──
  let s=await look();
  ok(!s.on&&s.sw===false&&/Aus: kein Einsatz/.test(s.swTxt)&&/bleiben gespeichert/.test(s.swTxt),'A: aus, Schalter „Einsatz bewerten“ in den Einstellungen: „'+s.swTxt.slice(0,90)+'…“');
  ok(!s.rcTab,'A: „Anwesenheit erfassen“ ohne Reiter „Einsatz“');
  ok(s.btn===0,'A: im Termin keine ▲/▼-Knöpfe ('+s.btn+')');
  ok(!s.prof&&!s.card,'A: im Profil und unter „Alle Statistiken“ nichts von Einsatz');
  ok(!s.col&&!s.topic,'A: Statistik ohne Spalte „⭐ Einsatz“ und ohne Karte „Spiel-Themen“');
  ok(!s.att,'A: „Wer braucht Aufmerksamkeit?“ ohne „schwacher Einsatz“');
  ok(s.get===null&&!s.grade,'A: getPerf/canGradeSession geben nichts');
  ok(s.same,'A: die eingetragenen Bewertungen sind unverändert in den Daten');
  const set=await p.evaluate(()=>{const f=cd().sessions.findIndex(x=>x.date==='Fr 06.11');setPerf(0,f,1);return cd().players[0].perf[f];});
  ok(set===1,'A: setPerf ändert nichts, wenn aus (Wert '+set+' wie vorher)');

  // ── B: switched on — everything is back with the old grades ──
  await p.evaluate(()=>{perfSet(true);});
  s=await look();
  ok(s.on&&s.sw===true&&/▲ stark \/ ▼ schwach/.test(s.swTxt)&&/Spieler sehen es nie/.test(s.swTxt),'B: an: „'+s.swTxt.slice(0,80)+'…“');
  ok(s.rcTab&&s.prof&&!s.card,'B: Reiter „Einsatz“ in „Anwesenheit erfassen“, der Verlauf im Profil unter „Alle Statistiken“ '+JSON.stringify({rc:s.rcTab,btn:s.btn,prof:s.prof}));
  ok(s.col&&s.att&&s.get===3&&s.grade,'B: Spalte in der Statistik, „schwacher Einsatz“ bei Max, Werte wieder da');
  ok(s.same,'B: Daten unverändert');
  const rules=await p.evaluate(()=>JSON.stringify(G.db['U19__rules']||{}));
  ok(/"perf":true/.test(rules),'B: gespeichert in den Regeln der Mannschaft');
  const sl=await p.evaluate(()=>{const r=_pvBuildSync('U19',UI.currentSeason);return JSON.stringify(r.shared)+JSON.stringify(r.people.map(x=>x.obj));});
  ok(!/"perf"/.test(sl),'B: in den Ausschnitten der Spieler nichts von Einsatz oder dem Schalter');
  await p.evaluate(()=>{perfSet(false);});
  s=await look();
  ok(!s.on&&!s.rcTab&&s.btn===0&&s.same,'C: wieder aus — weg, Daten bleiben');

  // ── D: Spieler des Spiels only from those who were on the pitch ──
  await p.clock.setSystemTime(new Date(2026,10,8,14,40));
  const D1=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11'),s=D.sessions[si],se=UI.currentSeason;
    D.players.forEach(q=>{q.s[si]=4;});
    const before=D.players.filter(q=>mvpEligible(q,s,si,se)).length;
    const N=D.players.map(q=>q.name);
    s.rep={st:N.slice(0,11),sub:[{m:60,i:N[11],o:N[9]}],off:{}};saveG();
    const after=D.players.filter(q=>mvpEligible(q,s,si,se)).map(q=>q.name);
    const r=_pvBuildSync('U19',se);const el=(r.shared.roster&&r.shared.roster.elig&&r.shared.roster.elig[si])||[];
    return {before,after:after.length,bench:[12,13,14].some(i=>after.includes(N[i])),sub:after.includes(N[11]),out:after.includes(N[9]),
      el:el.length,elBench:[12,13,14].some(i=>el.includes(N[i]))};});
  ok(D1.before===15,'D: ohne Spielbericht stehen alle 15 zur Wahl');
  ok(D1.after===12&&!D1.bench&&D1.sub&&D1.out,'D: mit Spielbericht 12 — der Eingewechselte und der Ausgewechselte ja, die drei auf der Bank nein');
  ok(D1.el===12&&!D1.elBench,'D: die Liste für die Spieler (Ausschnitt der Mannschaft) ohne die drei ('+D1.el+')');
  // votes: the bench player got the most — they do not count
  await p.clock.setSystemTime(new Date(2026,10,10,9,0));
  const R=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11'),s=D.sessions[si],N=D.players.map(q=>q.name);
    s.mvp={c:{[N[13]]:4,[N[5]]:3,[N[0]]:2}};
    const r=mvpResult(s);const withRep={w:r&&r.winners.join(','),rows:r&&r.rows.map(x=>x.n).join(','),total:r&&r.total};
    const rep=s.rep;s.rep=null;const r2=mvpResult(s);s.rep=rep;
    return {withRep,without:r2&&r2.winners.join(','),N5:N[5],N13:N[13]};});
  ok(R.withRep.w===R.N5&&!R.withRep.rows.includes(R.N13)&&R.withRep.total===5,'D: Stimmen für den Bankspieler zählen nicht — Sieger '+R.withRep.w+' (5 Stimmen gezählt)');
  ok(R.without===R.N13,'D: ohne Spielbericht wie bisher');
  ok(!errs.length,'keine Fehler '+errs.join(' | '));
  await c.close();await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
