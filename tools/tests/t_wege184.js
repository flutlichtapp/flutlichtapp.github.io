// Wege zwischen den Seiten, dem Fenster eines Termins und dem eines Spielers: von
// jeder Seite öffnet ein Klick auf Spieler oder Termin genau den gemeinten, die
// Seite bleibt darunter stehen, „← Zurück“ führt den Weg zurück, am Handy tut das
// auch die Zurück-Geste – bis zum Hinweis, dass man die Seite verlässt.
// Bis 1.2.183 lief navBack in keinem Test.
// node tools/tests/t_wege184.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 const page=async vp=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(()=>{G.pubCleanedAt=1;document.getElementById('homeOverlay').style.display='';hxGo('home');hxRender();});await p.waitForTimeout(300);return {c,p};};
 // what stands on the screen: the page, the window, whose it is
 const now=p=>p.evaluate(()=>{const vis=id=>{const e=document.getElementById(id);if(!e||!e.classList.contains('open'))return false;const r=e.querySelector('.mob').getBoundingClientRect();return r.width>0&&r.height>0;};
  const t=id=>document.getElementById(id).textContent.replace(/\s+/g,' ').trim(),shown=id=>document.getElementById(id).getClientRects().length>0;const pl=vis('moPlayer'),se=vis('moSession2');
  const pg=['moCalendar','moTeamMgr','moDashboard','moWeekReport'].filter(vis)[0]||(document.getElementById('homeOverlay').classList.contains('open')?'home':'table');
  return {pg,win:pl&&se?'BEIDE':pl?'P '+t('ps-name'):se?'S '+cd().sessions[_currentSessIdx].date+' '+t('ss-title'):'',back:pl?shown('ps-back-btn'):se?shown('ss-back-btn'):null,x:pl||se?document.querySelector((pl?'#moPlayer':'#moSession2')+' .mob').getBoundingClientRect().left:null};});
 const PG={home:'home',table:'table',cal:'moCalendar',team:'moTeamMgr',stats:'moDashboard',week:'moWeekReport'};
 // the n-th visible element that leads to a player / an event, and where it says it goes
 const target=(p,k,kind)=>p.evaluate(([k,kind])=>{const re=kind==='P'?/(?:openPlayerFromMain|jumpToPlayer|openPlayerStats)\((\d+)/:/(?:openSessFromMain|jumpToSession|openSessStats)\((\d+)/;
   const root={home:'#hxHome',table:'#tableWrap,#mobileAttView,#maList',cal:'#moCalendar',team:'#moTeamMgr',stats:'#moDashboard',week:'#moWeekReport'}[k];document.querySelectorAll('[data-way]').forEach(x=>x.removeAttribute('data-way'));
   const L=[...document.querySelectorAll(root)].flatMap(r=>[...r.querySelectorAll('[onclick]')]).filter(e=>re.test(e.getAttribute('onclick'))&&e.getClientRects().length&&!e.matches('.pl-btn-e'));const e=L[Math.floor(L.length/2)];if(!e)return null;
   e.setAttribute('data-way','1');const i=+e.getAttribute('onclick').match(re)[1];e.scrollIntoView({block:'center'});return kind==='P'?'P '+(getDisplayName(cd().players[i])||cd().players[i].name):'S '+cd().sessions[i].date;},[k,kind]);

 // ── PC: every page ──
 {const {c,p}=await page({width:1536,height:864});const res=[];let bad=0;
  for(const k of Object.keys(PG))for(const kind of ['P','S']){
   await p.evaluate(k=>{hxGo(k);if(k==='table')mxRange('all');},k);await p.waitForTimeout(450);const t=await target(p,k,kind);if(!t)continue;
   await p.click('[data-way]');await p.waitForTimeout(350);const a=await now(p);
   await p.click(kind==='P'?'#moPlayer .ps-close-btn':'#ss-close-btn');await p.waitForTimeout(250);const z=await now(p);
   const g=a.pg===PG[k]&&a.win.startsWith(t.split(' ').slice(0,2).join(' '))&&(kind==='P'||a.win.startsWith(t))&&a.back===false&&a.x>700&&z.pg===PG[k]&&!z.win;if(!g){bad++;console.log('     ',k,kind,t,J(a),J(z));}res.push(k+' '+kind);}
  ok(!bad&&res.length===9,'PC, von jeder Seite zum Spieler und zum Termin: der richtige, rechts daneben, die Seite bleibt; ✕ schließt nur ihn ('+res.length+' Wege: '+res.join(', ')+')');
  // calendar → event → player → back → event → ✕
  await p.evaluate(()=>hxGo('cal'));await p.waitForTimeout(400);const s=await target(p,'cal','S');await p.click('[data-way]');await p.waitForTimeout(350);const w=[(await now(p)).win];
  await p.locator('#ss-hx-att .ssx-chip').nth(3).click();await p.waitForTimeout(120);const who=await p.locator('#ssx-menu .ssx-menu-h').textContent();await p.locator('#ssx-menu .ssx-menu-i',{hasText:'Spielerprofil'}).click();await p.waitForTimeout(350);const a=await now(p);
  ok(a.pg==='moCalendar'&&a.win.startsWith('P ')&&a.win.includes(who.split(' ')[0])&&a.back,'Kalender → '+s.slice(2)+' → '+who+': sein Profil, mit „← Zurück“ ('+J(a)+')');
  await p.click('#ps-back-btn');await p.waitForTimeout(350);const z=await now(p);ok(z.win===w[0]&&z.pg==='moCalendar'&&!z.back,'… zurück im selben Termin, jetzt ohne „Zurück“');
  await p.click('#ss-close-btn');await p.waitForTimeout(250);const y=await now(p);ok(y.pg==='moCalendar'&&!y.win,'… ✕: der Kalender');
  // player → one of his events → back
  await p.evaluate(()=>hxGo('team'));await p.waitForTimeout(400);await target(p,'team','P');await p.click('[data-way]');await p.waitForTimeout(350);const p0=(await now(p)).win;
  await p.click('#moPlayer details.ps-more > summary');await p.waitForTimeout(150);const row=p.locator('#ps-sessions .sr').nth(4);await row.scrollIntoViewIfNeeded();const rt=(await row.textContent()).match(/\d+\.\d+/)[0];await row.click({position:{x:40,y:8}});await p.waitForTimeout(350);const e1=await now(p);
  ok(e1.win.startsWith('S ')&&e1.win.includes(rt)&&e1.back&&e1.pg==='moTeamMgr','Kader → '+p0.slice(2)+' → Termin '+rt+' aus seiner Liste ('+J(e1)+')');
  await p.click('#ss-back-btn');await p.waitForTimeout(350);const e2=await now(p);ok(e2.win===p0&&e2.pg==='moTeamMgr','… „← Zurück“: wieder sein Profil');
  // a way that was left does not come back later
  await p.evaluate(()=>{closeM('moPlayer');hxGo('stats');});await p.waitForTimeout(400);await target(p,'stats','P');await p.click('[data-way]');await p.waitForTimeout(300);const f=await now(p);ok(f.pg==='moDashboard'&&f.back===false,'ein verlassener Weg ist vergessen: Statistik → Spieler ohne „← Zurück“');
  ok(!p.errs.length,'PC: keine Fehler '+p.errs.join(' | '));await c.close();}

 // ── phone: the back gesture ──
 {const {c,p}=await page({width:393,height:851});const back=async()=>{await p.evaluate(()=>history.back());await p.waitForTimeout(350);return now(p);};
  const tap=async(sel,ms)=>{await p.locator(sel).first().tap();await p.waitForTimeout(ms||350);return now(p);};
  await tap('#mn-cal');const s=await target(p,'cal','S');const a1=await tap('[data-way]');ok(a1.pg==='moCalendar'&&a1.win.startsWith(s),'Handy: Kalender → '+s.slice(2));
  await p.locator('#ss-hx-att .ssx-chip').nth(2).tap();await p.waitForTimeout(150);await p.locator('#ssx-menu .ssx-menu-i',{hasText:'Spielerprofil'}).tap();await p.waitForTimeout(350);const a2=await now(p);ok(a2.win.startsWith('P ')&&a2.pg==='moCalendar','… → Spieler ('+a2.win.slice(2)+')');
  const b1=await back(),b2=await back(),b3=await back();ok(b1.win===a1.win&&!b2.win&&b2.pg==='moCalendar'&&!b3.win&&b3.pg==='home','… dreimal die Zurück-Geste: Termin, Kalender, Übersicht ('+[b1,b2,b3].map(x=>x.win||x.pg).join(' → ')+')');
  const b4=await back();const hint=()=>p.evaluate(()=>{const t=document.getElementById('exitHint');return t&&t.style.opacity==='1'?t.textContent:'';});ok(b4.pg==='home'&&/Nochmal „Zurück“/.test(await hint()),'… noch einmal: erst der Hinweis („'+await hint()+'“)');
  await tap('#mn-list');const g=await back();ok(g.pg==='home','von der Anwesenheit führt sie zur Übersicht');
  await tap('#mn-more');const sh=()=>p.evaluate(()=>document.getElementById('mobSheet').classList.contains('open'));const o=await sh();await back();ok(o&&!await sh(),'„Mehr“: sie schließt das Blatt');
  // a page from „Mehr“ and a player on it
  await tap('#mn-more');await p.locator('#mobSheet button',{hasText:'Statistik'}).first().tap();await p.waitForTimeout(450);const t=await target(p,'stats','P');const m=await tap('[data-way]');const n1=await back(),n2=await back();
  ok(m.pg==='moDashboard'&&m.win.startsWith('P ')&&!n1.win&&n1.pg==='moDashboard'&&n2.pg==='home','„Mehr“ → Statistik → '+t.slice(2)+': zweimal zurück, Statistik und Übersicht');
  ok(!p.errs.length,'Handy: keine Fehler '+p.errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
