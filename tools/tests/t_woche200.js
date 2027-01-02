// Die erste Woche im Januar (1.2.200, Generalprobe 05.–12.01.): Am Tag vor dem Spiel führt der gelbe Knopf zum Kader,
// danach zur Aufstellung; wer abgesagt hat und noch in der Aufstellung steht, steht auf der Übersicht; freie Plätze nennt
// das Speichern; Spieler im Probetraining fallen beim Erfassen und in der Belastung nicht mehr durch; auf der Seite der
// Spieler ist der Plan eines vergangenen Turniers weg; Belastung mit Komma.
// node tools/tests/t_woche200.js [index.html]
const {chromium}=require('playwright');const {open}=require('./winter.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
// 0 Jan TW, 1 Ali, 2 Tom, 3 Max, 4 Finn, 5 Noah, 6 Leon, 7 Jonas, 8 Emil, 9 Ben RF, 10 Luca LF, 11 Paul ST, 12 Mats, 13 Elias, 14 Mika TW · 15 Leo: Probetraining
const SLOTS={gk:0,rb:3,cb1:1,cb2:2,lb:4,dm1:5,dm2:6,mr:9,mc:8,ml:10,st:11};
const prep=o=>{const D=cd(),n=i=>D.players[i].name;let si=D.sessions.findIndex(s=>s.date===(o.tur?'So 03.01':'So 10.01'));
 if(o.tur&&si<0){insertSorted(D,{date:'So 03.01',month:moFromDisp('So 03.01'),type:'match',mk:'tur',homeAway:'away',label:'Hallencup Lindenau',time:'10:00',duration:12,location:'Sporthalle Lindenau'});si=D.sessions.findIndex(s=>s.date==='So 03.01');}
 const s=D.sessions[si];D.players.forEach((q,i)=>{if(!Array.isArray(q.s))q.s=[];q.cards=[];q.noSb=false;q.s[si]=i===15?3:4;q.ay[si]=i===15?null:1;});
 (o.no||[]).forEach(([i,v])=>{D.players[i].s[si]=v;D.players[i].ay[si]=null;});
 if(o.sq)s.squad={p:o.sq.map(n),out:[],meet:'12:00',where:'Kunstrasen',t:Date.now()-36e5,by:'Kai'};
 if(o.lu)G.matchLineups[_mlKey('U19','2026/27',si)]=Object.assign({sessDate:s.date,formation:'4-2-3-1',slots:o.lu,subs:[7,12],savedAt:Date.now()-36e5},o.lx||{});
 G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));G.auditLog=[];undoStack.length=0;window._hxFlagsAll=true;hxGo('home');render();return si;};
(async()=>{const b=await chromium.launch();
 for(const o of [{phone:true},{w:1366,h:768}]){const ph=!!o.phone,tag=ph?'Handy: ':'PC: ';let p,si;const w=ms=>p.waitForTimeout(ms||250);
  const txt=s=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>e.innerText.replace(/[\s\u00a0]+/g,' ').trim()).join(' | '),s);
  const tap=async(l,t)=>{let x=p.locator(l);if(t)x=x.filter({hasText:t});x=x.first();if(ph)await x.tap();else await x.click();await w(350);};
  const start=async(when,q)=>{if(p){ok(!p.errs.length,tag+'keine Fehler '+p.errs.join(' | '));await p.context().close();}p=await open(b,when,Object.assign({who:'Ole Test'},o));await p.evaluate(()=>{window.__dl=[];window.__fl=[];window.alert=m=>window.__dl.push(String(m));window.confirm=m=>{window.__dl.push(String(m));return true;};const f0=showSaveFlash;showSaveFlash=function(t){window.__fl.push(String(t||''));return f0.apply(this,arguments);};});si=await p.evaluate(prep,q||{});await w();};
  // the buttons of a card: "Kader festlegen*" = the yellow one
  const btns=(c='.hx-a-hero')=>p.evaluate(c=>[...document.querySelectorAll(c+' .hx-btns .hx-btn')].filter(e=>e.getClientRects().length).map(e=>e.innerText.replace(/\s+/g,' ').trim()+(e.classList.contains('primary')?'*':'')).join(', '),c);
  const flags=()=>p.evaluate(()=>(window._hxFlagsList||[]).map(f=>f.who+': '+f.what)),flash=()=>p.evaluate(()=>window.__fl.slice(-1)[0]||''),isOpen=id=>p.evaluate(id=>document.getElementById(id).classList.contains('open'),id);
  // ── 1. before a match: squad, then line-up, then who is coming ──
  await start('2027-01-09T11:00:00+01:00');let t=await btns();ok(/^Kader festlegen\*, Aufstellung( planen)?$/.test(t),tag+'Samstag, kein Kader: '+t);
  ok(await p.evaluate(()=>{const e=document.querySelector('.hx-a-hero .hx-btn.primary'),r=e.getBoundingClientRect(),c=e.closest('.hx-card').getBoundingClientRect();return r.height>=40&&r.left>=c.left&&r.right<=c.right&&e.scrollWidth<=e.clientWidth+1;}),tag+'… der Knopf passt in die Karte');
  await tap('.hx-a-hero .hx-btn','Kader festlegen');ok(await isOpen('moKader')&&/SC Bergheim|Kader für morgen/.test(await txt('#moKader')),tag+'… öffnet den Kader für morgen');await p.evaluate(()=>closeM('moKader'));
  await tap('.hx-a-hero .hx-att-n');ok(await isOpen('moSession2'),tag+'… „Wer kommt?“ steckt in der Zahl');await p.evaluate(()=>closeM('moSession2'));
  await p.evaluate(()=>{CU={name:'Vera Zuschau',role:'viewer',teams:['U19'],loginAt:Date.now()};render();});await w();ok(/^Wer kommt\?\*, Aufstellung/.test(await btns()),tag+'„Nur ansehen“: wie bisher '+await btns());
  await start('2027-01-09T11:00:00+01:00',{sq:[0,1,2,3,4,5,6,7,8,9,10,11,12]});t=await btns();ok(/^Aufstellung( planen)?\*, Wer kommt\?$/.test(t),tag+'Kader ist draußen, noch keine Aufstellung: '+t);await tap('.hx-a-hero .hx-btn','Aufstellung');ok(await isOpen('moLineup'),tag+'… öffnet die Aufstellung');
  await start('2027-01-09T11:00:00+01:00',{sq:[0,1,2,3,4,5,6,7,8,9,10,11,12],lu:SLOTS});t=await btns();ok(/^Wer kommt\?\*, Aufstellung( planen)?$/.test(t),tag+'beides steht: '+t);
  await start('2027-01-10T10:00:00+01:00');ok(/^Kader festlegen\*/.test(await btns()),tag+'am Spieltag vor dem Anpfiff: '+await btns());
  await start('2027-01-10T13:20:00+01:00');ok(!/Kader festlegen/.test(await btns()),tag+'das Spiel läuft: '+await btns());
  await start('2027-01-07T17:00:00+01:00');ok(!/Kader festlegen/.test(await btns()+await btns('.hx-a-match')),tag+'drei Tage vorher noch nicht: '+await btns('.hx-a-match'));
  // today training, tomorrow nothing, the match is the second card – and a day later the first
  await start('2027-01-09T09:00:00+01:00');await p.evaluate(()=>{const D=cd();insertSorted(D,{date:'Sa 09.01',month:moFromDisp('Sa 09.01'),type:'training',focus:'Standards',time:'11:00',duration:90,location:'Kunstrasen'});G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));render();});await w();
  t=await btns('.hx-a-match');ok(/^Kader festlegen\*, Aufstellung$/.test(t),tag+'vormittags noch Training, morgen Spiel – die Karte des Spiels: '+t);await tap('.hx-a-match .hx-btn','Kader festlegen');ok(await isOpen('moKader'),tag+'… öffnet den Kader');
  // a tournament
  await start('2027-01-02T12:00:00+01:00',{tur:true});ok(await btns()==='Kader festlegen*, Wer kommt?',tag+'Turnier morgen: '+await btns());
  await start('2027-01-02T12:00:00+01:00',{tur:true,sq:[0,1,2,3,4,5,6,7,8,9]});t=await btns();ok(/^Wer kommt\?\*, Kader( ändern)?, Wechsel/.test(t),tag+'Kader fürs Turnier ist draußen: '+t);
  // ── 2. said no and still in the line-up ──
  await start('2027-01-10T10:00:00+01:00',{sq:[0,1,2,3,4,5,6,7,8,9,11,12,13],lu:SLOTS,no:[[10,0]]});let f=await flags();ok(f[0]==='Luca: hat für heute abgesagt, steht aber in der Aufstellung',tag+'Luca ist aus dem Kader, aber noch aufgestellt: '+f[0]);
  ok(ph?await txt('.hx-sqno')==='Luca hat abgesagt, steht aber in der Aufstellung.':await txt('.hx-sqno')==='',tag+(ph?'… am Handy in der Karte selbst':'… am Computer genügt „Im Blick behalten“'));
  if(ph)await tap('.hx-sqno');else await tap('.hx-flag','Luca');ok(await isOpen('moLineup')&&/Luca hat abgesagt, steht aber auf dem Feld/.test(await txt('#moLineup')),tag+'… ein Tipp: die Aufstellung, dort steht er unter „Zu klären“');
  await tap('#moLineup button','Vom Feld nehmen');await p.evaluate(()=>{window.__fl=[];lpSave();});await w();ok(/Aufstellung gespeichert \u00b7 noch frei: LF$/.test(await flash()),tag+'herausgenommen und gespeichert: '+await flash());
  await p.evaluate(()=>{closeM('moLineup');hxGo('home');render();});await w();f=await flags();ok(!f.some(x=>/Aufstellung/.test(x))&&await txt('.hx-sqno')==='',tag+'… der Hinweis ist weg');
  await start('2027-01-10T10:00:00+01:00',{sq:[0,1,2,3,4,5,6,7,8,9,10,11,12],lu:SLOTS,no:[[10,0]]});f=(await flags()).filter(x=>/abgesagt/.test(x));ok(J(f)==='["Luca: hat für heute abgesagt, steht aber im Kader"]',tag+'noch in beidem: ein Hinweis, der Kader zuerst '+J(f));
  await start('2027-01-10T10:00:00+01:00',{sq:[0,1,2,3,4,5,6,8,9,11],lu:SLOTS,no:[[10,2],[7,0]]});f=await flags();ok(/^(Luca, Jonas|Jonas, Luca): haben für heute abgesagt, stehen aber in der Aufstellung$/.test(f[0]),tag+'auch die Bank, und zu zweit: '+f[0]);
  await start('2027-01-10T10:00:00+01:00',{sq:[0,1],lu:SLOTS,lx:{sessDate:'So 24.01'},no:[[10,0]]});ok(!(await flags()).some(x=>/Aufstellung/.test(x)),tag+'eine Aufstellung für ein anderes Datum zählt nicht');
  await start('2027-01-10T13:20:00+01:00',{sq:[0,1,2],lu:SLOTS,no:[[10,0]]});ok(!(await flags()).some(x=>/Aufstellung/.test(x))&&await txt('.hx-sqno')==='',tag+'nach dem Anpfiff kein Hinweis mehr');
  await start('2027-01-10T10:00:00+01:00',{sq:[0,1,2],lu:SLOTS,no:[[10,0]]});await p.evaluate(()=>{CU={name:'Vera Zuschau',role:'viewer',teams:['U19'],loginAt:Date.now()};render();});await w();ok(!(await flags()).some(x=>/Aufstellung/.test(x))&&await txt('.hx-sqno')==='',tag+'„Nur ansehen“: kein Hinweis');
  // ── 3. saving: which places are free ──
  const save=sl=>p.evaluate(sl=>{openLineupPlanner(cd().sessions.findIndex(s=>s.date==='So 10.01'));lpState.slots=Object.assign({},sl);lpState.subs=[];window.__fl=[];lpSave();const r=window.__fl.slice(-1)[0];closeM('moLineup');return r;},sl);
  await start('2027-01-09T11:00:00+01:00');t=await save(SLOTS);ok(/Aufstellung gespeichert$/.test(t),tag+'alle elf: '+t);
  t=await save(Object.assign({},SLOTS,{mr:null,mc:undefined}));ok(/noch frei: 10er, RF$|noch frei: RF, 10er$/.test(t),tag+'zwei fehlen: '+t);t=await save({gk:0,cb1:1});ok(/noch frei: 9 Plätze$/.test(t),tag+'neun fehlen: '+t);
  // ── 4. Probetraining ──
  await start('2027-01-05T18:40:00+01:00');await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 05.01');D.players.forEach((q,k)=>{q.s[i]=k===15?3:4;});rcOpen(i);});await w();
  const row=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('#rcOverlay .rc-row')].find(x=>/Leo(?!n)/.test(x.textContent));return e.innerText.replace(/\s+/g,' ').trim();});
  ok(/Probetraining – einzeln antippen/.test(await row()),tag+'Erfassen: beim Spieler im Probetraining steht, was zu tun ist: '+await row());
  await p.evaluate(()=>{window.__fl=[];rcMarkRest();});await w();ok(await flash()==='War Leo auch da? Probetraining bitte einzeln antippen.'&&await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 05.01');return D.players.every((q,k)=>k===15?q.s[i]===3:q.s[i]===1);}),tag+'„Rest anwesend“: alle anderen stehen, nach Leo wird gefragt: '+await flash());
  ok(await p.evaluate(()=>{const e=[...document.querySelectorAll('#lp-save-flash.show')].find(x=>x.getClientRects().length);if(!e)return false;const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}),tag+'… die Meldung passt ins Bild');
  await p.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 05.01');D.players[15].s[i]=1;D.players[3].s[i]=4;rcRender();window.__fl=[];rcMarkRest();});await w();ok(!(await p.evaluate(()=>window.__fl)).some(x=>/Probetraining/.test(x)),tag+'… ist er schon eingetragen, wird nicht gefragt');await p.evaluate(()=>rcClose());
  // never marked at three sessions
  const trial=v=>p.evaluate(v=>{const D=cd(),q=D.players[15];q.trial='2026-12-01';delete q.prb;D.sessions.forEach((s,i)=>{if(_rpeStartMs(s)+2*36e5<Date.now())q.s[i]=v==null?3:v;});hxGo('home');render();return (window._hxFlagsList||[]).filter(f=>/Probetraining/.test(f.what)).map(f=>f.who+': '+f.what).join(' | ');},v);
  await start('2027-01-12T12:00:00+01:00');t=await trial(null);ok(/^Leo: Probetraining: \d+ Termine, nie als anwesend eingetragen – war er da\?$/.test(t),tag+'nie eingetragen: '+t);await tap('.hx-flag','Leo');ok(await p.evaluate(()=>document.getElementById('rcOverlay').classList.contains('open')&&cd().sessions[_rcSi].date==='So 10.01'),tag+'… ein Tipp öffnet das Erfassen des letzten Termins');await p.evaluate(()=>rcClose());
  t=await trial(1);ok(/^Leo: Probetraining: (\d+) Termine, \1× dabei – aufnehmen\?$/.test(t),tag+'immer dabei: '+t);t=await trial(0);ok(/, 0× dabei – aufnehmen\?$/.test(t),tag+'eingetragen, dass er fehlte: '+t);
  // ── 5. the load: who has no entry in his trial was not there ──
  await start('2027-01-06T09:00:00+01:00');
  const load=v=>p.evaluate(v=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 05.01');D.players.forEach((q,k)=>{q.s[i]=1;if(!Array.isArray(q.rpe))q.rpe=[];q.rpe[i]=k<5?[5,5,4,5,5][k]:null;});D.players[15].trial='2026-12-01';D.players[15].s[i]=v;const g=_rpeSessGroups(D,D.sessions[i],i,UI.currentSeason);hxGo('home');render();openSessFromMain(i);return [g.rated.length,g.open.length,g.open.some(x=>/Leo(?!n)/.test(x.n))];},v);
  ok(J(await load(3))==='[5,10,false]',tag+'Leo ohne Eintrag wird nicht nach der Belastung gefragt');await w(300);t=await txt('.rpe-card');ok(/4,8/.test(t)&&!/\d\.\d/.test(t),tag+'Belastung mit Komma: '+t.slice(0,90));ok(J(await load(1))==='[5,11,true]',tag+'… war er da, gehört er dazu');
  await p.evaluate(()=>{try{closeM('moSession2');}catch(e){}openRpeOverview();});await w();t=await p.evaluate(()=>[...document.querySelectorAll('.rpe-ov-meta')].map(x=>x.textContent).join(' | '));ok(/Ø \d+,\d/.test(t)&&!/Ø \d+\.\d/.test(t),tag+'… auch in der Liste aller Einheiten '+t.slice(0,80));
  ok(!p.errs.length,tag+'keine Fehler '+p.errs.join(' | '));await p.context().close();p=null;}
 // ── 6. the players' page ──
 {const p=await open(b,'2027-01-05T12:00:00+01:00',{phone:true,who:'Ole Test'});
  const pick=list=>p.evaluate(list=>{const D={sessions:list.map(([date,tur])=>({type:'match',date,mk:tur?'tur':undefined,mp:{t:1}}))};const r=_mpHubPick(D);return r?r.s.date:null;},list);
  ok(await pick([['So 03.01',1]])===null,'Spieler: nach dem Turnier kein „Zum Turnier“ mehr');ok(await pick([['So 03.01',0]])==='So 03.01','… der Matchplan des letzten Spiels bleibt');ok(await pick([['So 03.01',1],['So 10.01',0]])==='So 10.01','… das nächste Spiel geht vor');ok(await pick([['Di 05.01',1]])==='Di 05.01','… am Tag des Turniers ist der Plan da');
  const html=(date,seen)=>p.evaluate(([date,seen])=>{const D={sessions:[{type:'match',date,label:'X',mp:{t:1}}]};const s0=_mpSeen,l0=buildHubLink;_mpSeen=()=>seen;buildHubLink=()=>'#';const h=_mpHubHtml(D,{},'tok',t=>'['+t+']',r=>r.join(''),r=>r.title+(r.badge?' ('+r.badge+')':''));_mpSeen=s0;buildHubLink=l0;return h;},[date,seen]);
  ok(await html('So 10.01',false)==='[Zum Spiel]Matchplan gegen X (Neu)','ein neuer Plan fürs nächste Spiel ist „Neu“: '+await html('So 10.01',false));ok(await html('So 03.01',false)==='[Zum Spiel]Matchplan gegen X','… der vom letzten Spiel nicht mehr: '+await html('So 03.01',false));ok(await html('So 10.01',true)==='[Zum Spiel]Matchplan gegen X','… gelesen: nicht „Neu“');
  ok(!p.errs.length,'Spieler: keine Fehler '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message.slice(0,500));process.exit(1);});
