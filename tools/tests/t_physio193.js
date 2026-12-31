// Physio als Einstellung der Mannschaft (1.2.193, Artem 31.12.: „у нас уже нет физио“): aus, wenn niemand sie einschaltet.
// Aus heißt: nirgends eine Spur – Übersicht, Termin, „Bearbeiten“, Wochenbericht, App der Spieler –, die Daten bleiben.
// Eingeschaltet ist alles wieder da. Jede Mannschaft für sich.
// node tools/tests/t_physio193.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:393,height:851},{width:1440,height:900}]){const ph=vp.width<500,tag=ph?'Handy: ':'PC: ';
  const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));const w=ms=>p.waitForTimeout(ms||250);
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await w(600);await p.evaluate(`(${setupTrainer.toString()})({})`);await p.clock.resume();
  await p.evaluate(()=>{window.IX=d=>cd().sessions.findIndex(s=>s.date===d);const D=cd(),i=IX('Di 10.11');D.sessions[i].physio=true;D.sessions[IX('Fr 13.11')].physio=3;[0,1].forEach(k=>{const q=D.players[k];q.physio=[];q.physio[i]=true;});document.getElementById('homeOverlay').style.display='';});
  // everything that says „Physio“, page by page
  const see=()=>p.evaluate(async()=>{const o={},t=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>e.innerText).join(' '),z=ms=>new Promise(r=>setTimeout(r,ms)),has=x=>/Physio/i.test(x),i=IX('Di 10.11');
   hxGo('home');window._hxFlagsAll=true;hxRender();o.blick=(window._hxFlagsList||[]).filter(f=>has(f.what)).length;window._hxFlagsAll=false;hxRender();
   openSessStats(i);await z(120);const m=document.getElementById('ss-more');if(m)m.open=true;o.termin=has(t('#ss-physio-wrap'));toggleSessEdit();await z(60);o.bearb=!!document.getElementById('ss-e-physio');closeM('moSession2');
   openWeekReport(1);await z(150);o.woche=has(t('#moWeekReport'));closeM('moWeekReport');
   const r=_pvBuildSync('U19','2026/27');o.daten=r.shared.sessions.filter(s=>s&&s.physio).length;o.gebucht=cd().players.filter(q=>Array.isArray(q.physio)&&q.physio[i]===true).length;o.gesetzt=cd().sessions.filter(s=>s.physio).length;return o;});
  const none={blick:0,termin:false,bearb:false,woche:false,daten:0,gebucht:2,gesetzt:2},full={blick:2,termin:true,bearb:true,woche:true,daten:2,gebucht:2,gesetzt:2};
  let s=await see();ok(J(s)===J(none),tag+'aus: nirgends etwas vom Physio, die alten Anmeldungen bleiben gespeichert '+J(s));
  ok(await p.evaluate(()=>{const i=IX('Di 10.11');sessSetPhysio(i,false);sessSetPhysio(IX('So 08.11'),true);return cd().sessions[i].physio===true&&!cd().sessions[IX('So 08.11')].physio&&!undoStack.length;}),tag+'… und ändern lässt es sich so auch nicht');
  // the switch
  await p.evaluate(()=>openSettings('team'));await w();const row=p.locator('.setting-row',{has:p.locator('#phy-on')});await row.scrollIntoViewIfNeeded();ok(/^Physio Aus: vom Physio ist nirgends etwas zu sehen, auch nicht bei den Spielern\. Frühere Anmeldungen bleiben gespeichert\.$/i.test((await row.innerText()).replace(/\s+/g,' ').trim())&&!await p.isChecked('#phy-on'),tag+'Einstellungen → Mannschaft: Schalter „Physio“, aus');
  await row.locator('.setting-slider').click();await w();ok(await p.isChecked('#phy-on')&&/Physio dabei/.test(await row.innerText())&&await p.evaluate(()=>G.db['U19__rules'].phy===true&&G.auditLog.some(a=>a.action==='Physio'&&a.details==='an')),tag+'… eingeschaltet, im Protokoll');
  await p.evaluate(()=>closeM('moSettings'));s=await see();ok(J(s)===J(full),tag+'an: alles wieder da, mit den alten Anmeldungen '+J(s));
  await p.evaluate(()=>{undo();});ok(J(await see())===J(none),tag+'„Rückgängig“ schaltet wieder aus');await p.evaluate(()=>{redo();});ok(J(await see())===J(full),tag+'… und „Wiederholen“ ein');
  // a trainer who may not change the team's settings
  ok(await p.evaluate(()=>{const c0=CU;CU={name:'Ole Test',role:'trainer',teams:['U19'],loginAt:Date.now()};const g=canTeamSet();physioSet(false);const r=G.db['U19__rules'].phy===true;CU=c0;return !g&&r;}),tag+'ohne das Recht „Mannschaft verwalten“ bleibt der Schalter, wie er ist');
  // every team for itself
  const tm=await p.evaluate(()=>{const C=x=>JSON.parse(JSON.stringify(x));G.teamList.push('U17');G.db['U17__2026/27']=C(G.db['U19__2026/27']);G.db['U17__rules']={};const n=t=>_pvBuildSync(t,'2026/27').shared.sessions.filter(s=>s&&s.physio).length,a=[n('U19'),n('U17')];G.db['U17__rules'].phy=true;delete G.db['U19__rules'].phy;return [...a,n('U19'),n('U17')];});ok(J(tm)==='[2,0,0,2]',tag+'jede Mannschaft für sich '+J(tm));
  // the player: asked only where the team has one
  const pl=async on=>{const q=await c.newPage();await q.clock.install({time:NOW});await q.goto('file://'+HTML);await q.waitForTimeout(500);const sl=await p.evaluate(on=>{if(on)G.db['U19__rules'].phy=true;else delete G.db['U19__rules'].phy;const r=_pvBuildSync('U19','2026/27'),x=r.people.find(z=>z.pi===4);return JSON.parse(JSON.stringify({tok:x.tok,x:{pk:'p'.repeat(64),t:Date.now(),P:Object.assign({},x.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'}),T:r.shared,mvp:{},inbox:{}}}));},on);
   await q.clock.setFixedTime(new Date('2026-11-09T12:00:00+01:00'));const t=await q.evaluate(sl=>{window._hubMode=true;window._hubAction='';fbDb={ref:()=>({set:()=>Promise.resolve(),once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};_pvAdopt(sl.x,sl.tok);_pmEnterSlice(sl.tok);window._hubAction='';renderPlayerMode();return [document.getElementById('playerModeWrap').innerText.replace(/\s+/g,' '),_hubOpenCounts().physioTotal,_privHtml()];},sl);await q.close();return t;};
  const P0=await pl(false),P1=await pl(true);ok(!/Physio/.test(P0[0])&&P0[1]===0&&P0[0].length>100,tag+'Spieler, aus: kein Wort vom Physio');ok(/Physiotherapie/.test(P1[0])&&P1[1]===2,tag+'Spieler, an: er wird gefragt ('+P1[1]+' Termine)');
  ok(/wenn die Mannschaft einen Physio hat, die Anmeldung bei ihm \(nur ja oder nein, ohne Grund\)/.test(P0[2])&&/Hat die Mannschaft einen Physio, sagt auch die Anmeldung bei ihm etwas über deine Gesundheit/.test(P0[2]),tag+'Datenschutzhinweise: stimmen mit und ohne Physio');
  ok(await p.evaluate(()=>{const d=_demoData();return d.db['U19__rules'].phy===true;}),tag+'die Demo zeigt ihn weiter');ok(!errs.length,tag+'keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
