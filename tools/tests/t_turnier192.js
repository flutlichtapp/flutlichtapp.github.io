// Turnier als Art eines Spiels (1.2.192): eintragen, umstellen, Kader und Treffpunkt, die einzelnen Spiele mit
// Torschützen und der Platz; zählt nicht in Bilanz, Spielzeit, Sperren, Belastung und Abstimmung; nirgends steht
// „gegen <Turnier>“ oder „Anstoß“; Spieler sagen zu oder ab, sehen Spiele und Platz, nicht wer getroffen hat.
// node tools/tests/t_turnier192.js [index.html]
const {chromium}=require('playwright');const {open}=require('./winter.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const NAME='Hallencup Lindenau';
// in the page: the tournament of 3 January, 15 players available, 10 in the squad
const prep=o=>{const D=cd();insertSorted(D,{date:'So 03.01',month:moFromDisp('So 03.01'),type:'match',homeAway:'away',label:o.label==null?'Hallencup Lindenau':o.label,time:'10:00',duration:240,mk:'tur',location:'Sporthalle Lindenau',comments:[]});
  const si=D.sessions.findIndex(x=>x.mk==='tur');D.players.forEach((q,i)=>{q.s[si]=i<11?4:0;q.ay[si]=null;});
  if(!o.open)D.sessions[si].squad={p:D.players.slice(0,10).map(q=>q.name),out:[D.players[10].name],meet:'09:00',where:'Parkplatz am Sportplatz',t:Date.now()-864e5,by:'Ole Test'};
  if(o.tur)D.sessions[si].tur=JSON.parse(JSON.stringify(o.tur).replace(/P(\d+)/g,(m,i)=>D.players[+i].name));
  G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));render();return si;};
const RES={g:[{k:1,o:'TuS Lindenau II',f:2,a:1,sc:['P3','P3']},{k:2,o:'SV Westfeld',f:0,a:0},{k:3,o:'FC Schlossberg',f:0,a:2}],pl:3,of:8,t:1,by:'Ole Test'};
const player=(p,pi)=>p.evaluate(pi=>{const r=_pvBuildSync('U19','2026/27');window.__s=JSON.stringify([r.shared,r.people.map(x=>x.obj)]);const pp=r.people.find(x=>x.pi===pi);const P=JSON.parse(JSON.stringify(Object.assign({},pp.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'})));
  window._hubMode=true;window._hubAction=null;_pvAdopt({pk:'p'.repeat(64),t:Date.now(),P,T:JSON.parse(JSON.stringify(r.shared)),mvp:{},inbox:{}},pp.tok);_pmEnterSlice(pp.tok);
  fbDb={ref:()=>({set:()=>Promise.resolve(),once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};window._hubAction=null;renderPlayerMode();},pi);
const txt=(p,s)=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>e.innerText.replace(/\s+/g,' ').trim()).join(' | '),s);
// words that belong to a match against somebody
const wrong=t=>(t.match(/gegen (Hallencup|Turnier)[^|]{0,20}|Anstoß 10:00|Anpfiff|Heimspiel · Sporthalle|Auswärtsspiel · /g)||[]);
(async()=>{const b=await chromium.launch();
 for(const o of [{phone:true},{w:1366,h:768}]){const ph=!!o.phone,tag=ph?'Handy':'PC';
  const p=await open(b,'2027-01-01T17:00:00+01:00',o),w=ms=>p.waitForTimeout(ms||250),tap=async l=>{const x=typeof l==='string'?p.locator(l).locator('visible=true').first():l;await x.scrollIntoViewIfNeeded();if(ph)await x.tap();else await x.click();await w(120);};
  await p.evaluate(()=>{window.__dl=[];window.alert=m=>window.__dl.push(String(m));window.confirm=m=>{window.__dl.push(String(m));return true;};window.open=()=>null;});
  // ── entering ──
  await p.evaluate(()=>{openM('moMatch');});await w(400);const f0=await txt(p,'#moMatch h3, #moMatch label');
  await tap('#mk-tur');const f1=await txt(p,'#moMatch h3, #moMatch label'),v1=await p.evaluate(()=>[newMatchHA,document.getElementById('newMatchDur').value,document.getElementById('newMatchLabel').hasAttribute('list')]);
  ok(/Spiel hinzufügen/i.test(f0)&&/Gegner/i.test(f0)&&/Turnier hinzufügen/i.test(f1)&&/Name des Turniers/i.test(f1)&&!/Gegner/i.test(f1)&&J(v1)==='["away","240",false]',tag+': „Turnier“ gewählt: Name statt Gegner, auswärts, vier Stunden '+J(v1));
  await tap('#mk-test');ok(await txt(p,'#moMatch h3, #moMatch label')===f0&&J(await p.evaluate(()=>[newMatchHA,document.getElementById('newMatchDur').value,document.getElementById('newMatchLabel').hasAttribute('list')]))==='["home","90",true]','… und zurück: alles wie vorher');
  await tap('#mk-tur');await p.fill('#newMatchDate','2027-01-03');await p.fill('#newMatchTime','10:00');await p.fill('#newMatchLabel',NAME);await tap('#moMatch .btn.bp');await w(400);
  const s0=await p.evaluate(()=>{const s=cd().sessions.find(x=>x.mk==='tur');return s&&[s.date.replace(/ 0/,' '),s.type,s.label,s.time,s.duration,s.homeAway];});
  ok(J(s0)===J(['So 3.01','match',NAME,'10:00',240,'away']),'eingetragen: '+J(s0));
  ok(await p.evaluate(()=>G.auditLog.some(a=>a.action==='Turnier erstellt')&&newMatchMK==='liga'&&document.getElementById('newMatchH').textContent==='Spiel hinzufügen'),'… im Protokoll; das nächste ist wieder ein Spiel');
  const si=await p.evaluate(()=>cd().sessions.findIndex(x=>x.mk==='tur'));
  // ── the pages before it: right words, no line-up ──
  await p.evaluate(()=>{closeM('moMatch');hxGo('home');render();});await w(400);const home=await txt(p,'#hxHome');
  ok(/Turnier · übermorgen Hallencup Lindenau Beginn 10:00 Auswärts/.test(home)&&/Kader/.test(home)&&!/Aufstellung/.test(home.split('Pressing')[0])&&!wrong(home).length,'Übersicht: '+(home.match(/Turnier · .{0,60}/)||[''])[0]);
  ok(/Turnier Sonntag · Hallencup Lindenau Kader und Treffpunkt noch nicht/.test(home),'„Im Blick behalten“ erinnert an den Kader');
  await p.evaluate(si=>openSessFromMain(si),si);await w(500);const win=await txt(p,'#moSession2 .mob');
  ok(/^Turnier/.test(win)&&/Beginn 10:00/.test(win)&&/Turnierplan/.test(win)&&!/Aufstellung planen|Notizen zum Gegner|Matchplan/.test(win)&&!wrong(win).length,'im Fenster: Turnier, Beginn, Turnierplan; keine Aufstellung, kein Gegner');
  // ── changing the kind ──
  await tap('#ss-edit-toggle');const e1=await txt(p,'#ss-edit .tp-l, #ss-edit .tp-sec-h');ok(/Name/.test(e1)&&!/Gegner/.test(e1)&&/Link zum Turnier/.test(e1)&&!/Thema/.test(e1)&&await p.inputValue('#ss-e-mk')==='tur'&&await p.getAttribute('#ss-e-dur','max')==='720','„Bearbeiten“: Name statt Gegner, Dauer bis 12 Stunden');
  await p.selectOption('#ss-e-mk','test');await w(400);const e2=await txt(p,'#ss-edit .tp-l');
  ok(/Gegner/.test(e2)&&await p.evaluate(si=>{const s=cd().sessions[si];return s.mk==='test'&&s.duration===90&&document.getElementById('ss-edit-toggle').classList.contains('active');},si),'… auf Testspiel gestellt: Gegner, 90 Minuten, weiter in „Bearbeiten“');
  ok(/Aufstellung planen/.test(await p.evaluate(()=>{toggleSessEdit();return document.getElementById('ss-lineup-btn-wrap').style.display==='block'?'Aufstellung planen':'';})),'… und mit Aufstellung');
  await p.evaluate(()=>toggleSessEdit());await p.selectOption('#ss-e-mk','tur');await w(400);ok(await p.evaluate(si=>{const s=cd().sessions[si];return s.mk==='tur'&&s.duration===240;},si)&&/Name/.test(await txt(p,'#ss-edit .tp-l')),'… und wieder Turnier, vier Stunden');
  await p.evaluate(()=>{closeM('moSession2');undo();});await w();ok(await p.evaluate(si=>cd().sessions[si].mk==='test',si),'… „Rückgängig“ nimmt es zurück');await p.evaluate(si=>{_mkSet(si,'tur');render();},si);
  // ── squad, meeting time, the texts ──
  await p.evaluate(si=>squadOpen(si),si);await w(400);const kd=await txt(p,'#moKader .mob');ok(/Hallencup Lindenau · Beginn 10:00 · auswärts/.test(kd)&&/Min\. vor Beginn/.test(kd)&&!wrong(kd).length,'Kader-Fenster: '+(kd.match(/So 3\.01.{0,50}/)||[''])[0]);
  await p.fill('#sqMeet','08:30');await p.fill('#sqWhere','Bahnhof');await w();ok(await p.evaluate(()=>document.getElementById('sqKeepL').hidden),'… die Zeit eines Turniers wird nicht als Standard für Spiele angeboten');
  ok(/Treffpunkt 08:30, Bahnhof\. Beginn 10:00, Hallencup Lindenau\./.test(await txt(p,'#sqPrev')),'… Nachricht aufs Handy: '+((await txt(p,'#sqPrev')).match(/Treffpunkt.{0,60}/)||[''])[0]);
  await p.evaluate(()=>sqPublish());await w(400);const wa=await p.inputValue('#sqWaText');ok(/^🏆 Kader für Sonntag, 03\.01\. – Hallencup Lindenau\nTreffpunkt 08:30, Bahnhof\nBeginn 10:00\n/.test(wa),'… Text für die Gruppe: '+J(wa.split('\n').slice(0,3)));
  await p.evaluate(si=>{closeM('moSqWa');mpOpen(si);},si);await w(300);const mp=await txt(p,'#moMp .mob');ok(/^Turnierplan/.test(mp)&&/Foto vom Spielplan/.test(mp)&&!wrong(mp).length,'Turnierplan: Foto, Link oder ein paar Sätze');
  await p.fill('#mpTxt','Gruppe B, erstes Spiel 10:12');await p.evaluate(()=>mpSave());await w(300);
  // ── every other page ──
  const pages={Kalender:()=>hxGo('cal'),Anwesenheit:()=>hxGo('table'),Spieltag:()=>hxSpieltag(),Statistik:()=>hxGo('stats'),Wochenbericht:()=>openWeekReport(0)},bad=[];
  for(const k of Object.keys(pages)){await p.evaluate(`(${pages[k].toString()})()`);await w(500);const t=await txt(p,'body');if(wrong(t).length)bad.push(k+': '+wrong(t).join());
   if(k==='Spieltag')ok(/Spieltag/.test(t)&&/Hallencup Lindenau/.test(t)&&!/Aufstellung aus/.test(t)&&/Kader ändern/.test(t)&&!await p.evaluate(()=>document.getElementById('moLineup').classList.contains('open')),'„Spieltag“ zeigt das Turnier als Tafel, ohne Feld');}
  await p.evaluate(()=>{closeM('moTeamMgr');hxGo('home');});
  await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.type==='match'&&s.date==='So 10.01');openLineupPlanner(i);});await w(600);
  const strip=await txt(p,'#lp-gdays');ok(/So 3( Turnier)?/.test(strip),'von der Aufstellung zum 10.01. kommt man über die Tage zum Turnier: '+strip.slice(0,60));
  await tap(p.locator('#lp-gdays .kb-day').first());await w(500);ok(await p.evaluate(()=>!document.getElementById('moLineup').classList.contains('open')&&document.getElementById('moTeamMgr').classList.contains('open'))&&/Hallencup Lindenau/.test(await txt(p,'#moTeamMgr')),'… und landet auf der Tafel');
  ok(!bad.length,'kein „gegen '+NAME+'“, kein „Anstoß“ auf den Seiten '+bad.join(' · '));
  // ── search, reminder text, export ──
  const nm=await p.evaluate(()=>['TuS Musterstadt','','U19-Hallenturnier','Winter-Cup'].map(l=>_turNm({type:'match',mk:'tur',label:l})));
  ok(J(nm)===J(['Turnier TuS Musterstadt','Turnier','U19-Hallenturnier','Winter-Cup']),'Name: '+J(nm));
  ok(!p.errs.length,tag+': keine Fehler '+p.errs.join(' | '));await p.context().close();
  // ══ the day itself ══
  const q=await open(b,'2027-01-03T11:30:00+01:00',o);const wq=ms=>q.waitForTimeout(ms||250),tq=async l=>{const x=typeof l==='string'?q.locator(l).locator('visible=true').first():l;await x.scrollIntoViewIfNeeded();if(ph)await x.tap();else await x.click();await wq(120);};
  await q.evaluate(()=>{window.__dl=[];window.alert=m=>window.__dl.push(String(m));window.confirm=m=>{window.__dl.push(String(m));return true;};});
  const ti=await q.evaluate(prep,{});await q.evaluate(()=>hxGo('home'));await wq(400);let h=await txt(q,'#hxHome');ok(/Anwesenheit/.test(h)&&/Ergebnisse/.test(h.split('Pressing')[0])&&!/Belastung/.test(h.split('Pressing')[0]),'während des Turniers: Anwesenheit und Ergebnisse');
  await q.evaluate(si=>sbOpen(si),ti);await wq(300);const g=i=>q.locator('#sb-body .tur-g').nth(i),stp=(i,side,b)=>g(i).locator('.tur-s').nth(side).locator('button').nth(b);
  ok(await q.locator('#sb-body .tur-g').count()===1&&/^Turnier So 0?3\.01 · Hallencup Lindenau/.test(await txt(q,'#sbOverlay .rc-title'))&&await q.locator('#sb-tabs .on').innerText()==='Ergebnisse','Fenster „Ergebnisse“: das erste Spiel wartet schon');
  await g(0).locator('.tur-o').fill('TuS Lindenau II');await tq(stp(0,0,1));await tq(stp(0,0,1));await tq(stp(0,1,1));
  let t=await q.evaluate(si=>JSON.parse(JSON.stringify(cd().sessions[si].tur.g.map(x=>[x.o,x.f,x.a]))),ti);ok(J(t)===J([['TuS Lindenau II',2,1]]),'Gegner getippt und gleich auf + : nichts geht verloren '+J(t));
  const opts=await g(0).locator('select option').allInnerTexts(),grp=await g(0).locator('select optgroup option').count();ok(opts.length-1-grp===10&&grp>0,'Torschütze: zuerst der Kader ('+(opts.length-1-grp)+'), dann die anderen ('+grp+')');
  await g(0).locator('select').selectOption({index:3});await wq();await g(0).locator('select').selectOption({index:3});await wq();ok(/×2/.test(await g(0).locator('.tur-sc').innerText()),'… zweimal derselbe: ×2');
  await g(0).locator('select').selectOption({index:4});await wq();ok(/3 Tore zugeordnet, aber nur 2/.test(await g(0).innerText()),'… mehr Schützen als Tore: Hinweis');
  await tq(g(0).locator('.tur-sc .rc-sc').nth(1));ok(!/zugeordnet/.test(await g(0).innerText())&&await g(0).locator('.tur-sc .rc-sc').count()===1,'… ein Tipp nimmt ihn wieder weg');
  await tq('.tur-add');await tq(stp(1,0,0));t=await q.evaluate(si=>cd().sessions[si].tur.g.length+' '+cd().sessions[si].tur.g[1].f+':'+cd().sessions[si].tur.g[1].a,ti);ok(t==='2 0:0','zweites Spiel, ein Tipp auf −: 0:0');
  await tq('.tur-add');ok(await q.locator('#sb-body .tur-g').count()===3&&await q.evaluate(si=>cd().sessions[si].tur.g.length===2,ti),'ein leeres drittes Spiel steht nur auf dem Bildschirm');await tq(g(2).locator('.sb-x'));ok(await q.locator('#sb-body .tur-g').count()===2,'… und ist mit ✕ wieder weg, ohne Rückfrage');
  // the other trainer's entry arrives while he is typing the place
  await q.locator('#tur-pl').focus();await q.keyboard.type('3');await q.evaluate(si=>{const s=cd().sessions[si];s.tur.g.push({k:Date.now()+9,o:'FC Schlossberg',f:0,a:2});sbRender();},ti);
  ok(await q.evaluate(()=>document.activeElement.id==='tur-pl'&&document.activeElement.value==='3')&&await q.locator('#sb-body .tur-g').count()===3,'ein Eintrag des anderen kommt dazwischen: was getippt ist, bleibt');
  await q.locator('#tur-of').fill('8');await tq(q.locator('.tur-p .sb-h'));
  t=await q.evaluate(si=>{const s=cd().sessions[si];return [s.tur.pl,s.tur.of,_turSum(s).txt.replace(/\u00a0/g,' '),s.tur.by];},ti);ok(J(t)===J([3,8,'Platz 3 von 8 · 1 Sieg, 1 Unentschieden, 1 Niederlage','Admin']),'Platz und Bilanz: '+J(t));
  await tq('#sbOverlay .rc-fb-done');await wq(300);await q.evaluate(si=>openSessFromMain(si),ti);await wq(400);ok(/Ergebnisse: Platz.3.von.8/i.test((await txt(q,'#ss-report-wrap')).replace(/\u00a0/g,' ')),'Karte im Fenster: '+await txt(q,'#ss-report-wrap'));
  ok(await q.evaluate(()=>['ss-rpe-wrap','ss-mvp-wrap','ss-opp-wrap','ss-lineup-btn-wrap','ss-lineup-view-wrap'].every(id=>document.getElementById(id).style.display==='none')),'… keine Belastung, keine Abstimmung, kein Gegner, keine Aufstellung');
  await q.evaluate(si=>{closeM('moSession2');rcOpen(si);},ti);await wq(300);const rc=await txt(q,'#rcOverlay');ok(/Turnier/.test(rc)&&/Hallencup Lindenau/.test(rc)&&!/Eingewechselt|Aufstellung/.test(rc)&&!wrong(rc).length,'„Anwesenheit erfassen“: ohne Einwechslungen');await q.evaluate(()=>rcClose());
  // a corrected name goes along
  ok(await q.evaluate(si=>{const n=cd().sessions[si].tur.g[0].sc[0],pl=cd().players.find(x=>x.name===n);_plRename(n,pl.birthdate||'','Anders Geschrieben');const r=cd().sessions[si].tur.g[0].sc.join();_plRename('Anders Geschrieben',pl.birthdate||'',n);return r==='Anders Geschrieben,Anders Geschrieben';},ti),'ein berichtigter Name steht auch bei seinen Toren richtig');
  ok(!q.errs.length,tag+': keine Fehler '+q.errs.join(' | '));await q.context().close();}
 // ══ entered as a match first – with answers, line-up, squad and report – and made a tournament afterwards ══
 for(const o of [{phone:true},{w:1366,h:768}]){const p=await open(b,'2027-01-02T10:00:00+01:00',o),w=ms=>p.waitForTimeout(ms||300);
  await p.evaluate(()=>{window.__dl=[];window.alert=m=>window.__dl.push(String(m));window.confirm=m=>{window.__dl.push(String(m));return true;};});
  const si=await p.evaluate(()=>{const D=cd();insertSorted(D,{date:'So 03.01',month:moFromDisp('So 03.01'),type:'match',homeAway:'away',label:'Hallenturnier Lindenau',time:'10:00',duration:90,mk:'liga',comments:[]});const si=D.sessions.findIndex(x=>x.date==='So 03.01');
   D.players.forEach((q,i)=>{q.s[si]=i<12?4:i===12?2:0;q.ay[si]=null;});D.sessions[si].squad={p:D.players.slice(0,9).map(q=>q.name),out:[],meet:'09:00',where:'Bahnhof',t:Date.now()-36e5,by:'Ole Test'};
   G.matchLineups[_mlKey('U19','2026/27',si)]={sessDate:'So 03.01',formation:'4-2-3-1',slots:{gk:0,lb:4,rb:3,cb1:1,cb2:11},subs:[10]};G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));hxGo('home');render();return si;});
  const keep=()=>p.evaluate(si=>{const D=cd(),s=D.sessions[si];return JSON.stringify([D.players.map(q=>q.s[si]),s.squad.p,s.squad.meet,s.squad.t,s.label,s.time]);},si),k0=await keep();
  await p.evaluate(si=>openSessFromMain(si),si);await w(500);ok(/In der Aufstellung, aber nicht im Kader/.test(await txt(p,'#ss-sq-wrap')),'als Spiel eingetragen: Aufstellung und Kader passen nicht zusammen, das Fenster sagt es');
  if(o.phone)await p.locator('#ss-edit-toggle').tap();else await p.locator('#ss-edit-toggle').click();await w();await p.selectOption('#ss-e-mk','tur');await w(400);if(o.phone)await p.locator('#ss-edit-toggle').tap();else await p.locator('#ss-edit-toggle').click();await w(400);
  const win=await txt(p,'#moSession2 .mob');ok(await keep()===k0&&await p.evaluate(si=>cd().sessions[si].duration===240,si),'„Bearbeiten“ → Art → Turnier: Antworten, Kader, Treffpunkt und Name bleiben, es dauert vier Stunden');
  ok(/^Turnier/.test(win)&&/Kader · 9 Spieler/.test(win)&&!/In der Aufstellung|Aufstellung planen|Notizen zum Gegner/.test(win)&&!wrong(win).length,'… das Fenster ist das eines Turniers, ohne Hinweis auf die alte Aufstellung');
  await p.evaluate(si=>{closeM('moSession2');squadOpen(si);},si);await w(300);ok(await p.evaluate(()=>_SQ.sel.size===9&&document.getElementById('sqFromLu').hidden),'… im Kader-Fenster auch');await p.evaluate(()=>closeM('moKader'));
  // afterwards: nothing of the old line-up or report is counted
  const c=await p.evaluate(si=>{const D=cd(),s=D.sessions[si],T=()=>{const m={block:D,season:'2026/27',sessions:D.sessions,players:D.players,team:'U19'};const d=document.createElement('div');d.innerHTML=_statsPlayerTable(D,{});return JSON.stringify([D.players.slice(0,12).map(q=>{const x=cardData(q,D,'2026/27');return [x.apps,x.goals,x.mvp];}),computePlayerLineups([{p:D.players[1],pi:1,block:D,team:'U19',season:'2026/27'}]).starts,[...d.querySelectorAll('.st-gv')].map(e=>e.innerText).join()]);};
   const real=Date.now;Date.now=()=>real()+864e5*2;const RD=Date;window.Date=class extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now());}};window.Date.now=()=>real()+864e5*2;const before=T();
   D.players.forEach((q,i)=>{if(i<9)q.s[si]=1;});D.players[1].goals[si]=3;s.mvpWin=[D.players[1].name];s.rep={f:3,a:0,st:D.players.slice(0,5).map(q=>q.name),sub:[]};const tur=T();s.mk='liga';const liga=T();s.mk='tur';window.Date=RD;Date.now=real;return {same:before===tur,diff:before!==liga};},si);
  ok(c.same&&c.diff,'… Einsätze, Tore, Startelf und Wahl aus der Zeit als Spiel zählen nicht (als Spiel täten sie es)');ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 // ══ what it does not count for ══
 {const p=await open(b,'2027-01-04T09:00:00+01:00',{w:1366,h:768});
  const r=await p.evaluate(a=>{const pf=new Function('o','return ('+a.f+')(o)'),D0=cd(),S='2026/27',bal=()=>{let n=0;cd().sessions.forEach(s=>{if(sbResult(s))n++;});return n;},pt=()=>JSON.stringify(computePlayTime(cd(),S,'U19').rows.map(x=>[x.p.name,x.poss,x.mins]));
   const b0=bal(),p0=pt(),ap0=cd().players.slice(0,11).map(q=>cardData(q,cd(),S).apps).join(),q0=cd().players[1],last=()=>cd().sessions.findIndex(s=>s.date==='So 06.12'),n10=()=>cd().sessions.findIndex(s=>s.date==='So 10.01');
   const si=pf({tur:a.tur}),D=cd(),s=D.sessions[si];D.players.forEach((q,i)=>{q.s[si]=i<10?1:i===10?5:0;});
   // even with an old report lying below it
   s.rep={f:3,a:0,st:D.players.slice(0,5).map(q=>q.name),sub:[]};const out={bal:bal()===b0,pt:pt()===p0,ap:D.players.slice(0,11).map(q=>cardData(q,D,S).apps).join()===ap0,min:sbMinutes(s)};
   out.rpe=D.players.some(q=>rpeIsOpen(s,si,q,S));out.mvp=mvpIsOpen(s,S);delete s.rep;
   const q=D.players[1];q.cards=[];q.cards[last()]='gr';G.db['U19__rules']=Object.assign({},G.db['U19__rules'],{cards:{y:5,gr:1,r:14}});out.gr=[!!sbBanAt(q,si,D,S),!!sbBanAt(q,n10(),D,S)];q.cards=[];
   const x=rpeLoadX(D.players,s,si,D.players[0]);out.load=!!(x&&x.miss&&x.tur);const m=computeLoadMatrix({block:D,season:S,players:D.players},4);out.mat=[m.weeks[m.weeks.length-1],m.perPlayer[0].row[3].miss,m.perPlayer[0].row[3].tur,m.perPlayer[0].row[3].load];
   out.att=(()=>{const c=_hxCounts(D,si,S);return [c.present,c.no];})();out.opp=_collectTeamOpponents().includes(s.label);out.evt=evtOf(s);return out;},{f:prep.toString(),tur:RES});
  ok(r.bal&&r.pt&&r.ap&&r.min===null,'zählt nicht in Bilanz, Spielzeit und Spiele der Karte, auch wenn noch ein alter Spielbericht daran hängt');
  ok(!r.rpe&&!r.mvp,'keine Frage nach der Belastung, keine Abstimmung');ok(J(r.gr)==='[false,true]','eine Sperre nach Gelb-Rot wird nicht beim Turnier abgesessen '+J(r.gr));
  ok(r.load&&J(r.mat)==='[53,1,1,0]','Belastung: die Woche gilt als unvollständig, keine erfundene Zahl '+J(r.mat));ok(J(r.att)==='[10,4]'||r.att[0]===10,'die Anwesenheit zählt wie immer '+J(r.att));ok(!r.opp&&r.evt==='','kein Gegner in der Vorschlagsliste, kein Bewertungsthema');
  await p.evaluate(()=>{hxGo('home');render();});await p.waitForTimeout(400);const h=await txt(p,'#hxHome');ok(/Zuletzt So 03\.01 · Hallencup Lindenau · Platz.3.von.8/.test(h),'Übersicht am Tag danach: '+(h.match(/Zuletzt.{0,60}/)||[''])[0]);
  await p.evaluate(()=>openWeekReport(-1));await p.waitForTimeout(500);const wr=await txt(p,'.wr2s-match');ok(/Hallencup Lindenau/.test(wr)&&/2:1 gegen TuS Lindenau II .+×2/.test(wr)&&!/Spiel gegen/.test(wr),'Wochenbericht nennt die Spiele: '+wr.slice(0,140));
  ok(await p.evaluate(()=>{const d=dbBuildReportSnapshot({team:'U19',season:'2026/27',block:cd(),sessions:cd().sessions,players:cd().players},-1,false);return d.week.sessions.some(s=>s.tur===1&&s.label==='Hallencup Lindenau');}),'der Bericht für die Spieler kennt das Turnier');
  // nothing about who scored leaves the trainers
  const sl=await p.evaluate(()=>{const r=_pvBuildSync('U19','2026/27');return JSON.stringify([r.shared,r.people.map(x=>x.obj)]);}),tu=JSON.parse(sl)[0].sessions.find(s=>s.mk==='tur');
  ok(J(tu.tur)===J({g:[{f:2,a:1,o:'TuS Lindenau II'},{f:0,a:0,o:'SV Westfeld'},{f:0,a:2,o:'FC Schlossberg'}],pl:3,of:8})&&!/"sc"/.test(sl)&&!tu.res,'Daten der Spieler: Spiele und Platz, keine Torschützen');
  ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 // the bell on Monday
 {const p=await open(b,'2027-01-11T08:00:00+01:00',{w:1366,h:768});await p.evaluate(()=>{insertSorted(cd(),{date:'So 17.01',month:moFromDisp('So 17.01'),type:'match',homeAway:'home',label:'Hallencup Lindenau',time:'10:00',duration:240,mk:'tur',comments:[]});});
  const n=await p.evaluate(()=>{const x=(typeof computeNotifications==='function'?computeNotifications():[]).find(y=>/^weekly_/.test(y.id));return x?x.title+' | '+x.sub:'';});ok(/^Wochenübersicht: 2 Trainings, 1 Turnier \|/.test(n)&&/Turnier So 17\.01 10:00/.test(n),'Glocke am Montag: '+n);await p.context().close();}
 // the next thing is a training, after it the tournament: the second card of the overview
 {const p=await open(b,'2027-01-14T12:00:00+01:00',{phone:true});await p.evaluate(()=>{const D=cd();insertSorted(D,{date:'So 17.01',month:moFromDisp('So 17.01'),type:'match',homeAway:'home',label:'Hallencup Lindenau',time:'10:00',duration:240,mk:'tur',comments:[]});hxGo('home');render();});await p.waitForTimeout(400);
  const t=await txt(p,'.hx-a-match');ok(/^Nächstes Turnier · Sonntag, 10:00 · Heim Hallencup Lindenau/.test(t)&&/Noch kein Kader/.test(t)&&/Kader$/.test(t)&&!/Aufstellung/.test(t),'Übersicht, zweite Karte: '+t);
  await p.locator('.hx-a-match .hx-btn').last().tap();await p.waitForTimeout(400);ok(/^Kader für Sonntag/.test(await txt(p,'#moKader .mob')),'… „Kader“ öffnet das Kader-Fenster');ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 // ══ the player ══
 {let p=await open(b,'2027-01-02T12:00:00+01:00',{phone:true});await p.evaluate(prep,{open:1});await p.evaluate(()=>{const s=cd().sessions.find(x=>x.mk==='tur');s.mp={x:'Gruppe B, erstes Spiel 10:12',vis:'sofort',t:1,pt:1,c:1};});await player(p,2);await p.waitForTimeout(300);
  let t=await txt(p,'#playerModeWrap');ok(/3 10:00 Hallencup Lindenau Sporthalle Lindenau zugesagt/.test(t)&&/Zum Turnier Turnierplan/i.test(t)&&!wrong(t).length,'Spieler, Tag davor: '+(t.match(/10:00 .{0,50}/)||[''])[0]);
  await p.evaluate(()=>{window._hubAction='week';renderPlayerMode();});await p.waitForTimeout(250);t=await txt(p,'.pm-card');ok(/10:00 Hallencup Lindenau/.test(t)&&/Komme/.test(t)&&/Kann nicht/.test(t)&&!wrong(t).length,'… er kann zu- und absagen');
  const no=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(x=>x.mk==='tur');pmSetStatus(si,0);return D.players[CU.playerIdx].s[si];});ok(no===2||no===0,'… „Kann nicht“ wird angenommen ('+no+')');
  await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(x=>x.mk==='tur');window._hubAction='mp';window._hubSi=si;renderMatchplan();});await p.waitForTimeout(200);t=await txt(p,'#playerModeWrap');ok(/So 03\.01 · Hallencup Lindenau Turnierplan Gruppe B/.test(t),'… sieht den Turnierplan');ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();
  p=await open(b,'2027-01-03T15:00:00+01:00',{phone:true});await p.evaluate(prep,{tur:RES});await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(x=>x.mk==='tur');D.players.forEach((q,i)=>{q.s[si]=i<10?1:0;});});const scorer=await p.evaluate(()=>getDisplayName(cd().players[3]));await player(p,2);await p.waitForTimeout(300);
  t=(await txt(p,'#playerModeWrap')).replace(/\u00a0/g,' ');ok(/Letztes Turnier 3\. Hallencup Lindenau So 03\.01 · Platz 3 von 8 · 1 Sieg, 1 Unentschieden, 1 Niederlage 2:1 gegen TuS Lindenau II 0:0 gegen SV Westfeld 0:2 gegen FC Schlossberg/.test(t),'danach: Platz und alle Spiele '+(t.match(/Letztes Turnier.{0,60}/)||[''])[0]);
  ok(!/Belastung bewerten|Spieler des Spiels wählen/.test(t),'… keine Frage, keine Wahl');ok(!(await p.evaluate(()=>JSON.stringify(cd().sessions.find(x=>x.mk==='tur').tur))).includes(scorer),'… wer getroffen hat, ist nicht auf seinem Gerät');
  // without a place, and games without a name
  await p.evaluate(()=>{const s=cd().sessions.find(x=>x.mk==='tur');s.tur={g:[{f:1,a:0},{f:3,a:3,o:'<b>x</b>'}]};renderPlayerMode();});await p.waitForTimeout(200);t=(await txt(p,'.hub-tur')).replace(/\u00a0/g,' ');ok(/Hallencup Lindenau So 03\.01 · 1 Sieg, 1 Unentschieden 1:0 Spiel 1 3:3 gegen <b>x<\/b>/.test(t),'ohne Platz und ohne Namen: '+t);
  ok(!p.errs.length,'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.stack);process.exit(1);});
