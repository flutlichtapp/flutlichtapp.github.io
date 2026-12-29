// Einstellungen → Verwaltung → Wartung: Aufstellungen, die am falschen Termin hängen,
// und verwaiste Einträge gelöschter Saisons finden, reparieren, zuweisen, entfernen.
// node tools/tests/t_wartung185.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const PC={width:1280,height:860},PH={width:393,height:851};
(async()=>{const b=await chromium.launch();
 for(const vp of [PC,PH]){const ph=vp===PH,tag=ph?'Handy':'PC';const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.clock.resume();await p.waitForTimeout(400);await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(()=>{const ss=cd().sessions,ms=ss.map((s,i)=>s.type==='match'?i:-1).filter(i=>i>=0),K=i=>_mlKey('U19','2026/27',i);window.__m=ms;window.__K=K;
   const lu=(n,d)=>({formation:'4-2-3-1',slots:{TW:0,X1:n},subs:[7],guests:[],season:'2026/27',sessDate:d,savedAt:1});
   G.matchLineups={[K(ms[0])]:lu(1,ss[ms[0]].date),[K(ms[1]-1)]:lu(2,ss[ms[1]].date),[K(ms[2])]:lu(3,'So 31.12'),[K(99)]:lu(4,'So 30.12')};
   G.calEvents={'U19__2024/25':[{name:'alt'}],'U19__2026/27':[{name:'neu',date:'2026-11-20'}]};G.seasonLineups=[{id:'s1',name:'alt',teamSeason:'U15__2023/24'},{id:'s2',name:'neu',teamSeason:'U19__2026/27'}];G.slpConfirmations={'U15__2023/24':{0:true},'U19__2026/27':{0:true}};G.lineups=[{id:'l1',name:'Uralt'}];saveG();openAdmin('wartung');});await p.waitForTimeout(500);
  const T=()=>p.evaluate(()=>{const e=document.getElementById('admin-wartung-content');return e.innerText.replace(/\s+/g,' ');});const keys=()=>p.evaluate(()=>Object.entries(G.matchLineups).map(([k,v])=>k.split('__').pop()+':'+v.slots.X1+':'+v.sessDate).sort().join(' '));const btn=t=>p.locator('#admin-wartung-content button',{hasText:t}).first();
  const m=await p.evaluate(()=>window.__m),dt=await p.evaluate(()=>window.__m.map(i=>cd().sessions[i].date));let t=await T();
  ok(/7 Probleme gefunden/.test(t)&&/3 Aufstellungen · 1 verwaiste Termin-Listen · 1 verwaiste Saisonkader · 1 verwaiste Bestätigungen · 1 Legacy-Aufstellung/.test(t)&&/Auf Training verschoben/.test(t)&&/Datum abweichend/.test(t)&&/Verwaist/.test(t)&&t.includes('Vorschlag: '+dt[1]),tag+': findet alle sieben und schlägt vor, was sich von selbst ergibt');
  await btn('1 Aufstellungen reparieren').click();await p.waitForTimeout(250);let k=await keys();ok(k.includes(m[1]+':2:'+dt[1])&&!k.includes((m[1]-1)+':2')&&/1 Aufstellung repariert/.test(await p.evaluate(()=>window.__dl.join())),'… „reparieren“ hängt sie an das Spiel, für das sie gespeichert war');
  // by hand
  await p.evaluate(()=>{const s=[...document.querySelectorAll('#admin-wartung-content select')].find(x=>x.closest('div[style*="border:1px"]').innerText.includes('Datum abweichend'));s.value='2026/27|'+window.__m[2];s.closest('div').querySelector('button').click();});await p.waitForTimeout(250);k=await keys();ok(k.includes(m[2]+':3:'+dt[2]),'… von Hand zugewiesen: das Datum stimmt jetzt ('+k+')');
  await p.evaluate(()=>{const s=[...document.querySelectorAll('#admin-wartung-content select')].find(x=>x.closest('div[style*="border:1px"]').innerText.includes('Verwaist'));s.value='2026/27|'+window.__m[0];window.__dl=[];window.__c=window.confirm;window.confirm=q=>{window.__dl.push(q);return false;};s.closest('div').querySelector('button').click();window.confirm=window.__c;});ok(/bereits eine Aufstellung/.test(await p.evaluate(()=>window.__dl.join()))&&(await keys()).includes(m[0]+':1:'+dt[0]),'… liegt dort schon eine, wird gefragt; nein: nichts passiert');
  await p.locator('#admin-wartung-content button[onclick^="wtDelete("]').first().click();await p.waitForTimeout(200);ok(!/:4:/.test(await keys()),'… die verwaiste gelöscht');
  // orphans
  await btn('verwaiste Einträge entfernen').click();await p.waitForTimeout(250);const o=await p.evaluate(()=>[Object.keys(G.calEvents).join(),G.seasonLineups.map(x=>x.id).join(),Object.keys(G.slpConfirmations).join(),G.lineups.length]);t=await T();ok(J(o)==='["U19__2026/27","s2","U19__2026/27",0]'&&/Alle Daten sind konsistent/.test(t),'… verwaiste Einträge weg, die der laufenden Saison bleiben: „Alle Daten sind konsistent“');
  await p.evaluate(()=>undo());await p.waitForTimeout(200);ok(await p.evaluate(()=>Object.keys(G.calEvents).length===2&&G.seasonLineups.length===2&&G.lineups.length===1),'… „Rückgängig“ bringt sie zurück');
  // who is not the admin
  await p.evaluate(()=>{CU={name:'Ole Test',role:'trainer',teams:['U19']};cleanupAllOrphans();wtDeleteOrphan('calEvents','U19__2024/25');renderWartung();});ok(await p.evaluate(()=>Object.keys(G.calEvents).length===2)&&/Nur Admins/.test(await T()),'… nur für den Admin');
  ok(!errs.length,tag+': keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
