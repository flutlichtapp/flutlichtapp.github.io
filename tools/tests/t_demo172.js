// 1.2.172: Demo mit gespeichertem Saisonkader. Vorher war Saisonkader leer –
// „Aus dem Saisonkader“, Stufen und „Ersatz laut Saisonkader“ zeigten nichts.
// Jetzt: Kaderplan 4-2-3-1, jede Position mindestens doppelt, Elias „lernt“ IV;
// Ali hat für das nächste Spiel abgesagt, steht aber in der gespeicherten
// Aufstellung → Spieltag zeigt „Zu klären“ und „Ersatz laut Saisonkader“.
// Ein Klick auf den Ersatz setzt ihn ein; „Aus dem Saisonkader“ füllt ohne
// Ali, Mats (Urlaub), den Probespieler und den, der die Position lernt.
// Die Stufen bleiben Trainersache (nicht im Ausschnitt der Spieler).
// node tools/tests/t_demo172.js [index.html] [shotdir]
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const {HTML}=require('./fx.js');const out=process.argv[3]||'';
const ROOT=path.resolve(__dirname,'..','..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
  const f=(u==='/'||u==='/index.html')?HTML:path.join(ROOT,u);
  if(!f.startsWith(ROOT)&&f!==HTML){r.writeHead(403);return r.end();}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(b);});});
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const txt=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);return e&&e.offsetParent!==null?e.textContent.replace(/\s+/g,' ').trim():'';},sel);
srv.listen(0,async()=>{const B='http://localhost:'+srv.address().port;
 const b=await chromium.launch();
 for(const vp of [{width:1536,height:864},{width:390,height:844}]){
  const ph=vp.width<500;const tag=ph?'Handy: ':'';
  const c=await b.newContext({viewport:vp,hasTouch:ph,isMobile:ph});
  const fb=[];c.on('request',r=>{if(/firebaseio|firebasedatabase|identitytoolkit|securetoken/.test(r.url()))fb.push(r.url());});
  await c.route(/gstatic\.com/,r=>r.abort());
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERR',e.message);});
  await p.goto(B+'/?demo');await p.waitForTimeout(2500);
  await p.evaluate(()=>{try{_demoWelcomeClose();}catch(e){}});
  // the saved plan
  let r=await p.evaluate(()=>{const pl=_slpLatestPlan();if(!pl)return null;const P=cd().players;
    const sl=fmtSlots(pl.formation,pl.customSlots);
    return {f:pl.formation,min:Math.min(...sl.map(x=>(pl.slots[x.id]||[]).length)),
      eli:_slpLv(P.find(x=>x.name==='Elias Roth'),sl.find(x=>x.id==='cb2')),
      tom:_slpLv(P.find(x=>x.name==='Tom Berg'),sl.find(x=>x.id==='rb')),
      jan:_slpLv(P.find(x=>x.name==='Jan Hoffstedt'),sl.find(x=>x.id==='gk')),
      trial:P.filter(x=>x.trial).some(x=>Object.values(pl.slots).some(a=>a.includes(P.indexOf(x))))};});
  ok(!!r&&r.f==='4-2-3-1'&&r.min>=2,tag+'Saisonkader gespeichert: 4-2-3-1, jede Position mindestens doppelt'+(r?' ('+r.min+')':' (keiner)'));
  ok(!!r&&r.jan==='s'&&r.tom==='k'&&r.eli==='l'&&!r.trial,tag+'Stufen: Stammposition, kann auch, lernt; Probespieler nicht im Plan'+(r?' ('+[r.jan,r.tom,r.eli].join('/')+')':''));
  // the Spieltag for the next match: from the navigation (PC) or the overview card (phone)
  if(ph){await p.evaluate(()=>hxRender());await p.getByRole('button',{name:'Aufstellung',exact:true}).click();}
  else await p.evaluate(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>/^\s*Spieltag\s*$/.test(x.textContent)&&x.offsetParent);b.click();});
  await p.waitForTimeout(900);
  r=await p.evaluate(()=>{const D=cd(),n=Date.now(),nm=D.sessions.findIndex(s=>s.type==='match'&&_rpeStartMs(s)>n);return {si:lpState.sessIdx,nm,ali:D.players.findIndex(x=>x.name==='Ali Kaya'),leon:D.players.findIndex(x=>x.name==='Leon Schulz')};});
  const S=r;
  ok(S.si===S.nm&&S.nm>=0,tag+'Spieltag öffnet das nächste Spiel');
  const ers=await txt(p,'#lp-ers-bar');
  ok(/Ersatz laut Saisonkader/.test(ers)&&/IV/.test(ers)&&/Ali nicht dabei/.test(ers)&&/Leon kann auch/.test(ers),tag+'„Ersatz laut Saisonkader“: IV · Ali nicht dabei → Leon (kann auch) ['+ers+']');
  // the notes sit left of the field on a PC and above it on a phone (_notesPlace): look in the whole tool
  const kl=await p.evaluate(()=>[...document.querySelectorAll('#moLineup *')].filter(e=>e.offsetParent!==null&&/^Zu klären/.test(e.textContent.trim())).map(e=>e.textContent.replace(/\s+/g,' ')).join(' | '));
  ok(/Ali hat abgesagt, steht aber auf dem Feld/.test(kl),tag+'„Zu klären“: Ali hat abgesagt, steht aber auf dem Feld');
  if(out)await p.screenshot({path:out+'/demo172_'+(ph?'handy':'pc')+'.png'});
  // a click on the replacement puts him in
  await p.click('#lp-ers-bar .lp-ers-pick');await p.waitForTimeout(400);
  r=await p.evaluate(a=>({slot:Object.keys(lpState.slots).find(k=>lpState.slots[k]===a.leon),ali:Object.values(lpState.slots).includes(a.ali),
    ers:(document.getElementById('lp-ers-bar')||{}).style.display,
    kl:[...document.querySelectorAll('#moLineup *')].filter(e=>e.offsetParent!==null&&/^Zu klären/.test(e.textContent.trim())).map(e=>e.textContent).join(' ')}),S);
  ok(r.slot==='cb1'&&!r.ali,tag+'Klick auf „Leon“: Leon auf Alis Platz (IV), Ali nicht mehr auf dem Feld ('+r.slot+')');
  ok(r.ers==='none'&&!/hat abgesagt, steht aber/.test(r.kl),tag+'danach kein Ersatz-Hinweis und nichts zu klären');
  // "Aus dem Saisonkader" on an empty field
  r=await p.evaluate(()=>{const D=cd(),P=D.players,si=lpState.sessIdx;lpState.slots={};lpState.subs=[];
    const before=JSON.stringify(G.matchLineups);lpFromSeason();
    const on=Object.values(lpState.slots).filter(v=>typeof v==='number');const nm=on.map(i=>P[i].name);
    const sl=fmtSlots(lpState.formation,lpState.customSlots);const iv=sl.filter(x=>x.lbl==='IV').map(x=>P[lpState.slots[x.id]]&&P[lpState.slots[x.id]].name);
    return {n:on.length,ali:nm.includes('Ali Kaya'),mats:nm.includes('Mats Lange'),trial:on.some(i=>P[i].trial),eli:(()=>{const id=Object.keys(lpState.slots).find(k=>P[lpState.slots[k]]&&P[lpState.slots[k]].name==='Elias Roth');const x=sl.find(y=>y.id===id);return x?x.lbl:'';})(),
      iv:iv.sort().join('+'),saved:JSON.stringify(G.matchLineups)===before};});
  ok(r.n===11&&!r.ali&&!r.mats&&!r.trial,tag+'„Aus dem Saisonkader“: 11 auf dem Platz, ohne Ali (abgesagt), Mats (Urlaub) und den Probespieler');
  ok(r.iv==='Leon Schulz+Tom Berg'&&r.eli==='6er',tag+'IV: Tom (Stamm) und Leon (kann auch) – Elias spielt 6er, „lernt“ IV kommt nicht von selbst in die Startelf ('+r.iv+', Elias '+r.eli+')');
  ok(r.saved,tag+'„Aus dem Saisonkader“ speichert nichts von selbst');
  // Saisonkader page
  await p.evaluate(()=>{try{closeLineupPlanner();}catch(e){}});await p.waitForTimeout(300);
  await p.evaluate(()=>openSeasonLineup());await p.waitForTimeout(800);
  r=await p.evaluate(()=>({g:(document.getElementById('slp-gaps')||{}).textContent||'',h:(document.getElementById('moSeasonLineup')||{}).textContent.replace(/\s+/g,' ')}));
  ok(/^Knapp: IV \(3 Spieler für 2 Plätze\)/.test(r.g)&&/15 von 16 Spielern eingeteilt/.test(r.h),tag+'Saisonkader: „15 von 16 Spielern eingeteilt“, „Knapp: IV (3 Spieler für 2 Plätze)“ (1.2.188: gezählt werden Personen)');
  r=await p.evaluate(()=>{const s=[...document.querySelectorAll('#slp-slots [data-slot-id="cb2"] text')].map(t=>({t:t.textContent,i:getComputedStyle(t).fontStyle}));return s;});
  ok(r.some(x=>/Elias/.test(x.t)&&x.i==='italic'),tag+'Saisonkader-Feld: Elias auf IV kursiv („lernt“)');
  // levels stay with the trainers
  r=await p.evaluate(()=>{const s=_pvBuildSync(UI.currentTeam,UI.currentSeason);return JSON.stringify(s).includes('"slv"')||JSON.stringify(s).includes('seasonLineup');});
  ok(!r,tag+'Stufen und Saisonkader nicht im Ausschnitt der Spieler');
  ok(!fb.length,tag+'keine Verbindung zu Firebase');
  ok(!errs.length,tag+'keine Fehler'+(errs.length?': '+errs[0]:''));
  await c.close();}
 await b.close();srv.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);});
