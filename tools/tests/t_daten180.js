// 1.2.180: Daten, die an der falschen Stelle landeten (gefunden am 24.12.2026
// beim Durchgehen als neuer Verein; Artem: „да, исправляй конечно“).
//  1. Karten blieben auf ihrer Nummer, wenn vor dem Spiel ein Termin dazukam,
//     wegfiel oder verlegt wurde: Rot stand dann bei einem Training, im
//     Spielbericht fehlte sie, die Sperre auch.
//  2. Neue Saison: Karten der alten Saison an Terminen der neuen; alte und neue
//     Saison teilten sich bis zum ersten Abgleich dieselben Listen – der
//     Terminplan der neuen verschob Bewertungen, Tore und Minuten der alten.
//     War die neue Saison offen, sahen die Spieler schon sie (leer) statt der
//     laufenden, und ihre Zu- und Absagen gingen verloren.
//  3. Mannschaft umbenennen: Trainingspläne, Bibliothek, Videos, die Schalter
//     der Erinnerungen und der Papierkorb blieben unter dem alten Namen. Mit
//     Verbindung hielt der neue Name gar nicht: Der Schutz vor unvollständigen
//     Kopien hielt das Umbenennen (und das Löschen einer Mannschaft oder
//     Saison) für eine kaputte Kopie und lud den alten Stand zurück.
// Dazu: Spieler verschieben und Terminplan erzeugen (gleiche Art Fehler), der
// Streifen über der angehefteten Kopfzeile am Computer, die Meldung, wenn der
// Benachrichtigungsdienst nicht erreichbar ist.
// node tools/tests/t_daten180.js [index.html]
const fs=require('fs');
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const has=(p,n)=>p.evaluate(n=>eval('typeof '+n)!=='undefined',n);
(async()=>{const b=await chromium.launch();
 const all=[];
 const open=async(opt)=>{opt=opt||{};
  const c=await b.newContext(Object.assign({viewport:opt.vp||{width:1536,height:864},timezoneId:'Europe/Berlin'},opt.ctx||{}));const p=await c.newPage();
  p.on('pageerror',e=>all.push(e.message));
  await p.clock.install({time:opt.now||NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(()=>{window.at=(D,pi,f)=>{const a=D.players[pi][f]||[],i=a.findIndex(x=>x);return i<0?null:(D.sessions[i]?D.sessions[i].date:'hinter dem letzten Termin');};
    window.siOf=d=>cd().sessions.findIndex(s=>s.date===d);});
  if(opt.net){
   await p.evaluate(`(${installFake.toString()})()`);
   if(opt.prep)await p.evaluate(opt.prep);
   await p.evaluate(()=>{startPresence=()=>{};window.__g=JSON.parse(JSON.stringify(G));});
   await p.evaluate(`(${startSync.toString()})({server:window.__g,local:window.__g})`);
   await p.waitForTimeout(600);
  }
  return p;};
 const done=p=>p.context().close();

 // ── 1. cards go with their match ──
 {
  const card=`(()=>{const D=cd(),P=D.players[3],si=siOf('So 01.11');P.cards=[];P.cards[si]='r';P.goals=[];P.goals[si]=1;})()`;
  const st=()=>{const D=cd(),P=D.players[3],nx=siOf('So 08.11'),b=sbBanAt(P,nx,D,UI.currentSeason);return {rot:at(D,3,'cards'),tor:at(D,3,'goals'),sperre:!!b};};
  let p=await open();await p.evaluate(card);
  let r=await p.evaluate(st);
  ok(r.rot==='So 01.11'&&r.sperre,'Ausgangslage: Rot am So 01.11, gesperrt für So 08.11');
  await p.evaluate(()=>{openM('moSession');document.getElementById('newDate').value='2026-10-28';document.getElementById('newTime').value='18:30';document.getElementById('newDur').value='90';addTraining();});
  r=await p.evaluate(st);
  ok(r.rot==='So 01.11'&&r.tor==='So 01.11'&&r.sperre,'Training Mi 28.10. nachgetragen: Karte beim Spiel, Sperre bleibt ('+JSON.stringify(r)+')');
  // as a trainer sees it: the match report
  await p.evaluate(()=>{const s=cd().sessions[siOf('So 01.11')];s.rep={f:1,a:2,st:cd().players.slice(0,11).map(x=>x.name),sub:[],t:Date.now(),by:'Ole Test'};sbOpen(siOf('So 01.11'));});await p.waitForTimeout(400);
  const txt=await p.evaluate(()=>[...document.querySelectorAll('.sb-ban')].map(x=>x.innerText.replace(/\s+/g,' ')).join(' | '));
  ok(/^Max/.test(txt),'im Spielbericht steht die Sperre ('+txt.slice(0,90)+')');
  await p.evaluate(()=>document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open')));
  await p.evaluate(async()=>{window.confirmDestructive=async()=>true;await delSess(siOf('Di 27.10'));});
  r=await p.evaluate(st);
  ok(!(await p.evaluate(()=>siOf('Di 27.10')>=0))&&r.rot==='So 01.11'&&r.sperre,'Training Di 27.10. gelöscht: Karte beim Spiel');
  await p.evaluate(()=>updSessDate(siOf('Fr 23.10'),'2026-11-04'));
  r=await p.evaluate(st);ok(r.rot==='So 01.11'&&r.sperre,'Training vom 23.10. auf 04.11. verlegt: Karte beim Spiel');
  await p.evaluate(()=>updSessDate(siOf('So 01.11'),'2026-10-29'));
  r=await p.evaluate(st);ok(r.rot==='Do 29.10'&&r.tor==='Do 29.10','das Spiel selbst auf Do 29.10. verlegt: Karte und Tor gehen mit');
  await p.evaluate(async()=>{await delSess(siOf('Do 29.10'));});
  r=await p.evaluate(st);ok(r.rot===null&&!r.sperre,'Spiel gelöscht: keine Karte, keine Sperre');
  await p.evaluate(async()=>{await restoreTrash(G.trash.find(t=>/29\.10/.test(t.label)).id);});
  r=await p.evaluate(st);ok(r.rot==='Do 29.10'&&r.tor==='Do 29.10','aus dem Papierkorb zurück: mit Karte und Tor');
  await done(p);
  // generator over a period before the match
  p=await open();await p.evaluate(card);
  r=await p.evaluate(()=>{const n0=cd().sessions.length;openGenSch();document.getElementById('genS').value='2026-10-05';document.getElementById('genE').value='2026-10-17';
    const set=(id,cls,days)=>document.querySelectorAll('#'+id+' .dow-btn').forEach(b=>b.classList.toggle(cls,days.includes(+b.dataset.d)));
    set('dowTr','sel',[1,2,4,5]);set('dowMa','sel-m',[]);_genSlotsRender();doGen();
    return {n0,n:cd().sessions.length,rot:at(cd(),3,'cards'),alt:window.__dl.slice(-1)[0]};});
  ok(r.n>r.n0&&r.rot==='So 01.11','Terminplan 05.–17.10. neu erzeugt ('+r.n0+' → '+r.n+' Termine): Karte beim Spiel');
  await p.evaluate(()=>undo());
  r=await p.evaluate(()=>({n:cd().sessions.length,rot:at(cd(),3,'cards')}));
  ok(r.n===(await p.evaluate(()=>36))&&r.rot==='So 01.11','Rückgängig bringt die ersetzten Termine zurück ('+r.n+')');
  await done(p);
  // same day for training and match: a message, and nothing is gone
  p=await open();
  r=await p.evaluate(()=>{const n0=cd().sessions.length;openGenSch();document.getElementById('genS').value='2026-10-05';document.getElementById('genE').value='2026-10-17';
    const set=(id,cls,days)=>document.querySelectorAll('#'+id+' .dow-btn').forEach(b=>b.classList.toggle(cls,days.includes(+b.dataset.d)));
    set('dowTr','sel',[2,5]);set('dowMa','sel-m',[5]);_genSlotsRender();document.querySelectorAll('#dowTr .dow-btn').forEach(b=>b.classList.toggle('sel',[2,5].includes(+b.dataset.d)));
    _genSlots[2]=_genSlots[2]||{time:'18:30',dur:90};_genSlots[5]=_genSlots[5]||{time:'18:30',dur:90};doGen();return {n0,n:cd().sessions.length,m:window.__dl.slice(-1)[0]};});
  ok(/nicht überlappen/.test(r.m)&&r.n===r.n0,'gleicher Tag für Training und Spiel: nur die Meldung, kein Termin verschwindet ('+r.n0+' → '+r.n+')');
  await done(p);
  // as Firebase returns a list with one entry
  p=await open();
  r=await p.evaluate(()=>{const g=JSON.parse(JSON.stringify(G)),D=g.db['U19__2026/27'],si=siOf('So 01.11');D.players[3].cards={v:{[si]:'r'}};
    const c=_padPlayerArrays(sanitizeG(g)).db['U19__2026/27'].players[3].cards;return {a:Array.isArray(c),v:c&&c[si],n:c&&c.length,need:D.sessions.length};});
  ok(r.a&&r.v==='r'&&r.n===r.need,'Karte als einzelner Eintrag vom Server: an ihrem Platz, Liste so lang wie die Saison');
  await done(p);
 }

 // ── 2. a new season ──
 {
  const seed=()=>{const old=G.db['U19__2026/27'],P=old.players[3],ix=d=>old.sessions.findIndex(s=>s.date===d);
    P.rpe=[];P.rpe[ix('Di 03.11')]=7;P.goals=[];P.goals[ix('So 01.11')]=2;P.cards=[];P.cards[ix('So 01.11')]='r';P.rpeMin=[];P.rpeMin[ix('So 01.11')]=20;P.physio=[];P.physio[0]=true;
    P.rpeMeta={'k0901-1830t':{s:'p',t:1,nd:1}};P.mvpV={'k0906-1300m':1};P.ziele=[{id:'z1',txt:'Kopfball'}];P.phone='0170';P.pauses=[{f:'2026-09-01',t:'2026-09-03'}];
    G.db['U19__schedule']={dowTr:[2,5],dowMa:[0],timeT:'18:30',timeM:'13:00',durT:90,updatedAt:Date.now()};G.db['U19__rules'].lk='abcdefghij';};
  const mk=async w=>{window.confirmDestructive=()=>new Promise(r=>setTimeout(()=>r(true),w));
    const sel=document.getElementById('newSeasonSel');sel.innerHTML='<option value="2027/28">2027/28</option>';sel.value='2027/28';_userActAt=Date.now();await addSeason();};
  const alt=`JSON.stringify([G.db['U19__2026/27'].sessions.map(s=>s.date),G.db['U19__2026/27'].players.map(p=>['s','ay','rpe','goals','cards','rpeMin','physio'].map(f=>(p[f]||[]).map(x=>x===undefined?null:x)))])`;
  let p=await open();await p.evaluate(seed);
  const before=await p.evaluate(alt);
  await p.evaluate(mk,0);await p.waitForTimeout(900);
  let r=await p.evaluate(()=>{const N=G.db['U19__2027/28'],Q=N.players[3];let ghost=0;N.sessions.forEach((s,i)=>{if(s.type==='match'&&sbBanAt(Q,i,N,'2027/28'))ghost++;});
    return {n:N.sessions.length,pl:N.players.length,name:Q.name,tok:Q.confirmToken===G.db['U19__2026/27'].players[3].confirmToken,phone:Q.phone,pz:(Q.pauses||[]).length,ghost,
      left:['rpe','goals','cards','rpeMin','physio'].filter(f=>(Q[f]||[]).some(x=>x)),meta:Object.keys(Q.rpeMeta||{}).length+Object.keys(Q.mvpV||{}).length+(Q.ziele||[]).length};});
  ok(r.n>100&&r.pl===15&&r.name==='Max Neumann'&&r.tok&&r.phone==='0170'&&r.pz===1,'neue Saison: '+r.n+' Termine, Spieler mit Link, Telefon und Pausen übernommen');
  ok(!r.left.length&&!r.meta&&!r.ghost,'nichts aus der alten Saison an ihren Terminen (Karten, Tore, Bewertungen, „nicht dabei“, Stimmen, Ziele); keine Sperre aus der alten'+(r.left.length?': '+r.left.join():''));
  ok((await p.evaluate(alt))===before,'die alte Saison ist unverändert – auch ohne Verbindung');
  await done(p);
  // with a database, quick and slow
  for(const [w,net] of [[600,2000],[1500,4000],[1500,150]]){
   p=await open({net:true,prep:seed});
   const b0=await p.evaluate(alt);
   await p.evaluate(n=>{window.__FB.delay=n;},net);
   await p.evaluate(mk,w);await p.waitForTimeout(net*2+2500);
   r=await p.evaluate(a=>{const s=fbDecode(window.__FB.get('fcf_data')),keep=G;G=_padPlayerArrays(sanitizeG(s));const o=eval(a),n=G.db['U19__2027/28'].sessions.length,g=['cards','goals','rpe'].filter(f=>(G.db['U19__2027/28'].players[3][f]||[]).some(x=>x));G=keep;return {o,n,g,open:UI.currentSeason};},alt);
   const norm=x=>JSON.stringify(JSON.parse(x).map((v,i)=>i?v.map(q=>q.map(a=>{a=a.slice();while(a.length&&a[a.length-1]==null)a.pop();return a;})):v));
   ok(norm(r.o)===norm(b0)&&r.n>100&&!r.g.length,'„Anwenden“ nach '+w/1000+' s, Netz '+net/1000+' s: auf dem Server alte Saison unverändert, neue ohne Altes');
   ok(r.open==='2027/28','… und die neue bleibt geöffnet');
   await done(p);
  }
  // next season is open on the trainer's screen: the players still see the running one
  p=await open({net:true,prep:seed});
  await p.evaluate(mk,0);await p.waitForTimeout(1500);
  await p.evaluate(()=>switchSeason('2027/28'));await p.waitForTimeout(300);
  const sees=()=>p.evaluate(async()=>{const pk=await pvKeyOf(G.db['U19__2026/27'].players[4].confirmToken),v=window.__FB.get('fcf_pv/'+pk);if(!v)return null;const o=JSON.parse(v.j);return o.season;});
  await p.evaluate(async()=>{await pvWriteAll();});await p.waitForTimeout(700);
  r={s:await sees(),open:await p.evaluate(()=>UI.currentSeason),b:await p.evaluate(()=>_pvBlocks().map(x=>x.key).join())};
  ok(r.open==='2027/28'&&r.s==='2026/27'&&r.b==='U19__2026/27','neue Saison offen beim Trainer: die Spieler sehen weiter die laufende ('+r.s+')');
  r=await p.evaluate(async()=>{const D=G.db['U19__2026/27'],pi=4,si=D.sessions.findIndex(s=>s.date==='So 08.11'),pk=await pvKeyOf(D.players[pi].confirmToken),was=D.players[pi].s[si];
    _acctUser={uid:'x'};window.__FB.remote('fcf_in/'+pk+'/e1',{a:'rsvp',k:rpeMetaKey(D.sessions[si]),si,v:0,g:'krank',t:Date.now()});
    _pvInbox=window.__FB.get('fcf_in');_pvMapCache=null;await pvMergeInbox();return {was,now:G.db['U19__2026/27'].players[pi].s[si]};});
  ok(r.was===4&&(r.now===0||r.now===2),'Absage fürs Spiel morgen kommt an, obwohl der Trainer die neue Saison offen hat ('+r.was+' → '+r.now+')');
  r=await p.evaluate(()=>{const t=G.db['U19__2026/27'].players[4].confirmToken,a=findPlayerByToken(t);localStorage.removeItem('fcf_currentSeason');initUI();return {a:a&&a.season,neu:UI.currentSeason};});
  ok(r.a==='2026/27'&&r.neu==='2026/27','Vorschau als Spieler und ein neues Gerät: die laufende Saison');
  // no block for the running season yet: the one on screen counts, as before
  r=await p.evaluate(()=>{const k=G.db['U19__2026/27'];delete G.db['U19__2026/27'];UI.currentSeason='2027/28';const x=_pvBlocks().map(b=>b.key).join();G.db['U19__2026/27']=k;return x;});
  ok(r==='U19__2027/28','ohne laufende Saison zählt die geöffnete');
  await done(p);
  // the season has changed by the calendar
  p=await open({now:new Date('2027-07-12T10:00:00+02:00')});
  r=await p.evaluate(()=>{G.seasonList.push('2027/28');G.db['U19__2027/28']={sessions:[],players:JSON.parse(JSON.stringify(G.db['U19__2026/27'].players))};
    const f=findPlayerByToken(G.db['U19__2026/27'].players[4].confirmToken);return {b:_pvBlocks().map(x=>x.key).join(),f:f&&f.season,on:UI.currentSeason};});
  ok(r.on==='2026/27'&&r.b==='U19__2027/28'&&r.f==='2027/28','ab Juli sehen die Spieler die neue, auch wenn der Trainer noch die alte offen hat');
  await done(p);
 }

 // ── players moved to another team: nothing by event number goes along ──
 {
  const p=await open();
  const r=await p.evaluate(async()=>{const P=cd().players[3];P.cards=[];P.cards[2]='r';P.goals=[];P.goals[2]=1;P.rpe=[];P.rpe[1]=6;P.rpeMeta={k:{nd:1}};P.phone='0170';P.ziele=[{id:'z',txt:'Kopfball'}];
    G.teamList.push('U17');G.db['U17__2026/27']={sessions:cd().sessions.slice(0,5).map(s=>Object.assign({},s)),players:[]};window.confirmDestructive=async()=>true;
    _multiSelIds.clear();_multiSelIds.add(3);if(typeof _multiSelIdentities!=='undefined')_multiSelIdentities.set(3,{name:P.name,birthdate:P.birthdate,token:P.confirmToken});
    bulkMoveToTeam();await applyBulkMoveTeam();const q=G.db['U17__2026/27'].players[0];
    return q?{n:q.name,ph:q.phone,z:(q.ziele||[]).length,s:q.s.join(''),left:['cards','goals','rpe'].filter(f=>(q[f]||[]).some(x=>x)),m:Object.keys(q.rpeMeta||{}).length}:null;});
  ok(r&&r.n==='Max Neumann'&&r.ph==='0170'&&r.z===1&&r.s==='33333'&&!r.left.length&&!r.m,'Spieler in eine andere Mannschaft: ohne Karten, Tore und Bewertungen der alten ('+JSON.stringify(r)+')');
  await done(p);
 }

 // ── 3. a new name for a team ──
 const ren=async(p,to,yes)=>{
  await p.evaluate(()=>{document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));openAdmin('teams');});
  await p.waitForTimeout(350);
  await p.evaluate(t=>{window.__dl.length=0;const i=document.getElementById('atnm_'+UI.currentTeam);i.value=t;window.__ren=adminRenameTeam(UI.currentTeam);},to);
  await p.waitForTimeout(500);
  const d=await p.evaluate(()=>{const m=document.getElementById('moConfirmDestructive');return m.classList.contains('open')?m.innerText.replace(/\s+/g,' '):'';});
  if(d&&yes!==undefined){await p.click(yes?'#mcd-confirm':'#mcd-cancel');}
  return d;};
 const prep=()=>{const t=Date.now()-1e6;
  Object.assign(window.__FB.tree,{});
  window.__plans={lib:{x1:{title:'Rondo 5 gegen 2',cat:'Rondo',min:12,upd:t},x2:{title:'Umschalten 6 gegen 4',cat:'Umschalten',min:15,upd:t}},
    plans:{p20261110_1830:{v:1,season:'2026/27',date:'Di 10.11',time:'18:30',upd:t,by:'Admin',blocks:[{id:'b1',cat:'Rondo',title:'Rondo 5 gegen 2',min:12}]}},
    idx:{p20261110_1830:{n:1,m:12,upd:t,d:'Di 10.11'}},std:{rows:[{ph:'Start',cat:'Aufwärmen',min:15}],upd:t},meta:{seeded:1}};
  G.db['U19__2026/27'].sessions.find(s=>s.date==='Di 10.11').pid='p20261110_1830';
  G.db['U19__vids']={v1:{t:'Pressing erklärt',u:'https://youtu.be/abc',at:t,by:'Ole Test'}};
  G.db['U19__rules'].wt=['Breite','Tiefe'];};
 const far=()=>{window.__FB.tree.fcf_plans={U19:JSON.parse(JSON.stringify(window.__plans))};window.__FB.tree.fcf_push={config:{U19:{rsvp:false}}};window.__FB.tree.fcf_cal={U19:{url:'https://gist.githubusercontent.com/x/1/raw/a.ics',team:'U19'}};};
 {
  let p=await open({net:true,prep});await p.evaluate(far);
  await p.evaluate(async()=>{const c=window.confirmDestructive;window.confirmDestructive=async()=>true;await delSess(siOf('Di 27.10'));window.confirmDestructive=c;snap();});await p.waitForTimeout(900);
  let d=await ren(p,'A-Junioren',false);await p.waitForTimeout(300);
  ok(/„U19“ in „A-Junioren“ umbenennen/.test(d)&&/Trainingspläne 1/.test(d)&&/Bibliothek 2/.test(d)&&/Videos 1/.test(d)&&/Kalender-Abo/.test(d)&&/Links der Spieler/.test(d),'Rückfrage sagt, was mitzieht: '+d.slice(0,200));
  let r=await p.evaluate(()=>({t:G.teamList.join(),f:Object.keys(window.__FB.tree.fcf_plans).join()}));
  ok(r.t==='U19'&&r.f==='U19','„Abbrechen“: nichts geändert');
  const look=await p.evaluate(()=>{const m=document.getElementById('moConfirmDestructive');return {calm:m.classList.contains('calm')};});
  ok(look.calm,'eine Frage, kein roter Löschdialog');
  // somebody saves a plan under the old name while it is being moved
  await p.evaluate(()=>{window.__FB.delay=400;});
  d=await ren(p,'A-Junioren',true);await p.waitForTimeout(550);
  await p.evaluate(()=>{window.__FB.put('fcf_plans/U19/plans/p20261113_1830',{v:1,upd:Date.now(),blocks:[]});});
  await p.evaluate(()=>window.__ren);await p.waitForTimeout(900);
  r=await p.evaluate(()=>{const F=window.__FB,s=fbDecode(F.get('fcf_data')),P=F.get('fcf_plans')||{},N=P['A-Junioren']||{};
    return {srv:s.teamList.join(),keys:Object.keys(s.db).filter(k=>/^U19/.test(k)).join(),pl:s.db['A-Junioren__2026/27'].players.length,tr:s.trainers[0].teams.join(),
      old:Object.keys(P).join(),lib:Object.keys(N.lib||{}).length,plans:Object.keys(N.plans||{}).join(),std:!!N.std,meta:!!N.meta,idx:Object.keys(N.idx||{}).length,
      same:JSON.stringify((N.plans||{}).p20261110_1830)===JSON.stringify(window.__plans.plans.p20261110_1830),cfg:JSON.stringify(F.get('fcf_push/config')),
      vids:_vdList('A-Junioren').length,wt:wtPool('A-Junioren').join(),cur:UI.currentTeam,ls:localStorage.getItem('fcf_currentTeam'),undo:undoStack.length,tb:(G.trash[0]||{}).teamName};});
  ok(r.srv==='A-Junioren'&&!r.keys&&r.pl===15&&r.tr==='A-Junioren','auf dem Server: neuer Name, Spieler, Trainer; nichts mehr unter dem alten');
  ok(r.old==='A-Junioren'&&r.lib===2&&r.std&&r.meta&&r.idx===1&&r.same,'Trainingspläne, Bibliothek und Standard ziehen mit um');
  ok(/p20261113_1830/.test(r.plans),'ein Plan, der währenddessen unter dem alten Namen gespeichert wurde, kommt nach');
  ok(r.cfg==='{"A-Junioren":{"rsvp":false}}','die Schalter der Erinnerungen auch: '+r.cfg);
  ok(r.vids===1&&r.wt==='Breite,Tiefe','Videos und Wochenthemen auch');
  ok(r.cur==='A-Junioren'&&r.ls==='A-Junioren'&&r.undo===0,'die Mannschaft bleibt geöffnet; kein „Rückgängig“ zum alten Namen');
  r=await p.evaluate(async()=>{const n=cd().sessions.length;await restoreTrash(G.trash[0].id);return {n,n2:cd().sessions.length,m:window.__dl.join()};});
  ok(r.n2===r.n+1,'aus dem Papierkorb zurück: geht auch danach ('+r.n+' → '+r.n2+')');
  r=await p.evaluate(async()=>{document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));await tplOpen(siOf('Di 10.11'));await new Promise(r=>setTimeout(r,900));
    const o={lib:Object.keys(TPL.lib||{}).length,std:!!(TPL.std&&TPL.std.rows&&TPL.std.rows.length===1),bl:((TPL.plan||{}).blocks||[]).length,err:!!TPL.readFail};tplClose&&tplClose();return o;});
  ok(r.lib===2&&r.std&&r.bl===1&&!r.err,'der Planer öffnet den Plan mit Bibliothek und Standard ('+JSON.stringify(r)+')');
  // the names that do not work (everything has been sent and has come back: a new state would take the unsaved team away again)
  for(let i=0;i<60&&!await p.evaluate(()=>!_fbSaving&&!_fbDebounce&&_fbLateRaw===undefined&&!(typeof _fbHold!=='undefined'&&_fbHold));i++)await p.waitForTimeout(100);await p.waitForTimeout(300);
  await p.evaluate(()=>{G.teamList.push('U17');G.db['U17__2026/27']={sessions:[],players:[]};G.db['U17__focuses']=[];});
  for(const [n,re] of [['u17',/bereits vergeben/],['A__B',/ohne „__“/]]){await ren(p,n);const m=await p.evaluate(()=>window.__dl.join('|'));ok(re.test(m)&&await p.evaluate(()=>G.teamList.includes('A-Junioren')),'„'+n+'“: '+m);}
  await done(p);
  // no connection
  p=await open({net:true,prep});await p.evaluate(far);
  await p.evaluate(()=>{const ref=fbDb.ref;fbDb.ref=x=>{const R=ref(x);if(/^fcf_plans/.test(x||''))R.once=()=>new Promise(()=>{});return R;};});
  await ren(p,'A-Junioren');await p.clock.fastForward(16000);await p.waitForTimeout(500);
  r=await p.evaluate(()=>({t:G.teamList.join(),m:window.__dl.join('|'),open:document.getElementById('moConfirmDestructive').classList.contains('open'),f:Object.keys(window.__FB.tree.fcf_plans).join()}));
  ok(r.t==='U19'&&r.f==='U19'&&!r.open&&/nicht geändert: Gerade ist keine Verbindung/.test(r.m),'ohne Verbindung: nichts geändert, eine klare Meldung ('+r.m.slice(0,60)+' …)');
  await done(p);
  // the database refuses
  p=await open({net:true,prep});await p.evaluate(far);
  await p.evaluate(()=>{const ref=fbDb.ref;fbDb.ref=x=>{const R=ref(x);if(!x)R.update=()=>Promise.reject(new Error('PERMISSION_DENIED: Permission denied'));return R;};});
  await ren(p,'A-Junioren',true);await p.evaluate(()=>window.__ren);
  r=await p.evaluate(()=>({t:G.teamList.join(),m:window.__dl.join('|'),pl:cd()&&cd().players.length,f:Object.keys(window.__FB.tree.fcf_plans).join()}));
  ok(r.t==='U19'&&r.pl===15&&r.f==='U19'&&/abgelehnt/.test(r.m),'die Datenbank lehnt ab: nichts geändert');
  await done(p);
  // the new name does not reach the server: the plans stay under both names
  p=await open({net:true,prep});await p.evaluate(far);
  await p.evaluate(()=>{fbRef.update=()=>Promise.reject(new Error('x'));fbRef.set=()=>Promise.reject(new Error('x'));});
  await ren(p,'A-Junioren',true);await p.evaluate(()=>window.__ren);
  r=await p.evaluate(()=>Object.keys(window.__FB.tree.fcf_plans).sort().join());
  ok(r==='A-Junioren,U19','der Name kommt nicht auf dem Server an: die Pläne liegen unter beiden ('+r+')');
  await done(p);
  // plans that are only on this device
  p=await open();
  await p.evaluate(()=>localStorage.setItem('fcf_plans_local',JSON.stringify({'fcf_plans/U19/lib/x1':{v:{title:'Rondo',upd:1},ts:1},'fcf_plans/U17/lib/y1':{v:{title:'Fremd',upd:1},ts:1}})));
  await ren(p,'A-Junioren',true);await p.evaluate(()=>window.__ren);
  r=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('fcf_plans_local'))).sort().join());
  ok(r==='fcf_plans/A-Junioren/lib/x1,fcf_plans/U17/lib/y1','Pläne, die nur auf diesem Gerät liegen, bekommen den neuen Namen ('+r+')');
  await done(p);
  // another trainer has Flutlicht open meanwhile
  p=await open({net:true,prep:()=>{CU={name:'Ole Test',role:'trainer',teams:['U19'],loginAt:Date.now()};}});
  r=await p.evaluate(()=>canEdit());
  await p.evaluate(()=>{const s=fbDecode(window.__FB.get('fcf_data'));s.teamList=['A-Junioren'];s.trainers[0].teams=['A-Junioren'];Object.keys(s.db).forEach(k=>{s.db['A-Junioren'+k.slice(3)]=s.db[k];delete s.db[k];});s._lastSaveBy='Admin';s._lastSaveTs=Date.now();
    window.__FB.remote('fcf_data',fbEncode(s));});await p.waitForTimeout(700);
  const r2=await p.evaluate(()=>({t:UI.currentTeam,pl:(cd()||{players:[]}).players.length,e:canEdit(),cu:CU.teams.join()}));
  ok(r&&r2.t==='A-Junioren'&&r2.pl===15&&r2.e&&r2.cu==='A-Junioren','ein anderer Trainer, der gerade offen hat: neuer Name, er kann weiter bearbeiten ('+JSON.stringify(r2)+')');
  await done(p);
 }
 // deleting a team or a season lasts, a copy that is really incomplete does not
 for(const w of ['Mannschaft','Saison','kaputte Kopie']){
  const p=await open({net:true,prep:()=>{G.teamList.push('U17');G.seasonList.push('2025/26');['U17__2026/27','U19__2025/26'].forEach(k=>{G.db[k]=JSON.parse(JSON.stringify(G.db['U19__2026/27']));});G.db['U17__vids']={v1:{t:'x',u:'https://youtu.be/abc',at:1}};}});
  await p.evaluate(async w=>{_userActAt=Date.now();window.confirmDestructive=async()=>true;modifyBackups=()=>Promise.resolve();
    if(w==='Mannschaft')await delTeam('U17');else if(w==='Saison')await deleteSeason('2025/26');
    else{delete G.db['U17__2026/27'];saveG();logAudit('Test','','');}},w);
  await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{const s=fbDecode(window.__FB.get('fcf_data')),n=k=>s.db[k]?s.db[k].players.length:0;return {t:s.teamList.join(),z:s.seasonList.join(),u17:n('U17__2026/27'),alt:n('U19__2025/26'),u19:n('U19__2026/27'),v:!!s.db['U17__vids'],here:!!G.db['U17__2026/27'],lt:G.teamList.join(),lz:G.seasonList.join()};});
  if(w==='Mannschaft')ok(r.t==='U19'&&r.lt==='U19'&&!r.u17&&!r.v&&r.u19===15&&r.alt===15,'Mannschaft gelöscht: bleibt gelöscht, auch auf dem Server (samt Videos); die andere unberührt');
  else if(w==='Saison')ok(r.z==='2026/27'&&r.lz==='2026/27'&&!r.alt&&r.u19===15&&r.u17===15,'Saison gelöscht: bleibt gelöscht; die laufende unberührt');
  else ok(r.u17===15&&r.here,'fehlt eine Mannschaft in der Kopie, steht aber noch in der Liste: der Schutz greift weiter, der Stand vom Server gilt');
  await done(p);
 }
 // every team-wide entry in G.db is on the list (it moves and goes with the team)
 {
  const src=fs.readFileSync(HTML,'utf8'),p=await open();
  const keys=[...new Set([...src.matchAll(/\+\s*'__([a-z]+)'/g)].map(m=>m[1]))].filter(k=>k!=='focuses'&&k!=='dd');
  const list=await p.evaluate(()=>TEAM_WIDE_KEYS);
  const miss=keys.filter(k=>!list.includes(k));
  ok(keys.length>=5&&!miss.length,'alles, was die Mannschaft betrifft, steht in der Liste: '+keys.sort().join(', ')+(miss.length?' – fehlt: '+miss.join():''));
  await done(p);
 }

 // ── small things: strip above the pinned row (computer) ──
 for(const vp of [{width:1536,height:864},{width:1100,height:700},{width:393,height:851}]){
  const ph=vp.width<500,p=await open({vp,ctx:ph?{isMobile:true,hasTouch:true}:{}});
  const strip=id=>p.evaluate(id=>{const mo=document.getElementById(id),m=mo.querySelector(':scope > .mob'),f=m.firstElementChild,add=document.createElement('div');add.style.height='1500px';m.appendChild(add);m.scrollTop=300;
    const o={t:+(f.getBoundingClientRect().top-m.getBoundingClientRect().top-m.clientTop).toFixed(1),st:getComputedStyle(f).position,sc:m.scrollTop,pn:mo.classList.contains('hx-panel')};add.remove();mo.classList.remove('open');return o;},id);
  await p.evaluate(()=>openSessStats(siOf('Di 03.11')));await p.waitForTimeout(500);const a=await strip('moSession2');
  await p.evaluate(()=>openPlayerStats(3));await p.waitForTimeout(500);const c=await strip('moPlayer');
  ok(a.st==='sticky'&&a.sc===300&&a.pn&&a.t<=0&&c.t<=0,(ph?'Handy':'PC '+vp.width)+': kein Streifen über der angehefteten Kopfzeile (Termin '+a.t+' px, Profil '+c.t+' px)');
  await done(p);
 }
 // ── the notification service cannot be reached ──
 {
  for(const [ua,re,n] of [['Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36',/Dein Handy erreicht[\s\S]*Privates DNS[\s\S]*Google Play-Dienste/,'Handy'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36 Edg/130',/Dein Browser erreicht[\s\S]*Browser neu starten/,'Computer']]){
   const p=await open({ctx:{userAgent:ua}});
   const r=await p.evaluate(async()=>{window.__dl.length=0;pushCan=()=>true;_tpPub=async()=>'BAAA';_pushReg=async()=>({pushManager:{getSubscription:async()=>null,subscribe:async()=>{throw new Error('Registration failed - push service error');}}});
     try{Object.defineProperty(window,'Notification',{configurable:true,value:{permission:'granted',requestPermission:async()=>'granted'}});}catch(e){}
     await tpushEnable();const a=window.__dl.join('|');window.__dl.length=0;_pushReg=async()=>{throw new Error('kaputt');};await tpushEnable();return {a,b:window.__dl.join('|')};});
   ok(re.test(r.a)&&/An Flutlicht liegt es nicht/.test(r.a)&&!/push service/.test(r.a),n+': die Meldung sagt, woran es liegt und was hilft');
   ok(r.b==='Hat nicht geklappt (kaputt). Bitte später noch einmal versuchen.',n+': andere Fehler wie bisher');
   await done(p);
  }
 }
 ok(!all.length,'keine Fehler'+(all.length?': '+all.slice(0,3).join(' | '):''));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
