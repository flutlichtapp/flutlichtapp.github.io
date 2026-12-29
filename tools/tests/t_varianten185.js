// Aufstellung mit zwei Trainern: jeder hat seine Variante, eine gilt fürs Spiel. Ansehen
// ändert nichts, Übernehmen fragt, wenn eigenes verloren ginge, „Für das Spiel festlegen“
// gilt; dazu Bank und Gastspieler. Alte Tests: var/t_var.js, t_lk95, t_ast98 (verloren
// am 11.11.); seitdem liefen lvView, lvTake, lvFix und die Gäste in keinem Test.
// node tools/tests/t_varianten185.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:1536,height:864},{width:393,height:851}]){const ph=vp.width<500,tag=ph?'Handy':'PC';
 const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);await p.clock.resume();
 await p.evaluate(()=>{window.__q=[];window.__ans=[];window.alert=m=>{window.__q.push('! '+m);};window.confirm=m=>{window.__q.push('? '+m);return window.__ans.length?window.__ans.shift():true;};const o=showSaveFlash;window.__fl=[];showSaveFlash=(t,...a)=>{window.__fl.push(t);return o(t,...a);};G.pubCleanedAt=1;window.SI=cd().sessions.findIndex(s=>s.date==='So 08.11');cd().players[13].s[window.SI]=0;document.getElementById('homeOverlay').style.display='';hxGo('home');});
 const w=ms=>p.waitForTimeout(ms||250);const q=()=>p.evaluate(()=>window.__q.splice(0).join('\n'));const fl=()=>p.evaluate(()=>window.__fl.splice(0).join(' | '));
 const as=who=>p.evaluate(who=>{if(document.getElementById('moLineup').classList.contains('open')){_lpOpenSnap=_lpSnapshot();closeLineupPlanner();}CU=who==='Admin'?{name:'Admin',role:'admin',teams:[],loginAt:Date.now()}:{name:'Ole Test',role:'trainer',teams:['U19'],loginAt:Date.now()};applyRoleUI();},who);
 const open=async()=>{await p.evaluate(()=>openLineupPlanner(window.SI));await w(450);};
 const fill=(from,f)=>p.evaluate(([from,f])=>{if(f)lpSetFormation(f);const sl=fmtSlots(lpState.formation,lpState.customSlots);lpState.slots={};sl.forEach((x,i)=>{lpState.slots[x.id]=i+from;});lpRender();},[from,f]);
 const ml=()=>p.evaluate(()=>{const m=G.matchLineups[_mlKey('U19','2026/27',window.SI)];const n=o=>o?o.formation+' '+Object.values(o.slots).map(i=>typeof i==='number'?cd().players[i].nr:'G').join(','):null;return m?{src:m.src,gilt:n(m),vars:Object.fromEntries(Object.entries(m.vars||{}).map(([k,v])=>[k,n(v)])),subs:(m.subs||[]).length,fix:m.fixedBy||''}:null;});
 const bar=()=>p.evaluate(()=>{const b=document.getElementById('lp-var-bar');return b.style.display==='none'?'':b.innerText.replace(/\s+/g,' ');});const mine=()=>p.evaluate(()=>JSON.stringify([lpState.formation,lpState.slots,lpState.subs]));
 const pill=t=>p.locator('#lp-var-bar .lv-pill',{hasText:t}).click();const act=t=>p.locator('#lp-var-bar .lv-b',{hasText:t}).click();

 // ── two trainers, two variants ──
 await as('Admin');await open();await fill(0,'4-2-3-1');await p.evaluate(()=>lpSave());const m0=await ml();
 await as('Ole');await open();await fill(2,'4-4-2');await p.evaluate(()=>lpSave());const m1=await ml(),f1=await fl();ok(m1.src==='admin'&&m1.gilt===m0.gilt&&/^4-4-2/.test(m1.vars.t_ole_test)&&/Deine Variante gespeichert/.test(f1),tag+', zwei Varianten: Oles ist gespeichert, die des Admins gilt weiter');
 const br=await bar();ok(/Meine/.test(br)&&/Admin.*✓ gilt/.test(br),'… beide stehen zur Wahl, „gilt“ an der richtigen („'+br.slice(0,80)+'“)');
 // ── looking: nothing can be changed, one's own comes back as it was ──
 await p.evaluate(()=>{const k=Object.keys(lpState.slots);const t=lpState.slots[k[0]];lpState.slots[k[0]]=lpState.slots[k[1]];lpState.slots[k[1]]=t;lpRender();});const my=await mine();await pill('Admin');await w();const v=await bar();
 const ro=await p.evaluate(()=>{const a=JSON.stringify(lpState.slots),k=Object.keys(lpState.slots)[0];lpRemoveFromSlot(k);lpAssignToSub(0,12);lpClickSlot({stopPropagation(){}},k);lpSave();return [JSON.stringify(lpState.slots)===a,document.getElementById('lp-popup').style.display!=='block'];});const f2=await fl();
 ok(/Nur ansehen: Admins Variante/.test(v)&&/Formation 4-2-3-1 \(deine: 4-4-2\)/.test(v)&&J(ro)==='[true,true]'&&/In meine übernehmen/.test(f2)&&J(await ml())===J(m1),'ansehen: was anders ist, steht da; ändern und speichern geht nicht („'+v.slice(v.indexOf('Nur'),v.indexOf('Nur')+120)+'…“)');
 await pill('Meine');await w();ok(await mine()===my,'… zurück: meine, mit den noch nicht gespeicherten Änderungen');
 // ── taking over ──
 await pill('Admin');await w();await p.evaluate(()=>{window.__ans=[false];});await act('In meine übernehmen');await w();const k1=await p.evaluate(()=>!!_lvView);ok(/noch nicht gespeichert und gehen dabei verloren/.test(await q())&&k1,'übernehmen: fragt, weil meine Änderungen verloren gingen; „Abbrechen“ lässt sie');
 await act('In meine übernehmen');await w();const t1=await p.evaluate(()=>[!_lvView,lpState.formation,_lpIsDirty()]);ok(J(t1)==='[true,"4-2-3-1",true]'&&J(await ml())===J(m1)&&/jetzt speichern/.test(await fl()),'… ja: Admins Aufstellung ist meine, gespeichert ist noch nichts');
 await p.evaluate(()=>lpSave());const m2=await ml();ok(m2.vars.t_ole_test===m0.gilt&&m2.vars.admin===m1.vars.admin&&m2.src==='admin','… gespeichert: nur meine Variante ändert sich');
 // ── what counts ──
 await fill(3,'4-4-2');await p.evaluate(()=>lpSave());await as('Admin');await open();await fl();await pill('Ole');await w();await act('Für das Spiel festlegen');await w(350);const m3=await ml();ok(m3.src==='t_ole_test'&&m3.gilt===m3.vars.t_ole_test&&/^4-4-2/.test(m3.gilt)&&m3.vars.admin===m1.vars.admin&&m3.fix==='Admin'&&/Oles Variante gilt jetzt/.test(await fl()),'„Für das Spiel festlegen“: Oles gilt, die des Admins bleibt daneben');
 ok(await p.evaluate(()=>{const a=G.auditLog[G.auditLog.length-1];return a.action+' '+a.details;})==='Aufstellung festgelegt Oles Variante','… und steht im Verlauf');
 await pill('Meine');await w();await fill(1);await p.evaluate(()=>lpSave());const m4=await ml();ok(m4.src==='t_ole_test'&&m4.gilt===m3.gilt&&m4.vars.admin!==m3.vars.admin,'… speichert der Admin danach seine, gilt weiter Oles');
 const fx=p.locator('#moLineup .lv-fix').first();if(await fx.isVisible()){await fx.click();await w(350);const m5=await ml();ok(m5.src==='admin'&&m5.gilt===m5.vars.admin,'… bis er seine festlegt');}else ok(false,'… bis er seine festlegt (Knopf fehlt)');
 // ── bench and guests ──
 await p.evaluate(()=>{const k=Object.keys(lpState.slots)[10];lpClickSlot({stopPropagation(){}},k);window.__k=k;});await w();const inp=p.locator('#lp-guest-input');ok(await inp.count()===1,'eine Position öffnen: auch ein Gastspieler geht');await inp.fill('Karl <b>Gast</b>');await p.evaluate(()=>lpAddGuest(window.__k));await w();
 const g=await p.evaluate(()=>{const r=lpState.slots[window.__k],p=lpResolvePlayer(r);return [typeof r,p.name,cd().players.some(x=>+x.nr===+p.nr),document.querySelectorAll('#moLineup b').length&&[...document.querySelectorAll('#lp-pitch b,#lp-popup b')].some(x=>x.textContent==='Gast')];});ok(J(g)==='["string","Karl <b>Gast</b>",false,false]','… er bekommt eine freie Nummer, der Name bleibt Text');
 await p.evaluate(()=>{lpState.subs=[];lpAssignToSub(0,12);lpAssignToSub(1,14);lpAssignToSub(2,11);lpRender();});await w();const bn=()=>p.evaluate(()=>lpState.subs.map(i=>cd().players[i].name.split(' ')[0]).join());ok(await bn()==='Mats,Mika,Paul','Bank: drei Spieler in der gewählten Reihenfolge ('+await bn()+')');
 const pk=await p.evaluate(()=>{const e=document.createElement('div');document.body.appendChild(e);lpClickSubSlot({stopPropagation(){},currentTarget:e},1);const t=[...document.querySelectorAll('#lp-popup-picker .slp-pick-item')].map(x=>x.querySelector('.name').textContent.trim()+(x.classList.contains('assigned-already')?'*':''));e.remove();return t;});ok(!pk.some(x=>/^Elias/.test(x))&&pk.some(x=>/^Mats\*/.test(x)),'… zur Wahl steht nicht, wer abgesagt hat; schon Eingeteilte sind gekennzeichnet');
 await p.evaluate(()=>{lpAssignToSub(1,12);lpRemoveSubAt(0);lpRender();});await w();const bz=await bn();ok(bz.split(',').length===new Set(bz.split(',')).size,'… niemand sitzt zweimal auf der Bank ('+bz+')');
 await p.evaluate(()=>lpSave());await as('Admin');await open();ok((await p.evaluate(()=>{const r=Object.values(lpState.slots).find(x=>typeof x==='string');return r?lpResolvePlayer(r).name:'';}))==='Karl <b>Gast</b>'&&await bn()===bz,'… gespeichert und wieder geöffnet: Gast und Bank sind da');
 await p.evaluate(()=>{const k=Object.keys(lpState.slots).find(k=>typeof lpState.slots[k]==='string');lpRemoveFromSlot(k);});ok(await p.evaluate(()=>lpState.guests.length)===0,'… vom Feld genommen ist er ganz weg');
 // ── another trainer deletes an earlier training while the line-up is open ──
 await fill(0,'4-3-3');await p.evaluate(()=>{const D=cd();const i=D.sessions.findIndex(s=>s.date==='Fr 23.10');snap();D.sessions.splice(i,1);D.players.forEach(x=>_sessRemoveAt(x,i));shiftMatchLineupsIndices('U19',i,-1);saveG(false);render();});await w();await p.evaluate(()=>{lpSave();window.SI=cd().sessions.findIndex(s=>s.date==='So 08.11');});const m6=await ml();
 ok(m6&&/^4-3-3/.test(m6.vars.admin)&&await p.evaluate(()=>Object.keys(G.matchLineups).length)===1,'… fällt inzwischen ein früherer Termin weg, landet sie trotzdem beim richtigen Spiel');
 ok(!errs.length,tag+': keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
