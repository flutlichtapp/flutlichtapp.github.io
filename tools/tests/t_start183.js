// 1.2.183: Flutlicht starts empty, and without the pilot club's name.
//  • an empty database: no invented „U19“ with a made-up schedule any more, the
//    admin names his first team (and club); only he, only while nothing is there
//  • a new device of a club that has its data is never asked, writes nothing and
//    never puts the placeholder over the real team
//  • starting anew: the settings say how (since 1.2.184 without the button that
//    never worked with a database), and this way really empties the server
//  • the invitation names the club; no gaps in titles when there is no club name
//  • long team names in the navigation, an overview with nothing planned
// node tools/tests/t_start183.js [index.html] [Ordner für Screenshots]
const fs=require('fs');const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const J=JSON.stringify;const SHOTS=process.argv[3]||'';
(async()=>{const b=await chromium.launch();
  const PC={width:1536,height:864},PH={width:393,height:851};
  const page=async(vp,when)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();
    p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:when||NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);return {c,p};};
  // The state of a U19 with 15 players and 36 events: what the server holds
  const u19=await (async()=>{const {c,p}=await page(PC);await p.evaluate(setupTrainer);const s=await p.evaluate(()=>{G.pubCleanedAt=1;G.clubName='FC Musterstadt';return JSON.stringify(G);});await c.close();return s;})();
  // A device without a stored copy signs in; the database answers only with answer()
  const signIn=async(p,server,who)=>{await p.evaluate(`(${installFake.toString()})()`);
    await p.evaluate(([server,who])=>{window.__dl=[];window.alert=m=>{window.__dl.push(String(m));};window.confirm=m=>{window.__dl.push(String(m));return true;};
      window.__vor=JSON.stringify({t:G.teamList,n:Object.values(G.db).reduce((a,x)=>a+((x&&x.sessions)||[]).length,0)});
      window.firebase={initializeApp:()=>({}),database:()=>__FB.db};loadFbConfig=()=>({databaseURL:'https://x.invalid',apiKey:'k'});_fbNeedsAcct=()=>false;_acctVerify=async()=>{};_acctReady=async()=>{throw new Error('blocked');};
      startPresence=()=>{};modifyBackups=()=>Promise.resolve();fbApp=null;fbRef=null;fbDb=null;_fbInitialLoaded=false;fbListening=false;_fbBase=null;_fbShadow=null;
      if(server)__FB.put('fcf_data',fbEncode(Object.assign(JSON.parse(server),{pubCleanedAt:1})));else G.pubCleanedAt=1;
      __FB.hold={fcf_data:true};__FB.writes.length=0;
      _acctEnter(Object.assign({acct:{uid:'u1',email:'a@b.de',via:'google'},loginAt:Date.now()},who||{name:'Admin',role:'admin',teams:[]}),'login');},[server||'',who||null]);await p.waitForTimeout(300);};
  const answer=async p=>{await p.evaluate(()=>__FB.deliver('fcf_data'));await p.waitForTimeout(900);};
  const state=p=>p.evaluate(()=>{const s=__FB.get('fcf_data'),d=s?fbDecode(s):null,vis=e=>!!(e&&e.getClientRects().length);return {
    open:[...document.querySelectorAll('.mo.open')].map(m=>m.id),team:UI.currentTeam,teams:G.teamList,ses:((cd()||{}).sessions||[]).length,pl:((cd()||{}).players||[]).length,nav:(document.getElementById('hxTeamLbl')||{}).textContent,
    keys:Object.keys(G.db).sort(),srv:d?{teams:d.teamList,keys:Object.keys(d.db||{}).sort(),club:d.clubName||''}:null,w:__FB.dataWrites().length,ls:localStorage.getItem('fcf_currentTeam'),
    fld:document.activeElement&&document.activeElement.id,title:document.title,home:(document.getElementById('hxHome')||document.body).innerText.replace(/\s+/g,' ').slice(0,260)};});
  const name=async(p,t,cl)=>{await p.fill('#first-team',t);if(cl!=null)await p.fill('#first-club',cl);await p.click('#moFirst .btn.bp');await p.waitForTimeout(200);};

  // ── A: an empty database, the admin signs in ──
  for(const vp of [PH,PC]){const tag=vp===PC?'PC':'Handy';const {c,p}=await page(vp);
    await signIn(p,'');const s0=await state(p),vor=JSON.parse(await p.evaluate(()=>window.__vor));
    ok(vor.n===0&&s0.ses===0&&!vor.t.includes('U19'),'A '+tag+': vor der Antwort der Datenbank keine erfundenen Termine und keine „U19“ ('+vor.n+' Termine, '+vor.t+')');
    ok(!s0.open.length&&s0.w===0,'A '+tag+': solange die Datenbank nicht geantwortet hat, wird nichts gefragt und nichts geschrieben');
    await answer(p);const s1=await state(p);
    ok(J(s1.open)==='["moFirst"]'&&(vp===PC?s1.fld==='first-team':s1.fld!=='first-team'),'A '+tag+': dann die Frage nach dem Namen'+(vp===PC?', Cursor im Feld':' (ohne dass die Tastatur aufspringt)'));
    if(SHOTS){await p.waitForTimeout(300);await p.screenshot({path:SHOTS+'/start_'+tag+'.png'});}
    await name(p,'  ');await name(p,'U__17');
    ok(J(await p.evaluate(()=>window.__dl))===J(['Bitte den Namen deiner Mannschaft eintragen.','Bitte einen Namen ohne „__“ wählen.'])&&J((await state(p)).open)==='["moFirst"]','A '+tag+': ohne Namen oder mit „__“ geht es nicht weiter');
    await p.waitForTimeout(1800);   // the note about the sign-in saves the state in the meantime
    await name(p,' U17   II ','SV Musterstadt');await p.waitForTimeout(1600);const s2=await state(p);
    ok(!s2.open.length&&s2.team==='U17 II'&&J(s2.teams)==='["U17 II"]'&&s2.nav==='U17 II'&&s2.ls==='U17 II','A '+tag+': die Mannschaft heißt „'+s2.team+'“, auch links');
    ok(s2.srv&&J(s2.srv.teams)==='["U17 II"]'&&s2.srv.club==='SV Musterstadt'&&J(s2.srv.keys)===J(['U17 II__2026/27','U17 II__focuses','U17 II__rules'])&&J(s2.keys)===J(s2.srv.keys),'A '+tag+': auf dem Server steht nur sie, mit Saison, Schwerpunkten und Regeln: '+J(s2.srv));
    ok(s2.title==='Flutlicht · SV Musterstadt U17 II'&&await p.evaluate(()=>G.db['U17 II__rules'].disc===false&&G.db['U17 II__focuses'].length===5&&G.auditLog.some(a=>/Mannschaft erstellt/.test(JSON.stringify(a)))),'A '+tag+': Titel, Regeln und Aktivität stimmen ('+s2.title+')');
    ok(!(await p.evaluate(()=>_nwUnseen().length))&&!/Neu/.test(s2.home),'A '+tag+': ein neuer Verein bekommt keine alten Neuigkeiten');
    if(SHOTS){await p.waitForTimeout(2600);await p.screenshot({path:SHOTS+'/danach_'+tag+'.png'});}
    // the club works with it: first event, first player
    await p.evaluate(()=>{const D=cd();snap();D.sessions.push({date:'Di 10.11',month:'November',type:'training',focus:'',time:'19:00'});D.players.push({nr:1,name:'Pia Muster',pos:'TW',s:[4],ay:[null]});saveG();render();});await p.waitForTimeout(1700);
    const srv=await p.evaluate(()=>JSON.stringify(fbDecode(__FB.get('fcf_data'))));const sd=JSON.parse(srv).db['U17 II__2026/27'];
    ok(sd.sessions.length===1&&sd.players.length===1&&sd.sessions[0].time==='19:00','A '+tag+': erster Termin und erster Spieler kommen auf dem Server an');
    ok(!p.errs.length,'A '+tag+': keine Fehler '+p.errs.join(' | '));await c.close();
    // … and the second device of this club is not asked
    const q=await page(vp);await signIn(q.p,srv);await answer(q.p);const s3=await state(q.p);
    ok(!s3.open.length&&s3.team==='U17 II'&&s3.ses===1&&s3.pl===1&&s3.w===0,'A '+tag+': das zweite Gerät zeigt gleich die Mannschaft und fragt nicht');await q.c.close();}

  // ── B: closed without a name; what was set meanwhile moves along ──
  {const {c,p}=await page(PC);await signIn(p,'');await answer(p);await p.evaluate(()=>closeM('moFirst'));await p.waitForTimeout(200);
    await p.evaluate(()=>{openSettings('mannschaft');akSet('f');});await p.waitForTimeout(2600);const srv=await p.evaluate(()=>JSON.stringify(fbDecode(__FB.get('fcf_data'))));await c.close();
    ok(JSON.parse(srv).db['Mannschaft__rules'].ak==='f','B: ohne Namen geht es mit „Mannschaft“ weiter, Einstellungen bleiben');
    const q=await page(PC);await signIn(q.p,srv);await answer(q.p);const s=await state(q.p);
    ok(J(s.open)==='["moFirst"]','B: beim nächsten Start wird noch einmal gefragt');
    await name(q.p,'Damen');await q.p.waitForTimeout(1600);const s2=await state(q.p);
    ok(J(s2.srv.teams)==='["Damen"]'&&!s2.srv.keys.some(k=>/^Mannschaft/.test(k))&&await q.p.evaluate(()=>G.db['Damen__rules'].ak==='f'&&fbDecode(__FB.get('fcf_data')).db['Damen__rules'].ak==='f'&&!G.clubName&&document.title==='Flutlicht · Damen'),'B: die Altersklasse ist mitgekommen, vom Platzhalter bleibt nichts: '+J(s2.srv));
    ok(!q.p.errs.length,'B: keine Fehler '+q.p.errs.join(' | '));await q.c.close();
    // with a player in it, it is a real team, whatever it is called
    const w=JSON.parse(srv);w.db['Mannschaft__2026/27'].players=[{nr:1,name:'Pia Muster',pos:'TW',s:[],ay:[]}];
    const r=await page(PC);await signIn(r.p,J(w));await answer(r.p);ok(!(await state(r.p)).open.length,'B: sobald ein Spieler drin ist, wird nicht mehr gefragt');await r.c.close();}

  // ── C: a trainer without admin rights, two devices at once ──
  {const {c,p}=await page(PC);await signIn(p,'',{name:'Ole Test',role:'trainer',teams:['U17']});await answer(p);const s=await state(p);
    ok(!s.open.length&&s.w===0,'C: ein Trainer ohne Adminrechte wird nicht gefragt');await c.close();
    const q=await page(PC);await signIn(q.p,'');await answer(q.p);await q.p.fill('#first-team','U13');
    await q.p.evaluate(s=>{__FB.remote('fcf_data',fbEncode(JSON.parse(s)));},u19);await q.p.waitForTimeout(700);
    await q.p.click('#moFirst .btn.bp').catch(()=>{});await q.p.waitForTimeout(1600);const t=await state(q.p);
    ok(!t.open.length&&t.team==='U19'&&J(t.srv.teams)==='["U19"]'&&t.pl===15&&t.nav==='U19','C: inzwischen auf einem anderen Gerät angelegt – diese Mannschaft gilt, nichts wird überschrieben');
    ok(!q.p.errs.length,'C: keine Fehler '+q.p.errs.join(' | '));await q.c.close();}

  // ── D: a new device of the U19 ──
  for(const vp of [PH,PC]){const tag=vp===PC?'PC':'Handy';const {c,p}=await page(vp);await signIn(p,u19);const s0=await state(p);
    ok(s0.ses===0&&s0.pl===0&&!s0.open.length,'D '+tag+': neues Gerät der U19: bis die Daten da sind, keine erfundenen Termine');
    await answer(p);await p.waitForTimeout(2600);const s=await state(p);
    ok(!s.open.length&&s.team==='U19'&&s.ls==='U19'&&s.ses===36&&s.pl===15&&s.nav==='U19','D '+tag+': dann die U19 mit 36 Terminen und 15 Spielern, ohne Frage');
    ok(J(s.srv.teams)==='["U19"]'&&!s.srv.keys.some(k=>/^Mannschaft/.test(k))&&!s.keys.some(k=>/^Mannschaft/.test(k))&&s.srv.club==='FC Musterstadt','D '+tag+': vom Platzhalter kommt nichts in die Daten');
    ok(!p.errs.length,'D '+tag+': keine Fehler '+p.errs.join(' | '));await c.close();}
  {// typing while the data arrives
    const {c,p}=await page(PC);await signIn(p,u19);await p.evaluate(()=>{const i=document.createElement('input');i.id='tipp';document.body.appendChild(i);i.focus();});await answer(p);const s=await state(p);
    ok(s.fld==='tipp'&&s.team==='U19'&&s.nav==='U19'&&s.pl===15,'D: die Daten kommen, während jemand tippt – trotzdem die U19, keine leere Seite');await c.close();}
  {// the admin enters something before the server has answered: it was made on nobody's team
    const {c,p}=await page(PC);await signIn(p,u19);await p.mouse.click(760,500);
    await p.evaluate(()=>{const D=cd();snap();D.sessions.push({date:'Mi 11.11',month:'November',type:'training',focus:'Falsch',time:'10:00'});D.players.push({nr:99,name:'Falscher Spieler',pos:'ST',s:[4],ay:[null]});saveG();render();});await p.waitForTimeout(200);
    const e=await p.evaluate(()=>[!!_sessionEditAt,!!_userActAt]);await answer(p);await p.waitForTimeout(1600);const s=await state(p);
    ok(e.every(Boolean)&&s.team==='U19'&&s.pl===15&&s.ses===36&&J(s.srv.teams)==='["U19"]'&&!/Falsch/.test(await p.evaluate(()=>JSON.stringify(__FB.get('fcf_data')))),'D: vorher etwas eingetragen – der Stand der U19 bleibt unberührt');await c.close();}
  {// … also for a small team the squad protection does not cover (under 5 players)
    const kl=JSON.parse(u19);kl.db['U19__2026/27'].players.length=3;const {c,p}=await page(PC);await signIn(p,J(kl));await p.mouse.click(760,500);
    await p.evaluate(()=>{const D=cd();snap();D.players.push({nr:99,name:'Falscher Spieler',pos:'ST',s:[],ay:[]});saveG();render();});await p.waitForTimeout(200);await answer(p);await p.waitForTimeout(1600);const s=await state(p);
    ok(s.team==='U19'&&s.pl===3&&!s.srv.keys.some(k=>/^Mannschaft/.test(k))&&!/Falsch/.test(await p.evaluate(()=>JSON.stringify(__FB.get('fcf_data')))),'D: auch bei einer Mannschaft mit drei Spielern: '+J(s.srv.keys));await c.close();}

  // ── E: starting anew (1.2.184: no button „Zurücksetzen“, a sentence says how) ──
  {const {c,p}=await page(PC);await p.evaluate(setupTrainer);
    await p.evaluate(`(${installFake.toString()})()`);await p.evaluate(s=>{G=sanitizeG(JSON.parse(s));startPresence=()=>{};modifyBackups=()=>Promise.resolve();window.__bk=[];autoBackupBeforeOp=l=>{window.__bk.push([l,Object.keys(G.db).filter(k=>/^U19__2026/.test(k)).length,cd().players.length]);};},u19);
    await p.evaluate(`(${startSync.toString()})({server:JSON.parse(${J(u19)}),local:JSON.parse(${J(u19)})})`);await p.waitForTimeout(700);
    await p.evaluate(()=>openAdmin());await p.waitForTimeout(400);
    const t=await p.evaluate(()=>({txt:document.getElementById('vw-reset').innerText.replace(/\s+/g,' '),btn:document.querySelectorAll('#vw-reset button,#moSettings [onclick*="hardReset"]').length,fn:typeof hardReset,order:document.getElementById('vw-teams').getBoundingClientRect().top<document.getElementById('vw-reset').getBoundingClientRect().top}));
    ok(/Neu anfangen/.test(t.txt)&&/Oben unter „Mannschaften“ zuerst die neue Mannschaft anlegen, dann die alte löschen/.test(t.txt)&&/Backup/.test(t.txt)&&!/U19/.test(t.txt)&&!t.btn&&t.fn==='undefined'&&t.order,'E: „Neu anfangen“ erklärt den Weg, ohne Knopf („'+t.txt+'“)');
    // … and this way works, to the server
    await p.fill('#adminNewTeam','U17');await p.click('#vw-host-teams [onclick="addTeamAdmin()"]');await p.waitForTimeout(1600);let s=await state(p);
    ok(s.team==='U17'&&J(s.srv.teams)==='["U19","U17"]'&&s.srv.keys.includes('U17__2026/27'),'E: die neue Mannschaft steht auf dem Server: '+J(s.srv.teams));
    await p.click('#admin-teams-list [onclick*="adminDelTeam"][onclick*="U19"]');await p.waitForTimeout(500);
    const q=await p.evaluate(()=>{const m=document.getElementById('moConfirmDestructive');return m.classList.contains('open')?m.innerText.replace(/\s+/g,' '):'';});
    ok(/Mannschaft „U19" endgültig löschen/.test(q)&&/15/.test(q)&&/36/.test(q),'E: vor dem Löschen steht da, was weg ist („'+q.slice(0,150)+'“)');
    await p.click('#mcd-confirm');await p.waitForTimeout(1700);s=await state(p);const bk=await p.evaluate(()=>window.__bk);
    ok(bk.length===1&&/U19/.test(bk[0][0])&&bk[0][1]===1,'E: das Backup entsteht vorher, mit der U19: '+J(bk));
    ok(J(s.teams)==='["U17"]'&&J(s.srv.teams)==='["U17"]'&&!s.srv.keys.some(k=>/^U19__(20|rules|focuses)/.test(k))&&s.team==='U17'&&s.pl===0&&s.ses===0,'E: danach gibt es nur noch die neue Mannschaft, auch auf dem Server: '+J(s.srv.keys));
    ok(!p.errs.length,'E: keine Fehler '+p.errs.join(' | '));await c.close();
    // an empty copy is never „deleted on purpose“
    const o=await page(PC);await o.p.evaluate(setupTrainer);
    const g=await o.p.evaluate(s=>{buildDef();initUI();const own=_fbBase;_fbBase=fbEncode(JSON.parse(s));const x=_fbGoneHere('U19__2026/27');_fbBase=own;return [x,G.teamList.join()];},u19);
    ok(g[0]===false&&g[1]==='Mannschaft','E: ein leerer Stand gilt nie als „absichtlich gelöscht“');await o.c.close();}

  // ── F: the invitation ──
  {const {c,p}=await page(PH);await p.evaluate(setupTrainer);await p.evaluate(`(${installFake.toString()})()`);
    const inv=async(club)=>p.evaluate(async club=>{fbDb=__FB.db;_acctAdmOn=()=>true;_acctAdmLoad=async()=>{};_acctStateOf=()=>({st:'none'});_acctAdmRedraw=()=>{};_acctAdm.inv={};CU.acct={uid:'u1',email:'a@b.de'};G.adminAuth=Object.assign({},G.adminAuth,{firstName:'Toni'});G.clubName=club;G.trainers[0].id='t1';
      __FB.writes.length=0;await acctInvite(0);const w=__FB.writes.find(x=>/^fcf_invites\//.test(x.p)).set,t=_invShare.text;G.clubName='';   // the invited person has no data of the club
      _inv={state:'open',v:w,code:'x'.repeat(20),mode:'new'};let box=document.getElementById('invBox');if(!box){box=document.createElement('div');box.id='invBox';document.body.appendChild(box);}_invRender();const h=box.querySelector('.inv-p').textContent;_inv=null;return {by:w.byName,h,t};},club);
    const a=await inv('FC Musterstadt'),z=await inv(''),l=await inv('Spiel- und Sportverein von 1919 Musterstadt-Oberhausen e. V.');
    ok(a.by==='Toni (FC Musterstadt)'&&a.h.startsWith('Toni (FC Musterstadt) lädt dich zu Flutlicht ein – als Trainer. '),'F: „'+a.h.slice(0,72)+'“');
    ok(/dein Zugang zu Flutlicht \(FC Musterstadt\): /.test(a.t),'F: die Nachricht dazu nennt den Verein');
    ok(z.h.startsWith('Toni lädt dich zu Flutlicht ein – als Trainer. ')&&/dein Zugang zu Flutlicht: /.test(z.t),'F: ohne Vereinsnamen keine Lücke: „'+z.h.slice(0,50)+'“');
    ok(l.by==='Toni'&&l.h.startsWith('Toni lädt'),'F: ein sehr langer Vereinsname passt nicht ins Feld der Datenbank (60 Zeichen) – dann nur der Vorname');
    ok(!p.errs.length,'F: keine Fehler '+p.errs.join(' | '));await c.close();}

  // ── G: names in titles and lists ──
  {const {c,p}=await page(PC);await p.evaluate(setupTrainer);
    const t=await p.evaluate(()=>{const o={};G.clubName='';_updateAppTitle();o.a=document.title;G.clubName='FC Musterstadt';_updateAppTitle();o.b=document.title;
      const q=sanitizeG({version:14,trainers:[],db:{'U15__2025/26':{sessions:[],players:[]},'U15__2026/27':{sessions:[],players:[]},'U15__rules':{}}});o.t=q.teamList;o.s=q.seasonList;
      const e=sanitizeG({version:14,trainers:[],db:{}});o.e=[e.teamList,e.seasonList];
      const pl=cd().players[3];delete pl.seen;o.seen=playerSeenInfo(pl).text;return o;});
    ok(t.a==='Flutlicht · U19'&&t.b==='Flutlicht · FC Musterstadt U19','G: Titel ohne und mit Verein: „'+t.a+'“, „'+t.b+'“');
    ok(J(t.t)==='["U15"]'&&J(t.s)==='["2025/26","2026/27"]'&&J(t.e)==='[["Mannschaft"],["2026/27"]]','G: fehlt die Liste der Mannschaften, gilt, was in den Daten steht: '+J([t.t,t.s,t.e]));
    ok(t.seen==='Nicht geöffnet','G: „'+t.seen+'“ ohne ein Datum der U19');
    const dl=await p.evaluate(async()=>{let n='';const a=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){n=this.download;};loadBackups=()=>[{ts:Date.now(),data:'{}'}];downloadBackup(0);HTMLAnchorElement.prototype.click=a;return n;});
    ok(/^flutlicht-backup-2026-11-07/.test(dl),'G: Datei der Sicherung: '+dl);
    await c.close();
    const src=fs.readFileSync(HTML,'utf8');const left=['Westfalia Herne','44379','fcf-backup','mein-fcf','footy.ai','SEEN_SINCE','z. B. Artem','id="fav"','leere U19'].filter(x=>src.includes(x));
    ok(!left.length,'G: keine Reste im Code: '+left.join(', '));}

  // ── H: layout ──
  for(const [vp,tag] of [[PC,'1536×864'],[{width:1366,height:657},'1366×657'],[{width:1000,height:800},'1000×800'],[PH,'Handy']]){const ph=vp===PH;
    const {c,p}=await page(vp,new Date('2026-12-01T10:00:00+01:00'));await p.evaluate(setupTrainer);await p.evaluate(()=>{document.getElementById('homeOverlay').style.display='';homeOpen();hxRender();});await p.waitForTimeout(300);
    const g=await p.evaluate(()=>{const R=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(x=>Math.round(x));};return {hero:R('.hx-a-hero'),last:R('.hx-a-last'),week:R('.hx-a-week'),flags:R('.hx-a-flags'),m:document.querySelectorAll('.hx-a-match').length};});
    if(!ph)ok(g.m===0&&g.last[0]===g.hero[0]&&g.last[2]===g.hero[2],'H '+tag+': nichts mehr geplant – „Letzte Woche“ füllt die Zeile, kein Loch '+J([g.hero,g.last]));
    else{const order=[g.hero,g.week,g.flags,g.last],gap=[1,2,3].map(i=>order[i][1]-order[i-1][3]);ok(g.m===0&&gap.every(x=>x===gap[1]),'H Handy: gleiche Abstände, wenn nichts mehr geplant ist: '+gap);}
    if(!ph)for(const nm of ['U19','Herren','1. Mannschaft','Spielgemeinschaft U17 Juniorinnen']){
      const n=await p.evaluate(nm=>{document.getElementById('hxTeamLbl').textContent=nm;const nav=document.getElementById('hxNav').getBoundingClientRect(),B=[...document.querySelectorAll('.hx-ctx button')].map(x=>x.getBoundingClientRect());const l=document.getElementById('hxTeamLbl');
        const foot=document.querySelector('#hxNav .hx-user')||document.querySelector('#hxNav').lastElementChild;return {r:Math.max(...B.map(x=>x.right))<=nav.right-8,row:Math.abs(B[0].top-B[1].top)<2,w:B.map(x=>Math.round(x.width)),foot:foot.getBoundingClientRect().bottom<=innerHeight+1,cut:l.scrollWidth>l.clientWidth+1};},nm);
      const two=nm!=='U19'&&nm!=='Herren';
      ok(n.r&&n.foot&&n.row===!two&&(two?n.w[0]===n.w[1]:Math.abs(n.w[0]-n.w[1])<=1),'H '+tag+': „'+nm+'“ links '+(two?'in eigener Zeile':'neben der Saison')+(n.cut?', gekürzt':'')+' '+J(n));}
    await c.close();}
  await b.close();console.log(fails?fails+' FEHLER':'alles gut');process.exit(fails?1:0);})();
