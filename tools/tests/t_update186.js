// Neue Version auf einem Gerät, das offen bleibt: Die App fragt beim Zurückkommen, was auf
// dem Server liegt, und lädt sich neu – still, wenn niemand etwas tut, sonst nach zehn
// Sekunden mit Ansage. Der Link des Spielers bleibt. Kommt die neue Version nicht an, hört
// sie nach zwei Versuchen auf. Von 11.11. bis 29.12.2026 stand der Stempel still, und kein
// offenes Gerät erfuhr von einer neuen Version. node tools/tests/t_update186.js [index.html]
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');const HTML=path.resolve(process.argv[2]||path.join(__dirname,'..','..','index.html'));
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const A=fs.readFileSync(HTML,'utf8');const ts=+(A.match(/const APP_RELEASE_TS=(\d+)/)||[])[1],ver=(A.match(/const APP_VERSION='([^']+)'/)||[])[1];const B=A.replace(/const APP_RELEASE_TS=\d+/,'const APP_RELEASE_TS='+(ts+60000)).replace(/const APP_VERSION='[^']+'/,"const APP_VERSION='9.9.9'");
(async()=>{const b=await chromium.launch();
 // site: what the server gives for the page (n = how often asked, reload = with _v) and for the question after the version
 const open=async(q,site)=>{const c=await b.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,timezoneId:'Europe/Berlin',locale:'de-DE',serviceWorkers:'block'});const L=[];await c.route(/^https?:/,r=>{const u=new URL(r.request().url());if(u.hostname!=='flutlichtapp.de')return r.abort();if(u.pathname!=='/'&&u.pathname!=='/index.html')return r.fulfill({status:404,body:''});const ask=u.searchParams.has('_p'),re=u.searchParams.has('_v');L.push(ask?'frage':re?'neu':'seite');return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:site(ask,re,L)});});
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.L=L;await p.clock.install({time:new Date('2026-11-07T10:00:00+01:00')});await p.goto('https://flutlichtapp.de/'+q);await p.clock.resume();await p.waitForTimeout(700);p.st=()=>p.evaluate(()=>{const x=document.getElementById('_updateBanner');return {v:APP_VERSION,b:x?x.textContent.replace(/\s+/g,' ').trim():'',u:location.search};}).catch(()=>({}));p.come=async()=>{await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))).catch(()=>{});await p.waitForTimeout(700);};return p;};
 // ── nothing new ──
 let p=await open('',()=>A);await p.come();let s=await p.st();ok(s.v===ver&&!s.b&&p.L.join()==='seite,frage','nichts Neues: gefragt, sonst nichts ('+ver+')');await p.context().close();
 // ── just opened, nobody has touched anything: at once and without a word ──
 p=await open('',(ask,re)=>ask||re?B:A);const v0=(await p.st()).v;await p.come();await p.waitForTimeout(600);s=await p.st();ok(v0===ver&&s.v==='9.9.9'&&!s.b&&/_v=/.test(s.u),'gerade geöffnet: lädt still die neue Version');await p.context().close();
 // ── in use: said, ten seconds, then loaded ──
 p=await open('',(ask,re)=>ask||re?B:A);await p.touchscreen.tap(200,400);await p.waitForTimeout(100);await p.come();const b1=await p.st();await p.clock.runFor(4000);await p.waitForTimeout(150);const b2=await p.st();await p.clock.runFor(8000);await p.waitForTimeout(1200);s=await p.st();ok(b1.v===ver&&/Neue Version verfügbar \(9\.9\.9\)/.test(b1.b)&&/in 10 Sek/.test(b1.b)&&/in 6 Sek/.test(b2.b)&&s.v==='9.9.9'&&!s.b,'in Benutzung: Ansage, zehn Sekunden, dann neu');await p.context().close();
 p=await open('',(ask,re)=>ask||re?B:A);await p.touchscreen.tap(200,400);await p.waitForTimeout(100);await p.come();await p.locator('#_updateBanner button').click();await p.waitForTimeout(1200);s=await p.st();ok(s.v==='9.9.9','… oder gleich mit „Jetzt aktualisieren“');await p.context().close();
 // ── a player stays on his own page ──
 p=await open('?p=p_0123456789abcdef0123&do=week',(ask,re)=>ask||re?B:A);await p.come();await p.waitForTimeout(600);s=await p.st();ok(s.v==='9.9.9'&&/[?&]p=p_0123456789abcdef0123/.test(s.u),'Spieler: neue Version, sein Link bleibt');await p.context().close();
 // ── the new version does not arrive: no endless loading ──
 p=await open('',ask=>ask?B:A);for(let i=0;i<3;i++){await p.come();await p.waitForTimeout(900);await p.clock.runFor(11*60000).catch(()=>{});await p.waitForTimeout(500);}s=await p.st();await p.come();s=await p.st();const n=p.L.filter(x=>x==='neu').length;ok(s.v===ver&&n===2&&/nicht ladbar/.test(s.b),'kommt sie nicht an: nach zwei Versuchen ist Schluss, die App läuft weiter ('+n+'×)');const e=p.errs.slice();await p.context().close();ok(!e.length,'keine Fehler '+e.join(' | '));
 // ── the stamp itself ──
 const cp=require('child_process');let old=null;try{old=cp.execSync('git show HEAD:index.html',{cwd:path.join(__dirname,'..','..'),maxBuffer:1e8,stdio:['ignore','pipe','ignore']}).toString();}catch(e){}if(old&&(old.match(/const APP_VERSION='([^']+)'/)||[])[1]!==ver)ok(ts>+(old.match(/const APP_RELEASE_TS=(\d+)/)||[])[1],'neuer Stempel gegenüber der veröffentlichten Version');
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
