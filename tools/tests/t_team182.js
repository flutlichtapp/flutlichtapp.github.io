// 1.2.182 (Artem 28.12.: «Давай» — claude/anderer-verein.md, 2.5 and 2.7, and
// what turned up on the way):
//  • each team has its own Titelbild (one for all teams until 1.2.181); a
//    removed one stays removed (its media id stayed behind, so every device
//    put the picture back at the next start)
//  • a new team starts with general Schwerpunkte, not the U19's „Zone 1–3“
//  • another team or season chosen on the left: open pages, the settings and a
//    panel still belonged to the old one — a tap there went to whoever had the
//    same number in the new one
// node tools/tests/t_team182.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const J=JSON.stringify;
// runs in the page: a picture (JPEG data URL) that differs by seed
const pic=seed=>{const c=document.createElement('canvas');c.width=600;c.height=300;const x=c.getContext('2d');for(let i=0;i<600;i+=6)for(let k=0;k<300;k+=6){x.fillStyle='rgb('+((i*seed+k)%256)+','+((k*3+seed*40)%256)+','+((i+k*seed)%256)+')';x.fillRect(i,k,6,6);}return c.toDataURL('image/jpeg',.8);};
(async()=>{const b=await chromium.launch();
  const open=async(vp,opt)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();
    p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
    await p.evaluate(`(${setupTrainer.toString()})(${J(opt||{})})`);await p.evaluate(`window.pic=(${pic.toString()})`);return {c,p};};
  const online=async p=>{await p.evaluate(`(${installFake.toString()})()`);await p.evaluate(()=>{G.pubCleanedAt=1;window.__g=JSON.parse(JSON.stringify(G));startPresence=()=>{};modifyBackups=()=>Promise.resolve();});
    await p.evaluate(`(${startSync.toString()})({server:window.__g,local:window.__g})`);await p.waitForTimeout(600);};
  const bg=p=>p.evaluate(()=>{hxGo('home');hxRender();const e=document.getElementById('hxHome');return {has:e.classList.contains('hx-has-hero'),v:e.style.getPropertyValue('--hx-hero')};});
  const inSet=p=>p.evaluate(()=>{_setLogoSync();const g=i=>document.getElementById(i);return {pv:g('setHeroPrev').style.backgroundImage,btn:g('setHeroPick').textContent,del:g('setHeroDel').style.display!=='none'};});

  // ── A: one team with the picture there was — nothing changes by itself ──
  let {c,p}=await open({width:1536,height:864});
  await p.evaluate(()=>{G.heroPhoto=window.p1=pic(1);});
  await online(p);
  const srv=()=>p.evaluate(()=>{const t=__FB.get('fcf_data'),d=t.db||{};const f=k=>{const r=d[k]||{};return r.heroPhoto?(r.heroPhoto.__media||'?'):null;};return {all:t.heroPhoto?t.heroPhoto.__media:null,allId:t._mid_heroPhoto||null,u19:f('U19__rules'),u19id:(d['U19__rules']||{})._mid_heroPhoto||null,u15:f('U15__rules')};});
  let a=await bg(p),s=await srv();
  ok(a.has&&a.v.includes('data:image/jpeg')&&!!s.all&&!s.u19,'A: das bisherige Titelbild steht auf der Übersicht, in den Daten wie bisher');
  const id0=s.all;
  // ── B: a second team ──
  await p.evaluate(()=>{window.__m0=JSON.stringify(Object.keys(MEDIA.photos));document.getElementById('newTeam').value='U15';addTeam();});await p.waitForTimeout(3500);
  s=await srv();
  ok((await p.evaluate(()=>UI.currentTeam))==='U15'&&!(await bg(p)).has,'B: neue Mannschaft „U15“: ohne Titelbild');
  ok(!s.all&&!s.allId&&s.u19===id0&&s.u19id===id0&&!s.u15&&await p.evaluate(()=>JSON.stringify(Object.keys(MEDIA.photos))===window.__m0),'B: das bisherige gehört jetzt der U19 – dieselbe Datei, nichts neu hochgeladen');
  let q=await inSet(p);
  ok(!q.pv&&q.btn==='Hinzufügen'&&!q.del,'B: in den Einstellungen der U15: „Hinzufügen“');
  await p.evaluate(()=>switchTeam('U19'));await p.waitForTimeout(150);
  ok((await bg(p)).v===a.v,'B: die U19 zeigt ihres');
  // ── C: a picture for the U15, through the file dialog ──
  await p.evaluate(()=>{switchTeam('U15');hxGo('settings');settingsShow('team');});await p.waitForTimeout(250);
  const buf=Buffer.from((await p.evaluate(()=>pic(2))).split(',')[1],'base64');
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#setHeroPick')]);await fc.setFiles({name:'u15.jpg',mimeType:'image/jpeg',buffer:buf});await p.waitForTimeout(3500);
  s=await srv();q=await inSet(p);
  ok(!!s.u15&&s.u15!==id0&&s.u19===id0,'C: Bild für die U15 hochgeladen: eigene Datei, die der U19 bleibt');
  ok(q.pv.includes('data:image')&&q.btn==='Ändern'&&q.del,'C: Einstellungen zeigen es: „Ändern“ und „Entfernen“');
  const v15=(await bg(p)).v;await p.evaluate(()=>switchTeam('U19'));const v19=(await bg(p)).v;
  ok(v15!==v19&&v19===a.v,'C: zwei Mannschaften, zwei Bilder');
  ok(await p.evaluate(()=>{const x=G.auditLog[G.auditLog.length-1];return x.action==='Titelbild geändert'&&x.target==='U15';}),'C: im Verlauf mit der Mannschaft');
  // another device: only markers in the data, the bytes from the media store
  const far=await p.evaluate(()=>{const raw=__FB.get('fcf_data'),m=__FB.get('fcf_media');const n=JSON.stringify(raw).length;const g=fbDecode(raw);return {n,ph:Object.keys((m&&m.photos)||{}).length,u15:(g.db['U15__rules'].heroPhoto||'').length,u19:(g.db['U19__rules'].heroPhoto||'').length};});
  ok(far.u15>1500&&far.u19>1500&&far.ph>=1&&far.n<400000,'C: auf dem Server steht im Datenstand nur der Verweis ('+Math.round(far.n/1024)+' KB), das Bild daneben');

  // ── D: two teams that share the old picture ──
  await p.evaluate(()=>{const t=['U19','U15'];t.forEach(x=>{delete G.db[x+'__rules'].heroPhoto;delete G.db[x+'__rules']._mid_heroPhoto;});G.heroPhoto=pic(3);delete G._mid_heroPhoto;saveG();});await p.waitForTimeout(3000);
  const D=await p.evaluate(()=>{const o={both:heroOf('U19')===heroOf('U15')&&!!heroOf('U19')};window.p3=heroOf('U19');snap();_heroSet('U15',pic(4));saveG();o.u19=heroOf('U19')===window.p3;o.u15=heroOf('U15')===pic(4);o.ids=[G.db['U19__rules']._mid_heroPhoto,G.db['U15__rules']._mid_heroPhoto];return o;});await p.waitForTimeout(3000);
  const D2=await p.evaluate(()=>{const g=fbDecode(__FB.get('fcf_data'));return {u19:g.db['U19__rules'].heroPhoto===window.p3,u15:g.db['U15__rules'].heroPhoto===pic(4),ids:[g.db['U19__rules']._mid_heroPhoto,g.db['U15__rules']._mid_heroPhoto]};});
  ok(D.both&&D.u19&&D.u15,'D: bisher ein Bild für beide; ändert die U15 ihres, behält die U19 das alte');
  ok(D2.u19&&D2.u15&&D2.ids[0]&&D2.ids[1]&&D2.ids[0]!==D2.ids[1],'D: auf dem Server ebenso, zwei getrennte Dateien');

  // ── E: removed stays removed ──
  await p.evaluate(()=>{switchTeam('U19');homeRemoveHeroPhoto();});await p.waitForTimeout(3000);
  const E=await p.evaluate(()=>{const g=fbDecode(__FB.get('fcf_data'));_mediaReinject(g);return {now:heroOf('U19'),dl:window.__dl[window.__dl.length-1],far:(g.db['U19__rules']||{}).heroPhoto||g.heroPhoto||'',u15:!!g.db['U15__rules'].heroPhoto};});
  ok(!E.now&&/Titelbild von U19 entfernen\?/.test(E.dl)&&!E.far&&E.u15,'E: entfernt – und auf dem nächsten Gerät auch weg, das der U15 bleibt');
  await p.evaluate(()=>undo());await p.waitForTimeout(200);
  ok(await p.evaluate(()=>heroOf('U19')===window.p3),'E: Rückgängig holt es zurück');

  // ── F: renamed and deleted teams ──
  const F=await p.evaluate(async()=>{const o={};openM('moAdmin');switchAdminTab('teams');await new Promise(r=>setTimeout(r,200));document.getElementById('atnm_U15').value='C-Junioren';const r=adminRenameTeam('U15');await new Promise(r=>setTimeout(r,700));const k=document.getElementById('mcd-confirm')||document.querySelector('#moConfirmDestructive .btn:not(#mcd-cancel)');if(k)k.click();await r;o.pic=heroOf('C-Junioren')===pic(4);o.foc=G.db['C-Junioren__focuses'];o.old=!!G.db['U15__rules'];closeM('moAdmin');return o;});await p.waitForTimeout(2500);
  ok(F.pic&&!F.old,'F: umbenannt: das Bild zieht mit um');
  ok(!p.errs.length,'keine Fehler (A–F) '+p.errs.join(' | '));
  await c.close();

  // ── G: removed on 1.2.181, where the id stayed: the picture that is there stays, a new start does not bring one back
  // ── H: topics of a new team ──
  ({c,p}=await open({width:1536,height:864}));
  const H=await p.evaluate(()=>{const o={u19:JSON.stringify(teamFoc('U19'))};document.getElementById('newTeam').value='U17';addTeam();o.neu=teamFoc('U17').slice();document.getElementById('adminNewTeam').value='Herren';addTeamAdmin();o.adm=teamFoc('Herren').slice();
    delete G.db['U17__focuses'];o.miss=teamFoc('U17').slice();o.after=JSON.stringify(teamFoc('U19'));return o;});
  const NEU=['Spielaufbau','Pressing','Umschalten','Torabschluss','Standards'];
  ok(J(H.neu)===J(NEU)&&J(H.adm)===J(NEU),'H: neue Mannschaft beginnt mit '+H.neu.join(', '));
  ok(H.u19===H.after&&H.miss[0]==='Zone 1','H: die Liste der U19 bleibt; wo eine gespeicherte fehlt, gilt die alte Vorgabe');

  // ── I: another team while a page is open ──
  await p.evaluate(()=>{const D=JSON.parse(JSON.stringify(G.db['U19__2026/27']));D.players=D.players.slice(0,9);D.players.forEach((q,i)=>{q.name='Junior '+String.fromCharCode(65+i)+'berg';q.nr=50+i;q.confirmToken='u17'+i;q.phone='';});D.sessions.forEach(s=>{if(s.type==='match')s.label='Gast '+s.date.slice(3,5);});G.db['U17__2026/27']=D;
    G.seasonList.push('2025/26');const E=JSON.parse(JSON.stringify(D));E.players=E.players.slice(0,4);E.players.forEach((q,i)=>{q.name='Vorjahr '+i;});E.sessions=[];E.players.forEach(q=>{q.s=[];q.ay=[];});G.db['U19__2025/26']=E;['U17','Herren'].forEach(t=>{if(!G.db[t+'__2025/26'])G.db[t+'__2025/26']={sessions:[],players:[]};});saveG();render();switchTeam('U19');});
  const OLD=/Hoffstedt|Kaya|Neumann|SV Westfeld|SG Heidekamp|TSV Auental/;
  const txt=()=>p.evaluate(()=>[...document.querySelectorAll('.mo.open')].map(m=>m.id+': '+m.innerText.replace(/\s+/g,' ')).join('\n'));
  for(const [k,n] of [['team','Kader'],['cal','Kalender'],['stats','Statistik'],['week','Wochenbericht'],['settings','Einstellungen']]){
    await p.evaluate(()=>{switchTeam('U19');});await p.evaluate(x=>{hxGo(x);if(x==='settings')settingsShow('team');},k);await p.waitForTimeout(350);
    await p.evaluate(()=>switchTeam('U17'));await p.waitForTimeout(450);
    const x=await txt();
    await p.evaluate(()=>hxGo('home'));await p.waitForTimeout(150);await p.evaluate(x=>{hxGo(x);if(x==='settings')settingsShow('team');},k);await p.waitForTimeout(400);
    const y=await txt();
    ok(x===y&&!OLD.test(x)&&x.length>100,'I: '+n+' offen, links die U17 gewählt → die Seite zeigt gleich die U17');
  }
  // the row of the list belongs to the player it names
  await p.evaluate(()=>{switchTeam('U19');hxGo('team');});await p.waitForTimeout(250);await p.evaluate(()=>switchSeason('2025/26'));await p.waitForTimeout(300);
  ok(/Vorjahr 0/.test(await txt())&&!/Hoffstedt/.test(await txt()),'I: andere Saison: ebenso');
  await p.evaluate(()=>switchSeason('2026/27'));
  // ── J: a panel ──
  const Jx=await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),o={};const opened=()=>[...document.querySelectorAll('.mo.hx-panel.open')].map(m=>m.id);
    hxGo('table');openPlayerStats(3);await wait(250);o.a=opened();switchTeam('U17');await wait(250);o.b=opened();switchTeam('U19');
    openSessStats(cd().sessions.findIndex(s=>s.date==='Fr 06.11'));await wait(250);o.c=opened();switchTeam('U17');await wait(250);o.d=opened();
    // unsaved changes: saved where they belong
    switchTeam('U19');openPlayerStats(3);await wait(250);togglePlayerEdit();await wait(120);const f=document.getElementById('ps-e-phone')||document.querySelector('#ps-edit input[type=tel]');o.f=f&&f.id;f.value='0170 5550123';f.dispatchEvent(new Event('input',{bubbles:true}));
    window.__dl.length=0;switchTeam('U17');await wait(250);o.e=opened();o.dl=window.__dl.slice();o.u19=G.db['U19__2026/27'].players[3].phone||'';o.u17=G.db['U17__2026/27'].players[3].phone||'';return o;});
  ok(J(Jx.a)==='["moPlayer"]'&&!Jx.b.length&&J(Jx.c)==='["moSession2"]'&&!Jx.d.length,'J: offenes Profil und offener Termin schließen sich beim Wechsel');
  ok(!Jx.e.length&&Jx.dl.some(x=>/speichern/i.test(x))&&/5550123/.test(Jx.u19.replace(/\s/g,''))&&!Jx.u17,'J: ungespeicherte Änderung im Profil: Rückfrage, gespeichert beim Spieler der U19, nicht bei dem mit derselben Nummer in der U17');
  // ── K: a new team made in the settings ──
  const K=await p.evaluate(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));switchTeam('U19');hxGo('settings');settingsShow('verwaltung');await wait(200);document.getElementById('adminNewTeam').value='D-Jugend';addTeamAdmin();await wait(200);settingsShow('team');await wait(100);
    return {t:document.querySelector('#akBox .ay-h span').textContent,ak:document.getElementById('ak-sel').value,foc:document.getElementById('foc-team-lbl').textContent,disc:document.getElementById('disc-on').checked};});
  ok(K.t==='D-Jugend'&&K.ak==='d'&&K.foc==='D-Jugend'&&K.disc===false,'K: neue Mannschaft in Verwaltung angelegt → „Mannschaft“ zeigt sie, nicht die vorige');
  // ── L: nothing of the picture for the players ──
  const L=await p.evaluate(()=>{_heroSet('U19',pic(5));const x=_pvBuildSync('U19','2026/27');return /heroPhoto/.test(JSON.stringify(x.shared)+JSON.stringify(x.people.map(y=>y.obj)));});
  ok(!L,'L: das Titelbild steht nicht in den Ausschnitten der Spieler');
  ok(!p.errs.length,'keine Fehler (H–L) '+p.errs.join(' | '));
  await c.close();
  await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
