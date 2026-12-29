// „Rückgängig“ mit einer voll gefüllten Mannschaft (die aus der Demo, dazu Fotos): Jeder eigene
// Schritt bleibt zurücknehmbar, wenn sein Echo vom Server kommt – auch auf einem Gerät, das die
// Fotos noch nicht geladen hat. Erst eine Änderung von jemand anderem räumt die Schritte weg.
// node tools/tests/t_reich186.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 for(const lateMedia of [false,true]){const tag=lateMedia?'ohne geladene Fotos, ':'';const c=await b.newContext({viewport:{width:1280,height:860},timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);await p.evaluate(`(${installFake.toString()})()`);await p.evaluate(`window.startSync=${startSync.toString()}`);await p.clock.resume();
  await p.evaluate(late=>{
    const g=_demoData();delete g.__dp;const D=g.db['U19__'+g.seasonList[0]];window.PIC=n=>'data:image/jpeg;base64,'+String(n).repeat(3000);
    D.players[0].photo=PIC('A');D.players[3].photo=PIC('B');g.clubLogo=PIC('C');g.heroPhoto=PIC('D');g.pubCleanedAt=1;
    UI.currentTeam='U19';UI.currentSeason=g.seasonList[0];
    // the diagnosis: what differs when a state comes in
    window.__L=[];const o=window._fbForeign;if(o)_fbForeign=function(enc){const r=o(enc),d=[];const walk=(a,b,path)=>{if(d.length>8||_fbEq(a,b))return;const oa=a&&typeof a==='object',ob=b&&typeof b==='object';if(!oa||!ob){d.push(path+': '+String(JSON.stringify(a)).slice(0,70)+' <> '+String(JSON.stringify(b)).slice(0,70));return;}for(const k of new Set([...Object.keys(a),...Object.keys(b)]))walk(a[k],b[k],path+'/'+k);};if(r&&_fbBase)for(const k of new Set([...Object.keys(_fbBase),...Object.keys(enc)]))if(!/^(_|auditLog|notif)/.test(k))walk(_fbBase[k],enc[k],k);window.__L.push({r,d});return r;};
    window.__E=JSON.stringify(fbEncode(g));   // fills MEDIA, too
    const M=JSON.parse(JSON.stringify(MEDIA)),enc=JSON.parse(JSON.stringify(g));
    if(late){   // a device that has never loaded the photos: they come a moment later
      const F=window.__FB;startSync({server:enc,local:enc});MEDIA.photos={};MEDIA.rev={};_mediaDirty={};F.tree.fcf_data=JSON.parse(window.__E);F.tree.fcf_media=M;G=sanitizeG(fbDecode(F.get('fcf_data')));_bootJSON=JSON.stringify(G);window.__before=!!G.db['U19__'+g.seasonList[0]].players[3].photo;
    }else{startSync({server:enc,local:enc});window.__FB.tree.fcf_media=M;window.__before=true;}
  },lateMedia);
  await p.waitForTimeout(3200);const pic=await p.evaluate(()=>[window.__before,!!cd().players[3].photo,!!cd().players[0].photo]);ok(pic[0]===!lateMedia&&pic[1]&&pic[2],tag+'die Fotos sind da ('+J(pic)+')');await p.evaluate(()=>{_fbConnState='connected';_acctUser={uid:'t'};window.__L.length=0;undoStack.length=0;redoStack.length=0;updateUndoBtns();});
  const step=async(name,fn,arg)=>{const r0=await p.evaluate(()=>undoStack.length);const err=await p.evaluate(fn,arg).then(()=>'',e=>e.message.split('\n')[0]);await p.waitForTimeout(2300);const r=await p.evaluate(()=>({n:undoStack.length,L:window.__L.splice(0).filter(x=>x.r)}));ok(!err&&r.n===r0+1&&!r.L.length,tag+name+' ('+r0+' → '+r.n+(err?' '+err:'')+(r.L.length?' '+J(r.L).slice(0,700):'')+')');};
  const si=await p.evaluate(()=>{const n=Date.now();const D=cd();const ix=D.sessions.map((s,i)=>i);return {past:ix.filter(i=>D.sessions[i].type==='training'&&_rpeStartMs(D.sessions[i])<n).pop(),next:ix.find(i=>D.sessions[i].type==='training'&&_rpeStartMs(D.sessions[i])>n),match:ix.filter(i=>D.sessions[i].type==='match'&&_rpeStartMs(D.sessions[i])<n).pop(),mnext:ix.find(i=>D.sessions[i].type==='match'&&_rpeStartMs(D.sessions[i])>n)};});
  await step('Anwesenheit',s=>maSetStatus(2,s,0),si.past);
  await step('Notiz am Training',s=>{snap();cd().sessions[s].note='Platz 2';saveG();},si.next);
  await step('Foto eines Spielers',()=>{snap();cd().players[5].photo=PIC('E');saveG();});
  await step('Foto entfernt',()=>{snap();const q=cd().players[3];q.photo=null;delete q._mid_photo;saveG();});
  await step('Spieler hinzugefügt',()=>{openM('moAddPlayer');document.getElementById('newName').value='Tim Neu';addPlayer();});
  await step('Termin abgesagt',s=>{snap();cd().sessions[s].cancelled=true;saveG();},si.next);
  await step('Aufstellung gespeichert',s=>{openLineupPlanner(s);const k=Object.keys(lpState.slots)[0];const keep=lpState.slots[k];delete lpState.slots[k];lpSave();document.getElementById('moLineup').classList.remove('open');_lpOpenSnap=null;},si.mnext);
  await step('Saisonkader gespeichert',()=>{openSeasonLineup();const ks=Object.keys(slpState.slots);if(ks.length)slpState.slots[ks[0]]=[];slpSave();document.getElementById('moSeasonLineup').classList.remove('open');});
  await step('Regel der Mannschaft',()=>absSet('m','anruf'));
  const n=await p.evaluate(()=>{let k=0;while(undoStack.length){undo();k++;}return k;});await p.waitForTimeout(2500);const z=await p.evaluate(()=>({p:cd().players.some(q=>q.name==='Tim Neu'),ph:!!cd().players[3].photo,srv:[0,3,5].map(i=>!!__FB.get('fcf_data/db/'+(ck().replace('/','__SL__'))+'/players/v/'+i+'/photo'))}));ok(n===9&&!z.p&&z.ph&&J(z.srv)==='[true,true,false]',tag+'alles der Reihe nach zurück ('+n+', '+J(z)+')');
  await p.evaluate(()=>{snap();cd().players[1].nr=88;saveG();});await p.waitForTimeout(2300);await p.evaluate(()=>{const k='fcf_data/db/'+ck().replace('/','__SL__')+'/players/v/6';const x=__FB.get(k);x.note='vom Handy';__FB.remote(k,x);});await p.waitForTimeout(500);ok(await p.evaluate(()=>undoStack.length===0&&cd().players[6].note==='vom Handy'),'ein anderer ändert etwas: kein Schritt zurück darüber hinweg');
  ok(!errs.length,'keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
