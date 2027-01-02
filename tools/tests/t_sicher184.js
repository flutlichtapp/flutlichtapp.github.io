// Was Daten zurückholt: Backups (Einstellungen → Backups) und Papierkorb. Bis 1.2.183
// lief nichts davon in einem Test (backup/t_backup.mjs ging am 11.11. verloren), und
// drei Dinge gingen nicht: „⬇“ und „✎“ ab dem vierten Backup taten nichts, „Rückgängig“
// nach dem Wiederherstellen ließ den Eintrag doppelt zurück, und ein Spieler kam mit
// verschobener Anwesenheit zurück, wenn inzwischen Termine dazugekommen waren.
// node tools/tests/t_sicher184.js [index.html] [Teile, z. B. BC]
const fs=require('fs');const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
const part=x=>!process.argv[3]||process.argv[3].includes(x);let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify,wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
 const page=async(vp,prep)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE',acceptDownloads:true});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);await p.evaluate(`(${setupTrainer.toString()})({})`);await p.evaluate(`(${installFake.toString()})()`);await p.evaluate(`window.startSync=${startSync.toString()}`);await p.clock.resume();
  await p.evaluate(()=>{window.__q=[];window.__ans=[];window.alert=m=>{window.__q.push('! '+m);};window.confirm=m=>{window.__q.push('? '+m);return window.__ans.length?window.__ans.shift():true;};window.prompt=m=>{window.__q.push('> '+m);return window.__ans.length?window.__ans.shift():'';};
   G.pubCleanedAt=1;document.getElementById('homeOverlay').style.display='';hxGo('home');});
  await p.evaluate(`(${prep.toString()})()`);await p.evaluate(()=>startSync({server:G,local:G}));await wait(400);await p.evaluate(()=>{_fbConnState='connected';});return {c,p};};
 const q=p=>p.evaluate(()=>window.__q.splice(0));const ans=(p,...a)=>p.evaluate(a=>{window.__ans=a;},a);
 const srv=p=>p.evaluate(()=>{const g=fbDecode(__FB.get('fcf_data'))||{},D=(g.db||{})['U19__2026/27']||{players:[],sessions:[]};return {pl:D.players.length,se:D.sessions.length,teams:(g.teamList||[]).join(),trash:(g.trash||[]).length};});
 const bks=p=>p.evaluate(()=>Object.values(__FB.get('__backups')||{}).map(b=>[b.kind,b.label,b.note||'']));
 const list=p=>p.evaluate(()=>[...document.querySelectorAll('#backup-list > div')].map(e=>e.innerText.replace(/\s+/g,' ').replace(/ ✎.*/,'')));
 const PC={width:1440,height:900},PH={width:393,height:851};

 // ── A: backups ──
 // six on the server, the device keeps only the last three: 1 = yesterday … 6
 if(part('A')){const {c,p}=await page(PC,()=>{const keep=JSON.stringify(G);window.__bk=[1,2,3,4,5,6].map(n=>{G=JSON.parse(keep);const D=G.db['U19__2026/27'];if(n>3)D.players.splice(12,3);const e=_buildBackupEntry({kind:n%2?'auto':'pre-op',preOpLabel:'Probe '+n});e.ts=Date.now()-n*864e5;e.label='Probe '+n;return e;});G=JSON.parse(keep);});
  await p.evaluate(()=>{__FB.tree.__backups=window.__bk;});
  await p.evaluate(()=>openBackupModal());await wait(500);let L=await list(p);
  ok(L.length===6&&/Probe 1/.test(L[0])&&/Probe 6/.test(L[5])&&await p.evaluate(()=>loadBackups().length)===3,'Backups: alle sechs vom Server stehen da, das Gerät merkt sich drei');
  ok(/Probe 1 Täglich/.test(L[0])&&/15 Spieler/.test(L[0])&&/12 Spieler/.test(L[4]),'… mit Art, Zeit und Inhalt („'+L[4]+'“)');
  // the fifth: note, download
  const btn=(n,t)=>p.locator('#backup-list > div').nth(n-1).locator('button'+t);
  await ans(p,'Vor dem Turnier');await btn(5,'[title^="Notiz"]').click();await wait(200);let B=await bks(p);
  ok(B[4][1]==='Probe 5'&&B[4][2]==='Vor dem Turnier'&&B.filter(x=>x[2]).length===1,'… Notiz am fünften: steht am fünften, auf dem Server ('+J(B.map(x=>x[2]))+')');
  const dl=await Promise.all([p.waitForEvent('download',{timeout:3000}).catch(()=>null),btn(5,'[title^="Als JSON"]').click()]);const f=dl[0]&&JSON.parse(fs.readFileSync(await dl[0].path(),'utf8'));
  ok(f&&f.db['U19__2026/27'].players.length===12&&/^flutlicht-backup-2026-11-0\d/.test(dl[0].suggestedFilename()),'… herunterladen: das fünfte mit 12 Spielern ('+(dl[0]?dl[0].suggestedFilename():'nichts')+')');
  // one by hand, with a photo in the data
  await p.evaluate(()=>{const P=cd().players[3];P.photo='data:image/jpeg;base64,'+'A'.repeat(4000);MEDIA.photos.m3=P.photo;P._mid_photo='m3';});
  await ans(p,'Stand vor der Pause');await p.locator('#set-host-backup button',{hasText:'Backup erstellen'}).click();await wait(300);B=await bks(p);const d0=await p.evaluate(()=>{const x=JSON.parse(Object.values(__FB.get('__backups'))[0].data).db['U19__2026/27'].players[3];return [x.photo===undefined,x._mid_photo];});
  ok(B.length===7&&B[0][0]==='manual'&&B[0][2]==='Stand vor der Pause'&&J(d0)==='[true,"m3"]'&&(await q(p)).some(x=>/Backup erstellt/.test(x)),'„Backup erstellen“: oben in der Liste und auf dem Server, die Fotos nur als Verweis');
  // delete one: asks, takes exactly that one
  await ans(p,false);await btn(4,'.tr-del').click();await wait(150);ok((await bks(p)).length===7,'löschen: „Abbrechen“ lässt es stehen');
  await btn(4,'.tr-del').click();await wait(250);B=await bks(p);ok(B.length===6&&!B.some(x=>x[1]==='Probe 3')&&(await list(p)).length===6&&(await q(p)).some(x=>/„?"?Probe 3/.test(x)),'… sonst genau dieses ('+J(B.map(x=>x[1].slice(0,8)))+')');
  // files
  const put=async(name,txt)=>{await p.setInputFiles('#bk-import-input',{name,mimeType:'application/json',buffer:Buffer.from(txt)});await wait(350);};
  await put('kaputt.json','{"db":');ok((await bks(p)).length===6&&(await q(p)).some(x=>/Ungültige JSON-Datei/.test(x)),'Datei: eine kaputte wird abgelehnt');
  await ans(p,false);await put('rezept.json','{"zutaten":["Mehl"]}');ok((await bks(p)).length===6&&(await q(p)).some(x=>/sieht nicht wie ein gültiges Backup aus/.test(x)),'… eine fremde: fragt, „Abbrechen“ nimmt sie nicht');
  await put('rezept.json','{"zutaten":["Mehl"]}');await put('stand.json',J(f));B=await bks(p);ok(B.length===8&&/^Import: stand\.json/.test(B[0][1])&&/^Import: rezept\.json/.test(B[1][1]),'… angenommen stehen sie in der Liste');await q(p);
  // loading a file that is no backup must never replace the team
  const s0=await srv(p);await btn(2,':has-text("Laden")').click();await wait(400);const s1=await srv(p);ok(J(s0)===J(s1)&&s1.pl===15&&(await bks(p)).length===8&&(await q(p)).some(x=>/keine Mannschaft/.test(x)),'„Laden“ bei der fremden Datei: wird abgelehnt, die Mannschaft bleibt ('+J(s1)+')');
  // load: cancel, then for real
  await ans(p,false);await btn(1,':has-text("Laden")').click();await wait(300);const t0=(await q(p)).join('\n');ok((await srv(p)).pl===15&&/Spieler 15 → 12/.test(t0)&&/Der aktuelle Stand wird vor dem Laden automatisch gesichert/.test(t0),'„Laden“: sagt vorher, was sich ändert (Spieler 15 → 12), „Abbrechen“ ändert nichts');
  await btn(1,':has-text("Laden")').click();await wait(1800);const s2=await srv(p);B=await bks(p);const bef=await p.evaluate(()=>JSON.parse(Object.values(__FB.get('__backups'))[0].data).db['U19__2026/27'].players.length);
  ok(s2.pl===12&&await p.evaluate(()=>cd().players.length===12&&cd().players[3].photo&&cd().players[3].photo.length>4000||cd().players[3].photo===undefined)&&B[0][0]==='pre-restore'&&bef===15,'… geladen: 12 Spieler hier und auf dem Server, der Stand davor liegt als Backup daneben („'+B[0][1]+'“)');
  ok(await p.evaluate(()=>G.auditLog[G.auditLog.length-1].action)==='Backup wiederhergestellt','… und steht im Verlauf');
  // the way back, with the photo
  await btn(1,':has-text("Laden")').click();await wait(1800);ok((await srv(p)).pl===15&&await p.evaluate(()=>(cd().players[3].photo||'').length>4000),'… und wieder zurück: 15 Spieler, das Foto ist wieder da');await q(p);
  // no safety copy → a second question
  await p.evaluate(()=>{const r=fbDb.ref;window.__ref=r;const bad=x=>Object.assign({},x,{transaction:(f,cb)=>{cb(new Error('weg'),false,null);return Promise.reject(new Error('weg')).catch(()=>{});}});const fr=fbRef;fbRef={...fr,on:fr.on,off:fr.off,once:fr.once,set:fr.set,update:fr.update,child:fr.child,parent:{child:k=>k==='__backups'?bad(fbDb.ref('__backups')):fbDb.ref(k)}};});
  await ans(p,true,false);await btn(2,':has-text("Laden")').click();await wait(900);const t1=await q(p);ok((await srv(p)).pl===15&&t1.some(x=>/konnte nicht bestätigt werden/.test(x)),'… geht die Sicherung nicht, fragt es noch einmal; „Abbrechen“ lässt alles, wie es ist');
  ok(!p.errs.length,'Backups: keine Fehler '+p.errs.join(' | '));await c.close();}

 // ── B: recycle bin, on the phone: an open list keeps its training ──
 if(part('B')){const {c,p}=await page(PH,()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='So 25.10');Object.assign(D.sessions[i],{comments:[{id:'n1',text:'Gute zweite Hälfte',author:'Ole Test',ts:1}],hg:2,ag:1});G.matchLineups=G.matchLineups||{};G.matchLineups[_mlKey('U19','2026/27',i)]={fmt:'4-3-3',slots:{a:3,b:4},subs:[5]};G.matchLineups[_mlKey('U19','2026/27',D.sessions.findIndex(s=>s.date==='So 15.11'))]={fmt:'4-4-2',slots:{a:6},subs:[]};D.players[3].rpe=[];D.players[3].rpe[i]=6;D.players[3].goals=[];D.players[3].goals[i]=2;});
  const ix=d=>p.evaluate(d=>cd().sessions.findIndex(s=>s.date===d),d);const yes=async()=>{await wait(250);await p.click('#mcd-confirm');await wait(400);};
  const state=()=>p.evaluate(()=>{const D=cd(),so=v=>Array.isArray(v)?v.map(so):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,so(v[k])])):v;
   return JSON.stringify([so(D.sessions),D.players.map(x=>[x.name,x.s,x.rpe||null,x.goals||null]),Object.entries(G.matchLineups).map(([k,l])=>[k,so(Object.assign({},l,{season:0}))]).sort()]);});
  const base=await state();const so=await ix('So 25.10');await p.evaluate(d=>{hxGo('table');maSelectSession(d);},await ix('Di 10.11'));await wait(200);const head=()=>p.evaluate(()=>{const s=cd().sessions[_maSelectedSi];return s&&s.date;});
  await p.evaluate(si=>{delSess(si);},so);await yes();ok(await ix('So 25.10')===-1&&await head()==='Di 10.11'&&(await srv(p)).trash===1,'Papierkorb: Spiel gelöscht, die offene Liste bleibt beim Training am 10.11.');
  // undo brings it back and takes the entry out of the bin
  await p.evaluate(()=>undo());await wait(300);const u=await p.evaluate(()=>(G.trash||[]).length);ok(await state()===base&&u===0,'„Rückgängig“: wieder da – und nicht zugleich im Papierkorb ('+u+')');
  await p.evaluate(si=>{delSess(si);},so);await yes();await p.evaluate(()=>openTrash());await wait(300);const tx=await p.evaluate(()=>document.getElementById('trash-list').innerText.replace(/\s+/g,' '));ok(/So 25\.10/.test(tx)&&/Gelöscht von Admin/.test(tx)&&/noch 30 Tage/.test(tx),'… im Papierkorb: was, wer, wie lange noch („'+tx.slice(0,70)+'…“)');
  await p.locator('#trash-list .bp-re').first().click();for(let i=0;i<30&&(await srv(p)).trash!==0;i++)await wait(100);ok(await state()===base&&await head()==='Di 10.11'&&(await srv(p)).trash===0,'„Wiederherstellen“: an derselben Stelle, mit Anwesenheit, Aufstellung, Notiz, Bewertung und Toren; die offene Liste bleibt beim 10.11. ('+await head()+')');
  await p.evaluate(()=>undo());await wait(300);const v=await p.evaluate(()=>[cd().sessions.some(s=>s.date==='So 25.10'),(G.trash||[]).length]);ok(J(v)==='[false,1]','… „Rückgängig“ danach: wieder im Papierkorb und nur dort ('+J(v)+')');await p.evaluate(()=>redo());await wait(200);
  // a player, and trainings that came and went in the meantime
  const pl=await p.evaluate(()=>{const D=cd(),o={};D.sessions.forEach((s,i)=>{o[s.date+s.type]=D.players[3].s[i];});return {n:D.players[3].name,o};});
  await p.evaluate(()=>{delPlayer(3);});await yes();ok(await p.evaluate(()=>cd().players.length)===14&&(await bks(p)).some(x=>/Spieler-Löschung: Max Neumann/.test(x[1])),'Spieler gelöscht: vorher ein Backup');
  await p.evaluate(()=>{const D=cd();insertSorted(D,{date:'Mi 09.09',month:'Sep',type:'training',focus:'',time:'18:30',duration:90});const i=D.sessions.findIndex(s=>s.date==='Fr 02.10');D.sessions.splice(i,1);D.players.forEach(x=>_sessRemoveAt(x,i));saveG();render();openTrash();});await wait(200);
  await p.locator('#trash-list .bp-re').first().click();await wait(500);
  const r=await p.evaluate(o=>{const D=cd(),x=D.players[D.players.length-1];return {n:x.name,len:x.s.length===D.sessions.length,bad:D.sessions.filter((s,i)=>s.date!=='Mi 09.09'&&x.s[i]!==o[s.date+s.type]).length,neu:x.s[D.sessions.findIndex(s=>s.date==='Mi 09.09')],rpe:(x.rpe||[])[D.sessions.findIndex(s=>s.date==='So 25.10')],goals:(x.goals||[])[D.sessions.findIndex(s=>s.date==='So 25.10')]};},pl.o);
  ok(r.n===pl.n&&r.len&&r.bad===0&&r.neu===3&&r.rpe===6&&r.goals===2,'… zurück: jeder Eintrag beim richtigen Termin, auch wenn inzwischen einer dazukam und einer wegfiel ('+J(r)+')');
  // twice the same name and number
  await p.evaluate(()=>{const x=cd().players.find(q=>q.name==='Finn Wolf');_trashAdd(_trashSnapPlayer(x,ck()));saveG(false);renderTrash();});await p.locator('#trash-list .bp-re').first().click();await wait(400);const nn=await p.evaluate(()=>cd().players.map(x=>x.name).filter(n=>/Finn/.test(n)));ok(J(nn)==='["Finn Wolf","Finn Wolf (wiederhergestellt)"]','ein Name, den es wieder gibt, wird gekennzeichnet');
  // for good
  await p.evaluate(()=>{const x=cd().players[0];['A','B','C'].forEach(n=>{const t=_trashSnapPlayer(x,ck());t.label='Probe '+n;_trashAdd(t);});G.trash[G.trash.length-1].deletedAt-=0;saveG(false);renderTrash();});
  await q(p);await ans(p,false);await p.locator('#trash-list .tr-del').first().click();await wait(150);const k0=(await srv(p)).trash;await p.locator('#trash-list .tr-del').first().click();await wait(400);ok(await p.evaluate(()=>G.trash.length)===2&&k0>=0,'„Endgültig löschen“: fragt, nimmt genau einen');
  await p.locator('#set-host-trash button',{hasText:'Alles leeren'}).click();await wait(500);ok(await p.evaluate(()=>G.trash.length)===0&&(await bks(p)).some(x=>/Papierkorb geleert \(2\)/.test(x[1]))&&/Papierkorb ist leer/.test(await p.evaluate(()=>document.getElementById('trash-list').innerText)),'„Alles leeren“: vorher ein Backup, dann leer');
  // 30 days; a team that is gone
  await p.evaluate(()=>{const x=cd().players[0],t=_trashSnapPlayer(x,'Alte U17__2025/26');_trashAdd(_trashSnapPlayer(x,ck()));G.trash[0].deletedAt=Date.now()-31*864e5;_trashAdd(t);openTrash();});await wait(200);const n30=await p.evaluate(()=>G.trash.map(t=>t.teamName).join());await q(p);const n0=await p.evaluate(()=>cd().players.length);await p.locator('#trash-list .bp-re').first().click();await wait(250);
  ok(n30==='Alte U17'&&(await q(p)).some(x=>/existiert nicht mehr/.test(x))&&await p.evaluate(()=>G.trash.length)===1&&await p.evaluate(()=>cd().players.length)===n0,'nach 30 Tagen weg; gibt es die Mannschaft nicht mehr, bleibt der Eintrag liegen');
  ok(!p.errs.length,'Papierkorb: keine Fehler '+p.errs.join(' | '));await c.close();}

 // ── C: several players at once ──
 if(part('C')){const {c,p}=await page(PC,()=>{const i=cd().sessions.findIndex(s=>s.date==='So 15.11');G.matchLineups=G.matchLineups||{};G.matchLineups[_mlKey('U19','2026/27',i)]={fmt:'4-3-3',slots:{a:2,b:5,c:9},subs:[4,12]};window.__mi=i;});
  await p.evaluate(()=>{hxGo('team');});await wait(300);const names=await p.evaluate(()=>cd().players.map(x=>x.name));
  await p.evaluate(()=>{toggleMultiSelectMode();[2,4,7].forEach(pi=>multiSelectToggle(pi));bulkDeletePlayers();});await wait(300);const t=await p.evaluate(()=>document.getElementById('moConfirmDestructive').innerText.replace(/\s+/g,' '));await p.click('#mcd-confirm');await wait(500);
  const r=await p.evaluate(()=>({n:cd().players.map(x=>x.name),lu:G.matchLineups[_mlKey('U19','2026/27',window.__mi)],tr:G.trash.length}));const nm=i=>r.n[i];
  ok(/3 Spieler löschen\?/.test(t)&&r.n.length===12&&!['Tom Berg','Finn Wolf','Jonas Kraus'].some(x=>r.n.includes(x))&&r.tr===3,'mehrere auf einmal: genau die drei, alle im Papierkorb');
  ok(!('a' in r.lu.slots&&r.lu.slots.a!=null)&&nm(r.lu.slots.b)===names[5]&&nm(r.lu.slots.c)===names[9]&&r.lu.subs.length===1&&nm(r.lu.subs[0])===names[12],'… in der Aufstellung stehen die übrigen weiter auf ihren Plätzen ('+J(r.lu)+')');
  await p.evaluate(()=>undo());await wait(300);const u=await p.evaluate(()=>({n:cd().players.map(x=>x.name),lu:G.matchLineups[_mlKey('U19','2026/27',window.__mi)],tr:(G.trash||[]).length}));ok(J(u.n)===J(names)&&J(u.lu.slots)==='{"a":2,"b":5,"c":9}'&&u.tr===0,'„Rückgängig“: alle drei wieder da, mit ihren Plätzen');
  ok(!p.errs.length,'mehrere: keine Fehler '+p.errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
