// Was die Trainer rund um Spiel und Training festhalten: Matchplan, Videos, Notizen
// zum Gegner, Rückblick, Regeln der Mannschaft. Und wer davon was sieht: Matchplan
// und Videos die Spieler (zur richtigen Zeit), Gegner und Rückblick nur die Trainer.
// Die alten Tests (opp, rv, t_mp …) gingen am 11.11. verloren.
// node tools/tests/t_trainer184.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 const open=async(vp,time)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:time||NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);return p;};
 const slice=(p,pi)=>p.evaluate(async pi=>{const r=_pvBuildSync('U19','2026/27'),q=r.people.find(x=>x.pi===pi);return JSON.parse(JSON.stringify({tok:q.tok,x:{pk:'p'.repeat(64),t:Date.now(),P:Object.assign({},q.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'}),T:r.shared,mvp:{},inbox:{}}}));},pi);
 // the player's screen for an action, from what his slice holds
 const view=async(sl,act,date,time)=>{const p=await open({width:393,height:851},time);const t=await p.evaluate(([sl,act,date])=>{window._hubMode=true;window._hubAction=act;fbDb={ref:()=>({set:()=>Promise.resolve(),once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};_pvAdopt(sl.x,sl.tok);window._hubSi=cd().sessions.findIndex(s=>s.date===date);_pmEnterSlice(sl.tok);
    const w=document.getElementById('playerModeWrap');return {t:w.innerText.replace(/\s+/g,' '),a:[...w.querySelectorAll('a.mp-link')].map(a=>a.getAttribute('href')+' '+a.getAttribute('rel')),img:!!w.querySelector('.mp-img'),x:w.querySelectorAll('script,b.boese').length,sec:[...w.querySelectorAll('.fl-sec')].map(e=>e.textContent)};},[sl,act,date]);const e=p.errs.join();await p.context().close();return Object.assign(t,{e});};

 for(const vp of [{width:1440,height:900},{width:393,height:851}]){const ph=vp.width<500,tag=ph?'Handy':'PC';const p=await open(vp);
 await p.evaluate(`(${setupTrainer.toString()})({})`);await p.evaluate(()=>{window.__q=[];window.__ans=[];window.__op=[];window.alert=m=>{window.__q.push('! '+m);};window.confirm=m=>{window.__q.push('? '+m);return window.__ans.length?window.__ans.shift():true;};window.open=u=>{window.__op.push(u);return null;};G.pubCleanedAt=1;document.getElementById('homeOverlay').style.display='';hxGo('home');
  const D=cd(),a=D.sessions.findIndex(s=>s.date==='So 25.10'),n=D.sessions.findIndex(s=>s.date==='So 15.11');D.sessions[a].label='RW Seefeld';D.sessions[a].rep={f:1,a:3};window.__so=n;});
 const w=ms=>p.waitForTimeout(ms||250);const q=()=>p.evaluate(()=>window.__q.splice(0).join('\n'));const ans=(...a)=>p.evaluate(a=>{window.__ans=a;},a);const S=f=>p.evaluate(`(${f})(cd().sessions[window.__so],cd())`);const warn=id=>p.evaluate(id=>{const e=document.getElementById(id);return e.hidden?'':e.textContent;},id);

 // ── A: match plan for So 15.11 ──
 await p.evaluate(()=>openSessStats(window.__so));await w(400);await p.locator('#ss-hx-att .mp-card .sqd-go').click();await w();
 await p.click('#moMp .bp');await w(80);ok(/Noch leer/.test(await warn('mpWarn')),tag+', Matchplan: leer geht nicht');
 await p.fill('#mpTxt','Hoch pressen <b class="boese">x</b>\n\nEcken: kurz');await p.locator('.mp-lt').first().fill('Ecken');await p.locator('.mp-lu').first().fill('youtu.be/abc');await p.click('#mpAddL');await p.locator('.mp-lu').nth(1).fill('javascript:alert(1)');await p.click('#moMp .bp');await w(80);ok(/^2 Links fehlen oder beginnen nicht mit https/.test(await warn('mpWarn'))&&await S(s=>!s.mp),'… Links ohne https:// auch nicht („'+await warn('mpWarn')+'“)');
 await p.locator('.mp-lu').first().fill('https://youtu.be/abc');await p.locator('.mp-x').nth(1).click();await w(80);
 // a picture, larger than the players need
 const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=2600;c.height=1500;const x=c.getContext('2d');for(let i=0;i<400;i++){x.fillStyle='hsl('+i*7+',80%,50%)';x.fillRect(i*31%2600,i*53%1500,220,160);}return c.toDataURL('image/png').split(',')[1];});
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.locator('#mpImg .sqd-go').click()]);await fc.setFiles({name:'tafel.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});await w(900);
 await p.click('#moMp .bp');await w(350);const m=await p.evaluate(async()=>{const m=cd().sessions[window.__so].mp,i=new Image();i.src=m.img;await i.decode();return {l:m.l,vis:m.vis,x:m.x.length,w:i.width,h:i.height,j:/^data:image\/jpeg/.test(m.img),kb:Math.round(m.img.length/1024)};});
 ok(J(m.l)==='[{"t":"Ecken","u":"https://youtu.be/abc"}]'&&m.vis==='kader'&&m.w===1280&&m.j&&m.kb<400,'… Text, ein Video, ein Bild, verkleinert auf 1280 Punkte ('+m.w+'×'+m.h+', '+m.kb+' KB)');
 const pan=()=>p.evaluate(()=>document.querySelector('#ss-hx-att .mp-card').innerText.replace(/\s+/g,' '));ok(/1 Video · Bild · Text/.test(await pan())&&/sobald der Kader veröffentlicht ist/.test(await pan()),'… im Termin steht, was drin ist und wann man es sieht');
 let sl=await slice(p,2);ok(!/Hoch pressen|youtu\.be\/abc/.test(J(sl)),'… vor dem Kader ist davon nichts im Ausschnitt der Spieler');
 await p.evaluate(()=>{const s=cd().sessions[window.__so];s.squad={p:cd().players.slice(0,13).map(x=>x.name),t:Date.now()-6e4,by:'Ole Test'};cd().players[2].seen={t:Date.now()};saveG(false);openSessStats(window.__so);});await w(400);sl=await slice(p,2);let v=await view(sl,'mp','So 15.11');
 ok(/Hoch pressen <b class="boese">x<\/b>/.test(v.t)&&/Ecken: kurz/.test(v.t)&&v.x===0&&v.img&&J(v.a)==='["https://youtu.be/abc noopener noreferrer"]'&&!v.e,'… mit dem Kader: Tom sieht Text, Bild und Video; Text bleibt Text ('+v.t.slice(0,70)+'…)');
 ok(/Seitdem in der App: 1 von 15/.test(await pan()),'… die Trainer sehen, wie viele seitdem in der App waren („'+(await pan()).slice(-45)+'“)');
 await p.locator('#ss-hx-att .mp-card .sqd-go').click();await w();ok(await p.inputValue('.mp-lt')==='Ecken'&&/bereits|schon veröffentlicht/.test(await p.innerText('#mpVisK')),'… noch einmal geöffnet: alles steht drin');await ans(false);await p.click('#mpDel');await w(100);const k=await S(s=>!!s.mp);await p.click('#mpDel');await w(300);ok(k&&await S(s=>!s.mp)&&/Matchplan löschen\?/.test(await q())&&!/youtu\.be/.test(J(await slice(p,2))),'… löschen fragt vorher, dann sehen ihn die Spieler nicht mehr');
 await p.evaluate(()=>{const D=cd(),s=D.sessions.find(x=>x.date==='So 20.09');s.mp={x:'alt',img:'data:image/jpeg;base64,AAAA',c:1,t:1};mpOpen(window.__so);});await w();await p.fill('#mpTxt','Kurz und knapp');await p.locator('input[name="mpVis"][value="sofort"]').check();await p.click('#moMp .bp');await w(300);ok(await S((s,D)=>{const o=D.sessions.find(x=>x.date==='So 20.09').mp;return s.mp.vis==='sofort'&&s.mp.pt>0&&o.x==='alt'&&!o.img;}),'„Sofort“ gilt gleich; Bilder alter Spiele räumt es weg, der Text bleibt');
 await p.evaluate(()=>closeM('moSession2'));

 // ── B: videos ──
 await p.evaluate(()=>{hxGo('team');openTeamMgr('videos');});await w(300);await p.locator('#vd-list .sqd-go').click();await w();await p.click('#moVid .bp');await w(80);ok(/Der Link fehlt/.test(await warn('vdWarn')),'Videos: ohne Link geht es nicht');
 const vid=async(t,u,pos)=>{await p.fill('#vdT',t);await p.fill('#vdU',u);for(const x of pos)await p.locator('#vdPos .vd-chip',{hasText:new RegExp('^'+x+'$')}).click();await p.click('#moVid .bp');await w(300);};
 await vid('Aufbau unter Druck','https://youtu.be/iv',['IV']);await p.evaluate(()=>vdOpen());await w();await vid('Aufwärmen','https://example.org/warm',[]);await p.evaluate(()=>vdOpen());await w();await vid('Abschluss','https://youtu.be/st',['ST','LF']);
 sl=await slice(p,2);v=await view(sl,'vids','So 15.11');ok(J(v.sec)==='["Für dich · Innenverteidiger","Für alle","Andere Positionen"]'&&v.a.length===3&&/iv/.test(v.a[0])&&/warm/.test(v.a[1])&&!v.e,'… Tom (IV) sieht zuerst das für ihn, dann das für alle, dann die anderen ('+J(v.sec)+')');
 await p.locator('#vd-list .vd-row',{hasText:'Abschluss'}).locator('.sqd-link').click();await w();await p.locator('#vdPos .vd-chip.on',{hasText:'LF'}).click();await p.fill('#vdT','Abschluss links');await p.click('#moVid .bp');await w(300);const vs=await p.evaluate(()=>_vdList('U19').map(x=>x.t+' '+x.pos.join()).sort().join(' | '));ok(vs==='Abschluss links ST | Aufbau unter Druck IV | Aufwärmen ','… ändern: dasselbe Video, keine Kopie ('+vs+')');
 await p.locator('#vd-list .vd-row',{hasText:'Aufwärmen'}).locator('.sqd-link').click();await w();await ans(false);await p.click('#vdDel');await w(80);const n1=await p.evaluate(()=>_vdList('U19').length);await p.click('#vdDel');await w(300);ok(n1===3&&await p.evaluate(()=>_vdList('U19').length)===2,'… löschen fragt vorher');await q();

 // ── C: notes on the opponent, seen again at the next match against him ──
 await p.evaluate(()=>oppOpen(window.__so));await w();const h=await p.innerText('#opp-body');ok(/1 Spiel: 1× verloren · Tore 1:3/.test(h.replace(/\s+/g,' '))&&/25\.10/.test(h),'Gegner: das Spiel vom 25.10. steht dabei („'+h.replace(/\s+/g,' ').slice(0,60)+'“)');
 await p.fill('#opp-wie','4-4-2, lange Bälle');await p.fill('#opp-acht','Nr. 9 ist schnell');await p.click('#moGegner .bp');await w(300);
 ok(await p.evaluate(()=>{const o=_oppGet('RW Seefeld','U19');return o&&o.wie==='4-4-2, lange Bälle'&&o.by==='Admin'&&_oppGet('rw  seefeld ','U19')===o;})&&!/lange Bälle|Nr\. 9 ist schnell/.test(J(await slice(p,2))),'… gespeichert zur Mannschaft (auch bei anderer Schreibweise), in keinem Ausschnitt der Spieler');
 await p.evaluate(()=>oppOpen(window.__so));await w();await p.fill('#opp-wie','');await p.fill('#opp-acht','');await p.click('#moGegner .bp');await w(300);ok(await p.evaluate(()=>!_oppGet('RW Seefeld','U19')),'… geleert ist gelöscht');

 // ── D: review of a training ──
 await p.evaluate(()=>{setUserPref('rvAsk',true);const i=cd().sessions.findIndex(s=>s.date==='Fr 06.11');window.__fr=i;rcOpen(i);});await w();await p.click('#rcOverlay .rc-fb-done');await w(700);ok(await p.evaluate(()=>document.getElementById('moRv').classList.contains('open')),'Rückblick: nach „Anwesenheit erfassen“ wird gefragt');
 await p.locator('#moRv .zl-chip').first().click();await p.locator('#moRv textarea').nth(0).fill('Pressing gut');await p.locator('#moRv textarea').nth(1).fill('Weniger Wartezeit');await p.locator('#moRv .bp').click();await w(300);
 ok(await p.evaluate(()=>{const r=cd().sessions[window.__fr].rv;return r.g>=1&&r.gut==='Pressing gut'&&r.anders==='Weniger Wartezeit'&&r.by==='Admin';})&&!/Weniger Wartezeit|Pressing gut/.test(J(await slice(p,2))),'… gespeichert, in keinem Ausschnitt der Spieler');
 await p.evaluate(()=>openSessStats(cd().sessions.findIndex(s=>s.date==='Di 10.11')));await w(400);ok(/Vom letzten Mal \(Fr 06\.11\).*Weniger Wartezeit/.test((await p.innerText('#ss-rv-wrap')).replace(/\s+/g,' ')),'… beim nächsten Training steht da, was ihr ändern wolltet');
 await p.evaluate(()=>{closeM('moSession2');delete cd().sessions[window.__fr].rv;rcOpen(window.__fr);});await w();await p.click('#rcOverlay .rc-fb-done');await w(700);await p.click('#moRv .rv-ask');await w(300);await p.evaluate(()=>rcOpen(window.__fr));await w();await p.click('#rcOverlay .rc-fb-done');await w(700);ok(await p.evaluate(()=>!document.getElementById('moRv').classList.contains('open')),'„Nicht nach jedem Training fragen“: gilt ab dann');

 // ── E: rules of the team ──
 await p.evaluate(()=>openSettings('team'));await w(400);const set=async(id,val)=>{await p.evaluate(([id,val])=>{const e=document.getElementById(id);e.value=val;e.dispatchEvent(new Event('change'));},[id,val]);await w(100);};const R=()=>p.evaluate(()=>{const r=G.db.U19__rules;return {meet:r.meet||null,fdb:r.fdb||null,cards:r.cards||null};});
 await set('meet-h','300');ok(/zwischen 0 und 240/.test(await q())&&!(await R()).meet,'Regeln: Treffpunkt 300 Minuten vorher geht nicht');await set('meet-h','75');await set('meet-aw','Parkplatz am Sportplatz');
 await set('fdb-url','http://irgendwo.de');const bad=await q();await set('fdb-url','https://www.fussball.de/mannschaft/test/-/saison/2627');await set('cr-y','4');const r=await R();
 ok(/Adresse einer Seite auf fussball\.de/.test(bad)&&J(r)==='{"meet":{"h":75,"aw":"Parkplatz am Sportplatz"},"fdb":"https://www.fussball.de/mannschaft/test/-/saison/2627","cards":{"y":4}}','… Treffpunkt, fussball.de, Gelbsperre gespeichert ('+J(r)+')');
 await p.evaluate(()=>{hxGo('cal');});await w(300);await p.click('#cal-more');await p.locator('#calxMenu .calx-mi',{hasText:'Tabelle auf fussball.de'}).click();await w(100);ok((await p.evaluate(()=>window.__op.join()))==='https://www.fussball.de/mannschaft/test/-/saison/2627','… im Kalender unter ⋯ führt der Link dorthin');
 ok(!p.errs.length,tag+': keine Fehler '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
