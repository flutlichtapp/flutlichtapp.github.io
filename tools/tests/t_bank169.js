// 1.2.169 (Artem 30.11.: „10 из 14 … в матче 1 игрок не выходил на поле“ → „да“):
// after a match the rating is not asked of those who were never on the pitch
// according to the match report (not in the starting eleven, not brought on),
// or for whom a trainer typed 0 minutes. They do not count in "r von n
// bewertet", "Noch offen" and "Im Blick"; trainers see "Nicht eingesetzt".
// Without a match report everybody of the squad is asked, as before. The
// player's own slice only carries the indexes of HIS matches without a
// question (me.rpeNo) — no report, no minutes, nothing about the others.
// He can still vote for the Spieler des Spiels (voting needed a rating before),
// and on "Meine Karte" the match does not count against him.
// node tools/tests/t_bank169.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const AFTER=new Date(2026,10,8,14,40);            // So 08.11., ten minutes after the final whistle
const G0=()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11'),s=D.sessions[si],se=UI.currentSeason;
  const fn=typeof _rpeNotUsed==='function';
  const g=_rpeSessGroups(D,s,si,se);
  return {si,asked:D.players.filter(p=>p&&rpeIsOpen(s,si,p,se)).map(p=>p.name),
    rated:g.rated.map(x=>x.n),open:g.open.map(x=>x.n),unused:(g.unused||[]).map(x=>x.n),fn,win:_rpeSessWindowOpen(s,si,se)};};
(async()=>{const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:1536,height:864}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.clock.setSystemTime(AFTER);
  const names=await p.evaluate(()=>cd().players.map(p=>p.name));
  const disp=await p.evaluate(()=>cd().players.map(p=>getDisplayName(p)));
  const UN=[12,13,14];                              // Mats, Elias, Mika: on the bench all match

  // ── A: no match report yet: the whole squad is asked ──
  let s=await p.evaluate(G0);
  ok(s.asked.length===15&&s.open.length===15&&s.unused.length===0&&s.win,'A: ohne Spielbericht werden alle 15 gefragt ('+s.asked.length+'/'+s.open.length+')');

  // ── B: the match report: eleven start, one comes on, three never play ──
  await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11'),s=D.sessions[si],N=D.players.map(p=>p.name);
    s.rep={st:N.slice(0,11),sub:[{m:60,i:N[11],o:N[9]}],off:{},gf:2,ga:1};saveG();});
  s=await p.evaluate(G0);
  ok(s.fn&&s.asked.length===12&&UN.every(i=>!s.asked.includes(names[i]))&&s.asked.includes(names[11])&&s.asked.includes(names[9]),'B: mit Spielbericht werden die 12 gefragt, die gespielt haben (auch der Eingewechselte und der Ausgewechselte) – '+s.asked.length);
  ok(s.open.length===12&&s.unused.length===3&&UN.every(i=>s.unused.includes(disp[i])&&!s.open.includes(disp[i])),'B: „offen“ 12, „nicht eingesetzt“ 3: '+s.unused.join(', '));
  ok(s.win,'B: das Fenster ist für die Trainer weiter offen (namenlose Probe)');
  // the tile and the detail view of the trainers
  const tile=await p.evaluate(si=>{openSessFromMain(si);renderSessRpe(si);const t=document.querySelector('#ss-rpe-wrap .rpe-card-txt');return t?t.innerText.replace(/\s+/g,' '):'';},s.si);
  ok(/0 von 12 bewertet/.test(tile)&&/3 nicht eingesetzt/.test(tile),'B: Kachel „'+tile+'“');
  const det=await p.evaluate(si=>{rpeAllOpen(si);const b=document.getElementById('rpe-all-body');
    const secs=[...b.querySelectorAll('.rpe-sec-h')].map(e=>e.innerText.replace(/\s+/g,' ').trim());
    const un=b.querySelector('.rpe-unused'),op=[...b.querySelectorAll('.rpe-open-b')].map(e=>e.innerText.replace(/\s+/g,' ').trim());
    return {secs,un:un?un.innerText.replace(/\s+/g,' ').trim():'',op};},s.si);
  ok(det.secs.includes('Noch offen 12')&&det.secs.includes('Nicht eingesetzt 3'),'B: Einzelansicht: '+det.secs.join(' | '));
  ok(UN.every(i=>det.un.includes(disp[i]))&&/laut Spielbericht nicht auf dem Platz\. Wird nicht gefragt\./.test(det.un)&&UN.every(i=>!det.op.some(t=>t.startsWith(disp[i]))),'B: „'+det.un+'“, nicht unter „Noch offen“');
  await p.evaluate(()=>{try{closeM('moRpeAll');}catch(e){}});

  // ── C: one of the three had already answered: he is not counted ──
  await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');const q=D.players[13];if(!Array.isArray(q.rpe))q.rpe=[];q.rpe[si]=3;
    const u=D.players[0];if(!Array.isArray(u.rpe))u.rpe=[];u.rpe[si]=7;saveG();});
  s=await p.evaluate(G0);
  ok(s.rated.length===1&&s.rated[0]===disp[0]&&s.open.length===11&&s.unused.length===3,'C: bewertet zählt nur, wer gespielt hat: 1 von 12 ('+s.rated.join(',')+'), nicht eingesetzt 3');
  const load=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');return [rpeLoad(D.sessions[si],D.players[13],si),rpeLoad(D.sessions[si],D.players[0],si)];});
  ok(load[0]===0&&load[1]===630,'C: seine Belastung ist 0, die des Stammspielers 7 × 90 = '+load[1]);

  // ── D: minutes typed in by a trainer decide ──
  await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');
    const a=D.players[14];if(!Array.isArray(a.rpeMin))a.rpeMin=[];a.rpeMin[si]=20;      // was on after all
    const z=D.players[1];if(!Array.isArray(z.rpeMin))z.rpeMin=[];z.rpeMin[si]=0;saveG();});   // a starter set to 0
  s=await p.evaluate(G0);
  ok(s.asked.includes(names[14])&&!s.asked.includes(names[1])&&s.unused.includes(disp[1])&&!s.unused.includes(disp[14]),'D: 20 Minuten eingetragen → gefragt; 0 Minuten eingetragen → nicht gefragt');
  await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');delete D.players[14].rpeMin[si];delete D.players[1].rpeMin[si];saveG();});

  // ── E: "Im Blick" counts those who can still answer ──
  const fl=await p.evaluate(()=>{document.getElementById('homeOverlay').style.display='';window._hxFlagsAll=true;hxRender();
    const f=(window._hxFlagsList||[]).map(x=>(x.who||'')+' · '+(x.what||'')).find(t=>/Belastung/.test(t))||'';return f.replace(/\s+/g,' ');});
  ok(/^11 Spieler/.test(fl),'E: Im Blick „'+fl.slice(0,70)+'“ (11 offen, nicht 14)');

  // ── F: a training, and a match of another day, are untouched ──
  const tr=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='Fr 06.11'),s=D.sessions[si];
    return {un:D.players.filter(p=>_rpeNotUsed(s,p,si)).length,g:(_rpeSessGroups(D,s,si,UI.currentSeason).unused||[]).length};});
  ok(tr.un===0&&tr.g===0,'F: beim Training ist niemand „nicht eingesetzt“');

  // ── F2: "Meine Karte": the match he was not asked about does not count against him ──
  await p.clock.setSystemTime(new Date(2026,10,10,9,0));          // Tuesday: the rating of Sunday is closed
  const card=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11'),se=UI.currentSeason;
    D.players.forEach((q,i)=>{q.s[si]=1;if(!Array.isArray(q.rpe))q.rpe=[];q.rpe[si]=i<6?6:null;});   // six of the twelve who played have rated
    const fn=typeof cardData==='function';if(!fn)return {fn};
    const bench=cardData(D.players[13],D,se).rq,used=cardData(D.players[8],D,se).rq;
    const r=D.sessions[si].rep;D.sessions[si].rep=null;const benchNoRep=cardData(D.players[13],D,se).rq,usedNoRep=cardData(D.players[8],D,se).rq;D.sessions[si].rep=r;
    return {fn,bench,used,benchNoRep,usedNoRep};});
  ok(card.fn&&card.benchNoRep===card.bench+1&&card.used===card.usedNoRep,'F2: Meine Karte: beim Bankspieler zählt das Spiel nicht als „nicht bewertet“ ('+card.bench+' statt '+card.benchNoRep+' gefragte Termine), beim Stammspieler ohne Bewertung weiter ('+card.used+')');
  await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');D.players.forEach(q=>{q.s[si]=4;q.rpe[si]=null;});});
  await p.clock.setSystemTime(AFTER);

  // ── G: the slices: only his own "not asked", nothing of the report ──
  const sl=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');
    const r=_pvBuildSync('U19','2026/27');const of=i=>r.people.find(x=>x.pi===i);
    const sh=JSON.stringify(r.shared),a=JSON.stringify(of(13).obj),u=JSON.stringify(of(0).obj);
    return {si,no:of(13).obj.me&&of(13).obj.me.rpeNo,noU:of(0).obj.me&&of(0).obj.me.rpeNo,
      shRep:/"st"\s*:\s*\[|"sub"\s*:\s*\[/.test(sh),shNo:/rpeNo/.test(sh),sess:Object.keys(r.shared.sessions[si]).join(','),
      objRep:/"st"\s*:\s*\[|"sub"\s*:\s*\[/.test(a)||/"st"\s*:\s*\[/.test(u),min:/rpeMin"\s*:\s*\[[^\]]*\d/.test(a)};});
  ok(Array.isArray(sl.no)&&sl.no.length===1&&sl.no[0]===sl.si&&sl.noU===undefined,'G: im Ausschnitt des Bankspielers nur „dieses Spiel nicht fragen“ ('+JSON.stringify(sl.no)+'), beim Stammspieler nichts');
  ok(!sl.shRep&&!sl.shNo&&!sl.objRep&&!/rep\b/.test(sl.sess),'G: kein Spielbericht, keine Minuten, nichts über andere in den Ausschnitten ('+sl.sess+')');
  ok(!errs.length,'keine Fehler '+errs.join(' | '));
  await c.close();

  // ── H: what the players see (from their slices, on their own device) ──
  const view=async(pi,rep)=>{
    const c2=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const q=await c2.newPage();const er=[];q.on('pageerror',e=>er.push(e.message));
    await q.clock.install({time:NOW});await q.goto('file://'+HTML);await q.waitForTimeout(600);
    await q.evaluate(`(${setupTrainer.toString()})({})`);await q.clock.setSystemTime(AFTER);
    await q.evaluate(async({pi,rep})=>{
      const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11'),s=D.sessions[si],N=D.players.map(p=>p.name);
      if(rep){s.rep={st:N.slice(0,11),sub:[{m:60,i:N[11],o:N[9]}],off:{},gf:2,ga:1};}
      const r=_pvBuildSync('U19','2026/27');const pp=r.people.find(x=>x.pi===pi);
      const P=JSON.parse(JSON.stringify(Object.assign({},pp.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'})));
      window._hubMode=true;window._hubAction=null;_pvAdopt({pk:'p'.repeat(64),t:Date.now(),P,T:JSON.parse(JSON.stringify(r.shared)),mvp:{},inbox:{}},pp.tok);_pmEnterSlice(pp.tok);
      fbDb={ref:()=>({set:()=>Promise.resolve(),once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};
      window._hubAction=null;renderPlayerMode();
    },{pi,rep});
    await q.waitForTimeout(300);
    const t=await q.evaluate(()=>{const w=document.getElementById('playerModeWrap');const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');
      const me=D.players[_pmValidateIdx()],other=D.players.find(x=>x&&x.name&&x!==me);
      const can=mvpCanVote(me,D.sessions[si],si,UI.currentSeason);let voted=null;
      if(can){try{voted=mvpVote(si,(_pmRoster&&_pmRoster.elig&&_pmRoster.elig[si]||[]).find(n=>n!==me.name)||'');}catch(e){voted='ERR '+e.message;}}
      return {txt:w?w.innerText.replace(/\s+/g,' '):'',rep:!!(D.sessions[si]&&D.sessions[si].rep&&D.sessions[si].rep.st),can,voted,after:mvpVoted(me,D.sessions[si])};});
    await c2.close();return Object.assign(t,{er});
  };
  let v=await view(13,false);
  ok(/Belastung bewerten/.test(v.txt)&&!v.er.length,'H: Bankspieler, noch kein Spielbericht: er wird gefragt '+v.er.join('|'));
  v=await view(13,true);
  ok(!/Belastung bewerten/.test(v.txt)&&!v.rep&&!v.er.length,'H: Bankspieler, Spielbericht ausgefüllt: keine Frage nach der Belastung (auf seinem Gerät liegt kein Spielbericht) '+v.er.join('|'));
  ok(/Spieler des Spiels wählen/.test(v.txt)&&v.can&&v.voted!==false&&!/^ERR/.test(String(v.voted))&&v.after,'H: er kann den Spieler des Spiels wählen, ohne Bewertung (gewählt: '+v.voted+')');
  v=await view(11,true);
  ok(/Belastung bewerten/.test(v.txt)&&!v.rep,'H: der Eingewechselte wird gefragt');
  v=await view(0,true);
  ok(/Belastung bewerten/.test(v.txt)&&!v.rep,'H: der Stammspieler wird gefragt');
  ok(!v.can,'H: der Stammspieler wählt weiter erst nach seiner Bewertung');
  await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
