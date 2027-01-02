// 1.2.181 (Artem 24.12.: «A хороший выбор», 28.12.: «Давай» — step 2 of
// claude/anderer-verein.md): the rules of the U19 stood in the code for every
// team. Now they are settings of the team (Einstellungen → Mannschaft):
//  • Altersklasse (from the team's name, or chosen): the length of a new match
//    and, for juniors, the minimum suspensions after a red card (JSpO § 30, § 28)
//  • places on the bank, Meisterschaft and Testspiel
//  • the Trainingsregel; off for a new team
// For the U19 nothing changes: A checks the values of 1.2.180 one by one.
// node tools/tests/t_regeln181.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
  const open=async(vp,opt)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin'});const p=await c.newPage();
    await c.route(/^https?:/,r=>r.abort());   // nothing of this may reach a real server
    p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
    await p.evaluate(`(${setupTrainer.toString()})(${J(opt||{})})`);return {c,p};};
  const has=async p=>p.evaluate(()=>typeof ageClass==='function'&&typeof matchMin==='function'&&typeof benchMax==='function'&&typeof discOn==='function');
  let {c,p}=await open({width:1536,height:864});
  if(!await has(p)){ok(false,'Altersklasse, Spieldauer, Bank und Trainingsregel sind Einstellungen der Mannschaft');await b.close();console.log('1 failed');process.exit(1);}

  // ── A: the U19 without any new setting — as in 1.2.180 ──
  const A=await p.evaluate(()=>{const D=cd(),S=D.sessions,P=D.players,se=UI.currentSeason,o={};
    const M=S.map((s,i)=>i).filter(i=>S[i].type==='match');
    o.v=[ageClass(),matchMin(),benchMax('m'),benchMax('t'),discOn()];
    lpState.matchKind='meisterschaft';o.max=[lpMaxSubs()];lpState.matchKind='test';o.max.push(lpMaxSubs());lpState.matchKind='meisterschaft';
    // the red card: weeks (or months) per reason, second to fourth red + 2, 4, 6 weeks
    o.red={};const p=P[5];
    Object.keys(JSPO_RED).forEach(code=>{o.red[code]=[1,2,3,4].map(n=>{p.cards=[];for(let k=0;k<n;k++)p.cards[M[k]]='r';const si=M[n-1];S[si].rep={st:[],why:{[p.name]:code}};
      const r=sbRedInfo(p,si,D,se);delete S[si].rep;p.cards=[];return [r.base,r.add];});});
    // the Trainingsregel, counted here once more
    o.hits=0;o.wrong=0;
    M.forEach(m=>{const k=dispToSortKey(S[m].date),d=new Date(+String(k).slice(0,4),+String(k).slice(4,6)-1,+String(k).slice(6,8));d.setDate(d.getDate()-6);const mon=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
      P.forEach((q,pi)=>{let u=0,x=0;S.forEach((s,i)=>{if(s.type==='match')return;const t=dispToSortKey(s.date);if(t<mon||t>k)return;if(q.s[i]===0)u++;if(q.s[i]===2)x++;});
        const w=u>0||x>1,g=!!lpDisciplineState(pi,m);if(w)o.hits++;if(w!==g)o.wrong++;});});
    o.rules=G.db['U19__rules'];return o;});
  ok(J(A.v)===J(['a',90,7,10,true])&&J(A.max)==='[7,10]','A: U19 = A-Jugend am Namen erkannt, 90 Min., Bank 7 und 10, Trainingsregel an '+J(A.v));
  const WANT={hand:1,foul:2,roh:4,unsp:4,verl:1,bel1:2,bel2:4,tg:4,krit:2,bsr:4,dsr:'3m',tsr:'3m',sonst:2};
  ok(Object.keys(WANT).every(k=>J(A.red[k])===J([0,2,4,6].map(a=>[WANT[k],a])))&&Object.keys(A.red).length===13,'A: Mindestsperren wie bisher: 13 Gründe, 1. bis 4. Rote Karte (+0, 2, 4, 6 Wochen)');
  ok(A.hits>=10&&A.wrong===0,'A: Trainingsregel wie bisher ('+A.hits+' Treffer in allen Spielen, 0 Abweichungen)');
  ok(['ak','dur','bank','disc'].every(k=>!(k in A.rules))&&A.rules.abs.m==='anruf','A: von selbst wird nichts in die Regeln geschrieben');
  const A2=await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),o={},S=cd().sessions;
    openM('moMatch');await wait(100);o.inp=document.getElementById('newMatchDur').value;document.getElementById('newMatchDur').value='70';closeM('moMatch');openM('moMatch');await wait(60);o.again=document.getElementById('newMatchDur').value;
    document.getElementById('newMatchDur').value='';document.getElementById('newMatchDate').value='2026-11-29';document.getElementById('newMatchLabel').value='Gegner X';addMatch();o.add=S.find(s=>s.label==='Gegner X').duration;
    openGenSch();await wait(60);document.getElementById('genS').value='2026-12-01';document.getElementById('genE').value='2026-12-31';doGen();
    const g=S.filter(s=>dispToSortKey(s.date)>20261130);o.gm=g.filter(s=>s.type==='match').map(s=>'duration' in s);o.gt=g.filter(s=>s.type==='training').map(s=>s.duration);return o;});
  ok(A2.inp==='90'&&A2.add===90,'A: neues Spiel: 90 vorgeschlagen, leeres Feld = 90');
  ok(A2.again==='70','A: eine fürs letzte Spiel eingetippte Dauer bleibt stehen, wie Uhrzeit und Ort');
  ok(A2.gm.length>=3&&A2.gm.every(x=>!x)&&A2.gt.length>5&&A2.gt.every(x=>x===90),'A: Trainingsplan generieren: Spiele ohne eigene Dauer (= 90), Trainings 90, wie bisher');

  // ── B: which class a name means ──
  const B=await p.evaluate(()=>Object.fromEntries(['U19','U 18','U17 II','U-16','BVB U15','U14','U13','U12','U11','U10','U9','U8','U7','U6','U23','U21','U20','A-Junioren','B-Juniorinnen','C-Jugend','D1','E 2','F-Jugend','G-Junioren','B1-Junioren','Bambini','Herren','1. Herren','Frauen','Alte Herren','1. Mannschaft','Mädchen','Blau','Club 19',''].map(n=>[n,_akGuess(n)])));
  const BW={'U19':'a','U 18':'a','U17 II':'b','U-16':'b','BVB U15':'c','U14':'c','U13':'d','U12':'d','U11':'e','U10':'e','U9':'f','U8':'f','U7':'g','U6':'g','U23':'h','U21':'h','U20':'h','A-Junioren':'a','B-Juniorinnen':'b','C-Jugend':'c','D1':'d','E 2':'e','F-Jugend':'f','G-Junioren':'g','B1-Junioren':'b','Bambini':'g','Herren':'h','1. Herren':'h','Frauen':'h','Alte Herren':'h','1. Mannschaft':'','Mädchen':'','Blau':'','Club 19':'','':''};
  const bad=Object.keys(BW).filter(k=>B[k]!==BW[k]);
  ok(!bad.length,'B: Altersklasse aus dem Namen: '+Object.keys(BW).length+' Beispiele'+(bad.length?' – falsch: '+bad.map(k=>k+'='+B[k]).join(', '):''));

  // ── C: the settings card ──
  const card=()=>p.evaluate(()=>{const q=document.getElementById('akBox'),s=document.getElementById('ak-sel');return {txt:q.innerText.replace(/\s+/g,' ').trim(),sel:s.value,opt:[...s.options].map(o=>o.textContent),v:['ak-dur','ak-bm','ak-bt'].map(i=>document.getElementById(i).value),
    order:[...document.querySelectorAll('#moSettings .set-sec[data-sec="team"] > .ay-box')].map(e=>e.id)};});
  await p.evaluate(()=>{hxGo('settings');settingsShow('team');});await p.waitForTimeout(300);
  let C=await card();
  ok(C.sel==='a'&&C.opt.length===8&&C.opt[0]==='Herren / Frauen'&&J(C.v)===J(['90','7','10'])&&C.order[0]==='akBox','C: Karte „Altersklasse und Spiele“ zuerst: '+C.opt[1]+', '+C.v.join(' / '));
  ok(/am Namen der Mannschaft erkannt/i.test(C.txt)&&/Spieldauer neuer Spiele und bei Junioren die Mindestsperren nach Rot/.test(C.txt),'C: woher die Klasse kommt und wofür sie zählt');
  const al=await p.evaluate(()=>['ak-sel','ak-dur','ak-bm','ak-bt','meet-h','cr-y','st-probe'].map(id=>{const e=document.getElementById(id).getBoundingClientRect(),q=document.getElementById(id).closest('.setting-row'),r=q.getBoundingClientRect(),c=getComputedStyle(q);return Math.abs(e.top+e.height/2-(r.top+parseFloat(c.paddingTop)+r.bottom-parseFloat(c.paddingBottom))/2);}));
  ok(al.every(x=>x<=1),'C: Felder in der Mitte ihrer Zeile (vorher 5 px zu hoch): '+al.map(x=>x.toFixed(1)).join(', '));

  // ── D: another class — the length, matches still to come only when agreed ──
  const mt=()=>p.evaluate(()=>{const se=UI.currentSeason,S=cd().sessions.filter(s=>s.type==='match');return {past:S.filter(s=>sessTookPlace(s,se)).map(s=>s.duration||0),fut:S.filter(s=>!sessTookPlace(s,se)).map(s=>s.duration||0)};});
  await p.evaluate(()=>{const S=cd().sessions,x=S.find(s=>s.label==='Gegner X');x.duration=60;saveG();window.__dl.length=0;window.confirm=m=>{window.__dl.push(String(m));return false;};});
  const m0=await mt();
  await p.selectOption('#ak-sel','b');await p.waitForTimeout(150);
  let D=await p.evaluate(()=>({dl:window.__dl.slice(),min:matchMin(),k:ageClass(),r:G.db['U19__rules'],au:G.auditLog[G.auditLog.length-1]}));
  const n0=m0.fut.filter(x=>x===0||x===90).length;
  ok(D.dl.length===1&&D.dl[0].startsWith(n0+' künftige Spiele stehen noch auf 90 Minuten.')&&/Auch auf 80 Minuten ändern\?/.test(D.dl[0]),'D: B-Jugend gewählt → Rückfrage „'+(D.dl[0]||'').replace(/\n+/g,' ')+'“');
  ok(D.min===80&&D.k==='b'&&D.r.ak==='b'&&!('dur' in D.r)&&J(await mt())===J(m0),'D: „Abbrechen“: neue Spiele 80, die angelegten bleiben');
  ok(D.au.action==='Altersklasse'&&D.au.details==='B-Jugend (U17, U16)','D: im Verlauf: '+D.au.action+' – '+D.au.details);
  await p.evaluate(()=>{window.confirm=m=>{window.__dl.push(String(m));return true;};window.__dl.length=0;});
  await p.selectOption('#ak-sel','a');await p.waitForTimeout(100);   // nothing stands at 80: no question
  ok((await p.evaluate(()=>window.__dl.length))===0&&J(await mt())===J(m0),'D: zurück auf A: kein Spiel steht auf 80, also keine Rückfrage');
  await p.selectOption('#ak-sel','c');await p.waitForTimeout(150);
  const m1=await mt();
  ok(m1.fut.filter(x=>x===70).length===n0&&m1.fut.filter(x=>x===60).length===1&&J(m1.past)===J(m0.past),'D: C-Jugend, „OK“: '+n0+' künftige auf 70, das Spiel mit eigener Dauer (60) und gespielte bleiben');
  ok(/C-Jugend \(U15, U14\) · \d+ Spiele auf 70 Min\./.test(await p.evaluate(()=>G.auditLog[G.auditLog.length-1].details)),'D: im Verlauf steht, wie viele Spiele geändert wurden');
  await p.evaluate(()=>undo());await p.waitForTimeout(150);
  ok(J(await mt())===J(m0)&&(await p.evaluate(()=>ageClass()))==='a','D: Rückgängig nimmt Klasse und Spiele zurück');

  // ── E: an own length, the bank ──
  await p.evaluate(()=>{window.confirm=()=>false;_setFill();});
  const setNum=async(id,v)=>{await p.fill('#'+id,String(v));await p.evaluate(i=>document.getElementById(i).dispatchEvent(new Event('change',{bubbles:true})),id);await p.waitForTimeout(120);};
  await setNum('ak-dur',85);
  let E=await p.evaluate(()=>({m:matchMin(),d:G.db['U19__rules'].dur}));
  ok(E.m===85&&E.d===85,'E: eigene Spieldauer 85');
  await p.selectOption('#ak-sel','d');await p.waitForTimeout(120);
  ok((await p.evaluate(()=>matchMin()))===85,'E: eine eigene Dauer bleibt, auch wenn die Klasse wechselt');
  await setNum('ak-dur',60);
  ok(await p.evaluate(()=>matchMin()===60&&!('dur' in G.db['U19__rules'])),'E: zurück auf den Wert der Klasse: folgt ihr wieder');
  await p.evaluate(()=>{window.__dl.length=0;});
  await setNum('ak-dur',5);
  ok(await p.evaluate(()=>/zwischen 15 und 240/.test(window.__dl[0]||'')&&matchMin()===60&&document.getElementById('ak-dur').value==='60'),'E: 5 Minuten: abgelehnt, Feld wieder 60');
  await setNum('ak-bm',5);await setNum('ak-bt',12);
  E=await p.evaluate(()=>({b:G.db['U19__rules'].bank,m:benchMax('m'),t:benchMax('t')}));
  ok(J(E.b)===J({m:5,t:12})&&E.m===5&&E.t===12,'E: Bank 5 und 12');
  await p.evaluate(()=>{window.__dl.length=0;});await setNum('ak-bm',40);
  ok(await p.evaluate(()=>/zwischen 1 und 15/.test(window.__dl[0]||'')&&benchMax('m')===5),'E: 40 Plätze: abgelehnt');
  const P1=await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),o={},D=cd(),nx=D.sessions.findIndex(s=>s.date==='So 08.11');
    for(let i=0;i<9;i++)D.players.push({nr:30+i,name:'Bank Spieler'+i,pos:'8er',pos2:'',joinDate:'2026-07-01',s:D.sessions.map((s,k)=>k<nx?1:4),ay:[]});
    document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id));
    openLineupPlanner(nx);KB.si=nx;lpState.slots={};lpState.subs=[];lpSetMatchKind('meisterschaft');lpRender();await wait(200);
    kbLineup();await wait(200);
    o.t=[...document.querySelectorAll('#lp-kind-ms,#lp-kind-test')].map(e=>e.title+'|'+e.querySelector('.lk-n').textContent.trim());
    o.m=[lpState.subs.length,document.querySelectorAll('#lp-subs-circles .lp-seat').length,document.querySelector('.lp-bank-h').textContent];
    lpSetMatchKind('test');await wait(100);o.k=[lpState.subs.length,document.querySelectorAll('#lp-subs-circles .lp-seat').length];
    lpState.subs=[12,13,14,15,16,17,18,19,20,21,22,23];lpRender();o.f=document.querySelectorAll('#lp-subs-circles .lp-seat.filled').length;
    lpSetMatchKind('meisterschaft');await wait(100);o.c=[lpState.subs.length,document.querySelectorAll('#lp-subs-circles .lp-seat').length];
    // a line-up saved when there were more places
    lpState.subs=[14,15,16,17,18,19,20];lpRender();o.over=[document.querySelectorAll('#lp-subs-circles .lp-seat.filled').length,document.querySelectorAll('#lp-subs-circles .lp-seat').length];
    lpState.subs=[];lpState.slots={};return o;});
  ok(J(P1.t)===J(['Meisterschaftsspiel: 5 Bankplätze|· 5','Testspiel: 12 Bankplätze|· 12']),'E: Schalter im Spieltag: '+P1.t.join(' / '));
  ok(P1.m[0]===5&&P1.m[1]===5&&/5 \/ 5/.test(P1.m[2]),'E: Meisterschaft: 5 Plätze, Vorschlag füllt 5');
  ok(P1.k[1]===12&&P1.f===12&&P1.c[0]===5&&P1.c[1]===5,'E: Testspiel: 12 Plätze, zurück zur Meisterschaft: 5, die übrigen sind wieder frei '+J([P1.k,P1.f,P1.c]));
  ok(P1.over[0]===7&&P1.over[1]===7,'E: eine früher mit 7 gespeicherte Bank zeigt alle 7, keiner verschwindet');
  await p.evaluate(()=>{cd().players.splice(15);document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));hxGo('settings');settingsShow('team');_setFill();});await p.waitForTimeout(200);
  await setNum('ak-bm',7);await setNum('ak-bt',10);
  ok(await p.evaluate(()=>!('bank' in G.db['U19__rules'])),'E: wieder 7 und 10: keine eigene Einstellung mehr');

  // ── F: red card by class ──
  const red=k=>p.evaluate(async k=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));if(k)G.db['U19__rules'].ak=k;const D=cd(),S=D.sessions,P=D.players,se=UI.currentSeason;
    const M=S.map((s,i)=>i).filter(i=>S[i].type==='match'),si=S.findIndex(s=>s.date==='So 25.10'),p=P[5];p.cards=[];p.cards[si]='r';p.cards[M[1]]='r';S[si].rep={st:P.slice(0,11).map(q=>q.name),why:{[p.name]:'tg'}};
    const r=sbRedInfo(p,si,D,se);sbOpen(si);await wait(200);const ban=document.querySelector('.sb-ban');
    const o={base:r.base,add:r.add,min:r.minEnd,why:r.why,sel:!!ban.querySelector('select'),opts:ban.querySelectorAll('option').length,txt:ban.querySelector('.sb-ban-t span').textContent,bis:ban.querySelector('input').value,
      out:M.filter(m=>sbBanAt(p,m,D,se)&&sbBanAt(p,m,D,se).si===si).map(m=>S[m].date)};
    document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id));try{sbClose();}catch(e){}p.cards=[];delete S[si].rep;return o;},k);
  const Fa=await red('a'),Fd=await red('d'),Fh=await red('h');
  ok(Fa.base===4&&Fa.add===2&&Fa.opts===14&&/Mindestsperre 4 Wochen \+ 2 Wochen \(2\. Rote Karte der Saison\) \(JSpO §§ 30, 28\)/.test(Fa.txt)&&Fa.bis==='2026-12-06','F: A-Jugend, Tätlichkeit, 2. Rote: 4 + 2 Wochen, bis 06.12.');
  ok(Fd.base===2&&Fd.add===2&&Fd.opts===14&&Fd.bis==='2026-11-22','F: D-Jugend: 2 + 2 Wochen, bis 22.11.');
  ok(Fh.base===null&&Fh.add===0&&Fh.min===null&&!Fh.sel&&!/JSpO|Mindestsperre/.test(Fh.txt)&&/vorläufig 2 Wochen, höchstens 2 Spiele/.test(Fh.txt)&&Fh.bis==='2026-11-08'&&J(Fh.out)===J(['So 01.11','So 08.11']),'F: Herren: keine Junioren-Tabelle, nur die Einstellung „Rot“ (2 Wochen): „'+Fh.txt.slice(0,60)+'…“');
  const Fn=await p.evaluate(()=>{hxGo('settings');settingsShow('team');_setFill();const h=document.querySelector('#cardBox .ay-note').textContent;G.db['U19__rules'].ak='a';cardRulesRender();return [h,document.querySelector('#cardBox .ay-note').textContent];});
  ok(/Bei Herren und Frauen gelten andere/.test(Fn[0])&&!/Herren/.test(Fn[1]),'F: Hinweis bei „Karten und Sperren“ nur, wenn die Regeln der Junioren nicht passen');

  // ── G: the Trainingsregel off and on ──
  const look=()=>p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),D=cd(),S=D.sessions,nx=S.findIndex(s=>s.date==='So 08.11'),o={};
    D.players[3].s[S.findIndex(s=>s.date==='Fr 06.11')]=0;   // Max: missed the training of the week
    const sw=document.getElementById('disc-on');o.sw=sw.checked;o.txt=sw.closest('.setting-row').querySelector('.setting-sub').textContent;
    document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));openLineupPlanner(nx);KB.si=nx;lpState.slots={};lpState.subs=[];kbLineup();await wait(250);
    o.state=!!lpDisciplineState(3,nx);o.badge=document.querySelectorAll('.lp-disc-badge').length;o.bar=document.getElementById('lp-disc-bar').textContent;o.mark=document.querySelectorAll('.lp-tk-rule,.lp-rule-dot').length;o.why=_nkTitle(3,nx);
    lpState.slots={};lpState.subs=[];document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));hxGo('settings');settingsShow('team');_setFill();return o;});
  let g=await look();
  ok(g.sw&&/1× unentschuldigt oder 2× entschuldigt/.test(g.txt)&&/Die Spieler sehen es nicht/.test(g.txt)&&g.state&&g.badge>=1&&/Trainingsregel/.test(g.bar)&&g.mark>=1&&/Trainingsregel/.test(g.why),'G: an: Schalter erklärt die Regel, Max steht unter „Zu klären“, ist auf dem Feld und in der Liste markiert');
  await p.evaluate(()=>{const e=document.getElementById('disc-on');e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(150);
  g=await look();
  ok(!g.sw&&/^Aus: /.test(g.txt)&&!g.state&&!g.badge&&!g.bar&&!g.mark&&g.why==='Nicht im Kader – zählt weder für noch gegen ihn','G: aus: keine Zeile, keine Marke, kein Abzeichen, kein Grund bei „N“');
  ok(await p.evaluate(()=>{const a=G.auditLog[G.auditLog.length-1];return G.db['U19__rules'].disc===false&&a.action==='Trainingsregel'&&a.details==='aus';}),'G: gespeichert, im Verlauf „Trainingsregel aus“');
  await p.evaluate(()=>discSet(true));g=await look();
  ok(g.sw&&g.state&&g.badge>=1,'G: wieder an: alles wieder da');

  // ── H: nothing of it reaches the players ──
  const H=await p.evaluate(()=>{const r=_wtRules('U19');Object.assign(r,{ak:'b',dur:77,bank:{m:5,t:12},disc:false});const x=_pvBuildSync('U19',UI.currentSeason);const t=JSON.stringify(x.shared)+JSON.stringify(x.people.map(y=>y.obj));delete r.ak;delete r.dur;delete r.bank;delete r.disc;return {t:t.length,bad:/"(ak|dur|bank|disc)":/.test(t),r:/__rules/.test(t)};});
  ok(H.t>1000&&!H.bad,'H: in den Ausschnitten der Spieler steht keine der neuen Einstellungen');

  // ── I: new teams ──
  const I=await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    const add=n=>{document.getElementById('newTeam').value=n;addTeam();return JSON.stringify(G.db[n+'__rules']);};
    o.r15=add('U15');o.v15=[ageClass(),matchMin(),discOn(),benchMax('m')];
    openM('moMatch');await wait(60);o.inp=document.getElementById('newMatchDur').value;closeM('moMatch');
    document.querySelectorAll('#dowMa .dow-btn').forEach(b=>b.classList.toggle('sel-m',b.dataset.d==='6'));
    openGenSch();await wait(60);document.getElementById('genS').value='2026-12-01';document.getElementById('genE').value='2026-12-31';doGen();
    const S=cd().sessions;o.gm=S.filter(s=>s.type==='match').map(s=>s.duration);o.gt=[...new Set(S.filter(s=>s.type==='training').map(s=>s.duration))];
    _applySchedulePattern('U15','2027/28',G.db['U15__schedule']);o.nx=[...new Set(G.db['U15__2027/28'].sessions.filter(s=>s.type==='match').map(s=>s.duration))];
    o.r1=add('1. Mannschaft');o.v1=[ageClass(),matchMin(),_jspoCol()];_setFill();const s=document.getElementById('ak-sel');o.sel=[s.value,s.options[0].textContent,s.options.length];
    document.getElementById('adminNewTeam').value='Herren';addTeamAdmin();o.rh=JSON.stringify(G.db['Herren__rules']);o.vh=[ageClass(),matchMin(),_jspoCol()];
    UI.currentTeam='U19';o.u19=[ageClass(),matchMin(),discOn()];openM('moMatch');await wait(60);o.back=document.getElementById('newMatchDur').value;closeM('moMatch');return o;});
  ok(I.r15==='{"disc":false}'&&J(I.v15)===J(['c',70,false,7]),'I: neue Mannschaft „U15“: C-Jugend, 70 Min., Trainingsregel aus');
  ok(I.inp==='70'&&I.gm.length===4&&I.gm.every(x=>x===70)&&J(I.gt)==='[90]'&&J(I.nx)==='[70]','I: neues Spiel, Trainingsplan und nächste Saison: 70 Min., Trainings 90 ('+I.gm.length+' Spiele)');
  ok(J(I.v1)===J(['',90,0])&&J(I.sel)===J(['','bitte wählen',9]),'I: „1. Mannschaft“: Klasse nicht erkannt → „bitte wählen“, 90 Min., keine Junioren-Mindestsperren');
  ok(I.rh==='{"disc":false}'&&J(I.vh)===J(['h',90,0]),'I: „Herren“ über Verwaltung → Mannschaften: ebenso Trainingsregel aus, keine Junioren-Tabelle');
  ok(J(I.u19)===J(['a',90,true])&&I.back==='90','I: zurück bei der U19: 90 Min. im Fenster, Trainingsregel an');

  // ── J: who may only look ──
  const K=await p.evaluate(()=>{const cu=CU;G.trainers=[{name:'Kai',teams:['U19'],role:'Trainer'}];CU={name:'Kai',role:'trainer',teams:['U19'],loginAt:Date.now()};UI.currentTeam='U19';
    const r0=JSON.stringify(G.db['U19__rules']);_setFill();akSet('b');matchDurSet(80);benchSet('m',3);discSet(false);const o={same:JSON.stringify(G.db['U19__rules'])===r0,shown:!!document.getElementById('ak-sel'),inert:document.getElementById('akBox').inert,cards:document.getElementById('cardBox').inert};CU=cu;_setFill();return o;});
  ok(K.same&&K.shown&&K.inert&&K.cards,'J: Trainer ohne das Recht: sieht die Werte, ändern geht nicht');
  ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));
  await c.close();

  // ── K: with the server — saved, and the same on another device ──
  ({c,p}=await open({width:1366,height:657}));
  await p.evaluate(`(${installFake.toString()})()`);
  await p.evaluate(()=>{window.__g=JSON.parse(JSON.stringify(G));startPresence=()=>{};modifyBackups=()=>Promise.resolve();});
  await p.evaluate(`(${startSync.toString()})({server:window.__g,local:window.__g})`);await p.waitForTimeout(600);
  const srv=()=>p.evaluate(()=>{const g=fbDecode(__FB.get('fcf_data'));return g.db['U19__rules'];});
  const w0=await p.evaluate(()=>__FB.dataWrites().length);
  await p.evaluate(()=>{hxGo('settings');settingsShow('team');});await p.waitForTimeout(1500);
  ok((await p.evaluate(()=>__FB.dataWrites().length))===w0&&!('ak' in (await srv())),'K: Einstellungen öffnen schreibt nichts');
  await p.evaluate(()=>{window.confirm=()=>true;akSet('b');benchSet('m',5);discSet(false);matchDurSet(75);});await p.waitForTimeout(4000);
  let s=await srv();const fut=await p.evaluate(()=>{const g=fbDecode(__FB.get('fcf_data')),D=g.db['U19__2026/27'];return D.sessions.filter(x=>x.type==='match').map(x=>[x.date,x.duration||0]);});
  ok(s.ak==='b'&&s.dur===75&&s.bank&&s.bank.m===5&&s.disc===false&&s.autoYes.t===true,'K: auf dem Server: '+J(s));
  ok(fut.filter(x=>x[1]===75).length===3&&fut.filter(x=>x[1]===0).length===fut.length-3,'K: die drei künftigen Spiele stehen auch dort auf 75, die gespielten unverändert');
  await p.evaluate(()=>{const g=fbDecode(__FB.get('fcf_data'));g.db['U19__rules'].disc=true;g.db['U19__rules'].bank={m:9};delete g.db['U19__rules'].dur;__FB.remote('fcf_data',fbEncode(g));});await p.waitForTimeout(1500);
  ok(await p.evaluate(()=>discOn()===true&&benchMax('m')===9&&benchMax('t')===10&&matchMin()===80&&ageClass()==='b'),'K: Änderung von einem anderen Gerät kommt an');
  ok(!p.errs.length,'keine Fehler (Server) '+p.errs.join(' | '));
  await c.close();

  // ── L: phone, dark ──
  for(const night of [false,true]){
    ({c,p}=await open({width:360,height:740},{night}));
    await p.evaluate(()=>{hxGo('settings');settingsShow('team');});await p.waitForTimeout(400);
    const L=await p.evaluate(()=>{const q=document.getElementById('akBox'),R=q.getBoundingClientRect();const f=[...q.querySelectorAll('select,input,.setting-label,.setting-sub,.meet-min span,.ay-note')].map(e=>e.getBoundingClientRect());
      const cs=getComputedStyle(document.getElementById('ak-sel')),lum=c=>{const m=c.match(/[\d.]+/g).map(Number);return (m[0]*299+m[1]*587+m[2]*114)/1000;};
      return {in:f.every(r=>r.left>=R.left-1&&r.right<=R.right+1),doc:document.documentElement.scrollWidth<=innerWidth,tap:[...q.querySelectorAll('select,input')].every(e=>e.getBoundingClientRect().height>=32),dl:Math.abs(lum(cs.color)-lum(cs.backgroundColor))};});
    ok(L.in&&L.doc&&L.tap&&L.dl>120,'L: 360 px'+(night?' Nacht':'')+': alles in der Karte, Felder groß genug, Kontrast '+Math.round(L.dl));
    ok(!p.errs.length,'keine Fehler (360'+(night?' Nacht':'')+') '+p.errs.join(' | '));
    await c.close();
  }
  await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
