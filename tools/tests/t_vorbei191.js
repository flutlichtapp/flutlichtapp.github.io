// Spieler (1.2.191): ein Termin, der läuft oder vorbei ist, fragt nicht mehr nach der Zusage; „Diese
// Woche“ zählt nur Eingetragenes (offen und „nicht im Kader“ nicht); Testspiel steht dabei.
// node tools/tests/t_vorbei191.js [index.html]
const {chromium}=require('playwright');const {setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 const open=async(when,prep)=>{const c=await b.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:new Date(when)});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
  if(prep)await p.evaluate(prep);
  await p.evaluate(()=>{const r=_pvBuildSync('U19','2026/27');const pp=r.people.find(x=>x.pi===2);window.__pv=JSON.stringify([r.shared,pp.obj]);const P=JSON.parse(JSON.stringify(Object.assign({},pp.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'})));
   window._hubMode=true;window._hubAction='week';_pvAdopt({pk:'p'.repeat(64),t:Date.now(),P,T:JSON.parse(JSON.stringify(r.shared)),mvp:{},inbox:{}},pp.tok);_pmEnterSlice(pp.tok);
   fbDb={ref:()=>({set:()=>Promise.resolve(),once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};
   // the rating comes first after a training: answered, so that the week is on the screen
   const D=cd(),q=D.players[CU.playerIdx];q.rpe=D.sessions.map(()=>5);window._hubAction='week';renderPlayerMode();});await p.waitForTimeout(300);
  p.card=d=>p.evaluate(d=>{const i=cd().sessions.findIndex(s=>s.date===d),e=document.querySelector('.pm-card[data-si="'+i+'"]');if(!e)return null;const v=[...e.querySelectorAll('.pm-btn')].filter(x=>x.getClientRects().length).length;return {btn:v,txt:e.innerText.replace(/\s+/g,' ').trim(),off:e.classList.contains('pm-over')};},d);
  p.hub=d=>p.evaluate(d=>{window._hubAction=null;renderPlayerMode();const n=String(+d.match(/(\d+)\./)[1]);return [...document.querySelectorAll('.fl-ev')].filter(e=>e.querySelector('.fl-day b').textContent===n).map(e=>e.innerText.replace(/\s+/g,' ').trim())[0]||'';},d);return p;};
 // Tue 10.11., training 18:30–20:00
 let p=await open('2026-11-10T17:00:00+01:00');let c=await p.card('Di 10.11');ok(c&&c.btn===2&&!/Vorbei|begonnen/.test(c.txt),'vor dem Training: zwei Knöpfe wie bisher');ok(/eingeplant/.test(await p.hub('Di 10.11')),'… in der Übersicht „eingeplant“');await p.context().close();
 p=await open('2026-11-10T19:00:00+01:00');c=await p.card('Di 10.11');ok(c&&c.btn===0&&/Hat schon begonnen/.test(c.txt)&&!/Anruf/.test(c.txt),'läuft: keine Knöpfe, „Hat schon begonnen“ ('+(c&&c.txt)+')');
 const n=await p.card('Fr 13.11');ok(n&&n.btn===2,'… der nächste Termin bleibt zu beantworten');await p.context().close();
 p=await open('2026-11-10T20:30:00+01:00',()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 10.11');D.players[2].s[i]=4;D.players[2].ay[i]=1;});c=await p.card('Di 10.11');ok(c&&c.btn===0&&/Vorbei/.test(c.txt)&&c.off,'danach: „Vorbei“');ok(/vorbei/.test(await p.hub('Di 10.11')),'… in der Übersicht auch: '+await p.hub('Di 10.11'));await p.context().close();
 // he had said no / is excused / was there
 p=await open('2026-11-10T20:30:00+01:00',()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 10.11');D.players[2].s[i]=0;D.players[2].ay[i]=0;});c=await p.card('Di 10.11');ok(c&&c.btn===0&&/Abgesagt/.test(c.txt)&&!/anrufen|Anruf|Vorbei/.test(c.txt),'abgesagt: steht da, ohne Aufforderung anzurufen ('+(c&&c.txt)+')');await p.context().close();
 p=await open('2026-11-10T20:30:00+01:00',()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 10.11');D.players[2].s[i]=1;});c=await p.card('Di 10.11');ok(c&&c.btn===0&&/anwesend eingetragen/.test(c.txt),'eingetragen: „Vom Trainer als anwesend eingetragen“');await p.context().close();
 // ── this week's count: Tue and Fri there, Sunday: open, then not in the squad, then missed ──
 for(const [v,exp,full,txt] of [[4,'2/2 100',true,'offen'],[5,'2/2 100',true,'nicht im Kader'],[0,'2/3 67',false,'gefehlt'],[2,'2/3 67',false,'entschuldigt'],[1,'3/3 100',true,'dabei']]){
  p=await open('2026-11-15T17:00:00+01:00',`(()=>{const D=cd(),at=d=>D.sessions.findIndex(s=>s.date===d);D.players.forEach(q=>{q.s[at('Di 10.11')]=1;q.s[at('Fr 13.11')]=1;q.s[at('So 15.11')]=1;});D.players[2].s[at('So 15.11')]=${v};})()`);
  const w=await p.evaluate(()=>{const [sh,me]=JSON.parse(window.__pv),K='20261109',a=me.stats[K].players[0],b=me.rep[K].players[0],f=x=>x.wPresent+'/'+x.wTotal+' '+x.wPct;return {p:f(a),q:f(b),full:(sh.rep&&sh.rep[K]&&sh.rep[K].full)||null};});
  ok(w.p===exp&&w.q===exp&&!!w.full&&w.full.some(n=>/Tom/.test(n))===full,'Sonntag '+txt+': „Diese Woche“ '+w.p+' %, „Immer dabei“: '+(w.full&&w.full.some(n=>/Tom/.test(n))?'ja':'nein'));await p.context().close();}
 // ── friendly ──
 p=await open('2026-11-10T10:00:00+01:00',()=>{cd().sessions.find(s=>s.date==='So 15.11').mk='test';});c=await p.card('So 15.11');ok(c&&/Testspiel/.test(c.txt)&&!/Testspiel/.test((await p.card('Di 10.11')).txt),'Testspiel steht bei dem Spiel');ok(/Testspiel/.test(await p.hub('So 15.11')),'… und in der Übersicht');
 ok(!p.errs.length,'keine Fehler auf der Seite '+p.errs.join(' | '));await p.context().close();
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
