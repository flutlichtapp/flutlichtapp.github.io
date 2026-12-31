// „Testspiel“ steht am Spiel (1.2.188): beim Anlegen, unter „Bearbeiten“, mit dem Schalter in der
// Aufstellung – überall derselbe Wert; Bilanz getrennt; eine Sperre wird in Pflichtspielen
// abgesessen; ältere Spiele behalten den Wert aus ihrer Aufstellung; Spieler sehen nichts davon.
// node tools/tests/t_testspiel188.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:393,height:851},{width:1366,height:768}]){const ph=vp.width<500,tag=ph?'Handy':'PC';
  const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);
  await p.evaluate(`(${setupTrainer.toString()})({})`);const w=ms=>p.waitForTimeout(ms||250);
  const txt=s=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\s+/g,' ').trim():'';},s);
  const tap=async s=>{const l=p.locator(s).locator('visible=true').first();await l.scrollIntoViewIfNeeded();if(ph)await l.tap();else await l.click();await w();};
  const mk=d=>p.evaluate(d=>{const D=cd(),i=D.sessions.findIndex(s=>s.date===d);return [D.sessions[i]&&D.sessions[i].mk||null,_mkOf(i)];},d);
  // ── a new friendly ──
  await p.evaluate(()=>openM('moMatch'));await w();
  await p.fill('#newMatchDate','2026-11-11');await p.fill('#newMatchLabel','FC Probe');await tap('#mk-test');await tap('#moMatch .btn.bp');
  ok(J(await mk('Mi 11.11'))==='["test","test"]',tag+': neues Spiel als Testspiel angelegt');
  ok(await p.evaluate(()=>document.getElementById('mk-liga').classList.contains('sel')&&G.auditLog.some(a=>/FC Probe.*Testspiel/.test(a.details||''))),'… beim nächsten steht wieder Meisterschaft; im Protokoll');
  // ── the window and the planner say the same ──
  await p.evaluate(()=>{const D=cd();openSessFromMain(D.sessions.findIndex(s=>s.date==='Mi 11.11'));});await w(400);
  ok(/Testspiel · Heim|Testspiel · Auswärts/.test(await txt('#ss-meta')),'im Fenster des Spiels: '+await txt('#ss-meta'));
  await tap('#ss-edit-toggle');ok(await p.inputValue('#ss-e-mk')==='test','„Bearbeiten“: Art = Testspiel');
  await p.selectOption('#ss-e-mk','liga');await w();ok(J(await mk('Mi 11.11'))==='["liga","meisterschaft"]'&&!/Testspiel/.test(await txt('#ss-meta')),'… umgestellt auf Meisterschaft');
  await p.selectOption('#ss-e-mk','test');await w();
  await p.evaluate(()=>{closeM('moSession2');const D=cd();openLineupPlanner(D.sessions.findIndex(s=>s.date==='Mi 11.11'));});await w(700);
  ok(await p.evaluate(()=>lpState.matchKind==='test'&&document.getElementById('lp-kind-test').classList.contains('active')&&lpMaxSubs()===10),'Aufstellung: „Test · 10“ ist schon gewählt, obwohl noch nichts gespeichert ist');
  ok(/Testspiel/.test(await txt('#lp-context-info')),'… und steht im Kopf: '+await txt('#lp-context-info'));
  await p.evaluate(()=>lpSetMatchKind('meisterschaft'));await w();ok(J(await mk('Mi 11.11'))==='["liga","meisterschaft"]','… der Schalter dort stellt das Spiel um');
  await p.evaluate(()=>{lpSetMatchKind('test');});await w();await p.evaluate(()=>{try{undo();}catch(e){}});await w();ok((await mk('Mi 11.11'))[1]==='meisterschaft','… „Rückgängig“ nimmt es zurück');
  await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Mi 11.11');D.sessions[i].mk='test';D.sessions.find(s=>s.date==='So 08.11').mk='test';const lm=document.getElementById('moLineup');if(lm)lm.classList.remove('open');hxGo('home');render();homeRender();});await w(500);
  const hm=await p.evaluate(()=>[...document.querySelectorAll('.hx-meta')].map(e=>e.innerText.replace(/\s+/g,' ').trim()).filter(x=>/Testspiel/.test(x)));ok(hm.length>0,'die Übersicht nennt es: '+J(hm));
  await p.evaluate(()=>{cd().sessions.find(s=>s.date==='So 08.11').mk='liga';});
  // ── older matches: the kind from their line-up ──
  await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='So 01.11');G.matchLineups={};G.matchLineups[_mlKey('U19','2026/27',i)]={formation:'4-2-3-1',slots:{gk:0},subs:[],matchKind:'test',sessDate:'So 01.11'};});
  ok(J(await mk('So 01.11'))==='[null,"test"]'&&await p.evaluate(()=>_isTest(cd().sessions.find(s=>s.date==='So 01.11'))),'ein älteres Spiel: aus der Aufstellung');
  // ── the record ──
  const st=await p.evaluate(()=>{const D=cd(),M=D.sessions.filter(s=>s.type==='match'&&sessTookPlace(s));M.forEach((s,i)=>{s.rep={f:i%3===0?2:1,a:1,st:[],sub:[],ban:{},t:1,by:'x'};});openDashboard();const g=[...document.querySelectorAll('#db-content .sbi-r')].map(e=>e.innerText.replace(/\s+/g,' ').trim());return {n:M.length,g:g.filter(x=>/S–U–N/.test(x))};});
  ok(st.g.length===2&&/^Meisterschaft/.test(st.g[0])&&/^Testspiele \d–\d–\d/.test(st.g[1])&&st.g.map(x=>x.match(/(\d+)–(\d+)–(\d+)/).slice(1).reduce((a,n)=>a+ +n,0)).join()===(st.n-1)+',1','Bilanz: Meisterschaft und Testspiele getrennt: '+J(st));
  ok(await p.evaluate(()=>{G.matchLineups={};renderDashboard();const g=[...document.querySelectorAll('#db-content .sbi-r')].map(e=>e.innerText.trim());return g.some(x=>/^Bilanz/.test(x))&&!g.some(x=>/^Testspiele/.test(x));}),'… ohne Testspiel heißt die Zeile „Bilanz“ wie bisher');
  // ── suspensions: after a red on 01.11. (two weeks, at most two official matches) ──
  const ban=await p.evaluate(()=>{const D=cd(),q=D.players[1];q.cards=[];const at=d=>D.sessions.findIndex(s=>s.date===d);q.cards[at('So 01.11')]='r';const run=()=>['So 08.11','Mi 11.11','So 15.11','So 22.11'].map(d=>!!sbBanAt(q,at(d),D,'2026/27'));const a=run();
    D.sessions[at('Mi 11.11')].mk='liga';const l=run();D.sessions[at('Mi 11.11')].mk='test';
    G.db['U19__rules'].cards={y:0,gr:1,r:14};q.cards[at('So 01.11')]='gr';D.sessions[at('So 08.11')].mk='test';const g=run();D.sessions[at('So 08.11')].mk='liga';delete G.db['U19__rules'].cards;q.cards=[];return {a,l,g};});
  ok(J(ban.a)==='[true,true,true,false]','Rot: das Testspiel zählt nicht als eines der zwei Pflichtspiele '+J(ban.a));
  ok(J(ban.l)==='[true,true,false,false]','… wäre es ein Pflichtspiel, wäre die Sperre danach vorbei '+J(ban.l));
  ok(J(ban.g)==='[false,false,true,false]','Gelb-Rot mit einem Spiel Sperre: abgesessen im nächsten Pflichtspiel '+J(ban.g));
  // ── the players see the word at the match (1.2.191), nothing else ──
  const word=(await p.evaluate(()=>{const r=_pvBuildSync('U19','2026/27');return JSON.stringify([r.shared,r.people.map(x=>x.obj)]);})).match(/"mk":"[^"]*"/g)||[];
  ok(word.length>0&&word.every(x=>x==='"mk":"test"'),'in den Daten der Spieler steht nur „Testspiel“ am Spiel');
  ok(!errs.length,tag+': keine Fehler auf der Seite '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
