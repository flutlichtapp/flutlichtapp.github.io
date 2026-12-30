// 1.2.164 (Artem 27.11. und 29.11.), angepasst in 1.2.165 und 1.2.167:
// 1.2.174: nach einem Spiel endet der Text für die Gruppe mit „Danach Spieler des Spiels wählen.“, solange die Wahl offen ist (Artem 29.11. selbst so geschrieben).
//  • „когда только открываешь сайт, показывает старые значения примерно
//    секунду“ — until the server's first snapshot the copy from the device is
//    on screen. 1.2.165 (Artem 30.11.: „не выглядит ли это так, будто запуск
//    замедлен“): the page is NOT dimmed (1.2.164 drained the colours).
//    1.2.167 („а нужна ли полоска в таком случае?“): no running line on top
//    either — the pale figures of the overview say it (t_zahlen166). Nothing
//    is shown at first; "Aktualisiere …" comes after 1.5 s. No answer for 8 s
//    or offline: "Keine Verbindung – Stand vom Gerät / Was du jetzt einträgst,
//    wird später gesendet." (1.2.187), a tap puts the note away. Trainers only.
//  • „Надо ли писать дату сегодняшней игры?“ — the reminder for the group says
//    "vom Spiel heute" / "vom Training heute" on the day itself, the date after.
// node tools/tests/t_start164.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
// A database that answers nothing by itself; the test hands in the first snapshot
const STUB=()=>{
  const snap={val:()=>null,exists:()=>false,forEach(){}};
  const node=()=>new Proxy(function(){},{get:(t,k)=>k==='then'?undefined:(['once','set','update','remove','get','transaction','push'].includes(k)?()=>Promise.resolve(snap):(k==='on'||k==='off')?()=>{}:node()),apply:()=>node()});
  fbDb=node();
  fbRef=new Proxy({},{get:(t,k)=>k==='on'?((ev,cb)=>{window._cb=cb;}):k==='then'?undefined:(['once','set','update','remove','get'].includes(k)?()=>Promise.resolve(snap):k==='off'?()=>{}:node())});
  _fbInitialLoaded=false;fbListening=false;_fbAuthOk=true;
};
const STATE=()=>{
  const el=document.getElementById('flBoot'),q=s=>el&&el.querySelector(s),cs=e=>e?getComputedStyle(e):{};
  const t=q('.t'),r=t&&t.getBoundingClientRect(),n=document.getElementById('mobNav'),nr=n&&n.getBoundingClientRect();
  const mid=document.elementFromPoint(innerWidth/2,innerHeight/2);
  return {wait:document.body.classList.contains('fl-boot'),late:document.body.classList.contains('fl-boot-late'),
    vis:el?cs(el).visibility:'none',pe:el?cs(el).pointerEvents:'',txt:t?t.innerText.replace(/\s+/g,' ').trim():'',
    drain:!!(el&&[el,...el.querySelectorAll('*')].some(e=>{const c=getComputedStyle(e),f=c.backdropFilter||c.webkitBackdropFilter||'',bg=c.backgroundColor||'';
      return (f&&f!=='none')||(e!==t&&!e.classList.contains('l')&&bg&&!/rgba\(0, 0, 0, 0\)|transparent/.test(bg));})),
    slow:document.body.classList.contains('fl-boot-slow'),line:+cs(q('.l')).opacity||0,kids:el?el.children.length:0,pill:+cs(t).opacity||0,pillPe:cs(t).pointerEvents||'',
    r:r?{l:Math.round(r.left),t:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom)}:null,
    navTop:(nr&&nr.height>0&&nr.top<innerHeight)?Math.round(nr.top):null,cut:t?t.scrollWidth>t.clientWidth+1:false,
    through:!(mid&&mid.closest&&mid.closest('#flBoot')),iv:typeof _bootIv!=='undefined'&&!!_bootIv};
};
const sync=p=>p.evaluate(()=>{if(typeof _bootSync==='function')_bootSync();});
(async()=>{const b=await chromium.launch();
  const c=await b.newContext({viewport:{width:1536,height:864}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
  await p.evaluate(`(${setupTrainer.toString()})({})`);

  // ── A: the reminder for the group ──
  const say=async d=>p.evaluate(d=>{const D=cd(),si=D.sessions.findIndex(s=>s.date===d);const o=window._openWhatsAppGroupCompose;let got='';
    window._openWhatsAppGroupCompose=t=>{got=t;};try{rpeRemindGroup(si);}finally{window._openWhatsAppGroupCompose=o;}
    const [a,l]=got.split('\n');return {a,link:/^https?:\/\/\S+\?team=/.test(l||'')};},d);
  let g=await say('Fr 06.11');
  ok(g.a==='Belastung vom Training (Fr 06.11.) bitte bis 24 Uhr eintragen: App öffnen, Zahl tippen.'&&g.link,'A: am Tag danach mit Datum: „'+g.a+'“');
  await p.clock.setSystemTime(new Date(2026,10,8,14,20));
  g=await say('So 08.11');
  // 1.2.174: after a match the vote follows, while it is open (Artem 29.11.)
  ok(g.a==='Belastung vom Spiel heute bitte bis morgen 24 Uhr eintragen: App öffnen, Zahl tippen. Danach Spieler des Spiels wählen.'&&g.link,'A: am Spieltag „heute“, mit der Wahl: „'+g.a+'“');
  await p.clock.setSystemTime(new Date(2026,10,9,9,0));
  g=await say('So 08.11');
  ok(g.a==='Belastung vom Spiel (So 08.11.) bitte bis 24 Uhr eintragen: App öffnen, Zahl tippen. Danach Spieler des Spiels wählen.','A: am Montag wieder mit Datum, Wahl noch offen: „'+g.a+'“');
  await p.clock.setSystemTime(new Date(2026,10,10,9,0));
  g=await say('So 08.11');
  ok(!/Spieler des Spiels/.test(g.a),'A: Wahl geschlossen (Di) – ohne „Danach Spieler des Spiels wählen“: „'+g.a+'“');
  await p.clock.setSystemTime(new Date(2026,10,10,19,50));
  g=await say('Di 10.11');
  ok(g.a==='Belastung vom Training heute bitte bis morgen 24 Uhr eintragen: App öffnen, Zahl tippen.','A: am Trainingstag „heute“: „'+g.a+'“');
  ok(!/  /.test(g.a),'A: keine doppelten Leerzeichen');

  // ── B: without a database nothing is said ──
  await sync(p);await p.waitForTimeout(350);
  let s=await p.evaluate(STATE);
  ok(!s.wait&&!s.late&&s.vis!=='visible','B: ohne Datenbank kein Hinweis');

  // ── C: the app is on screen with the copy from the device ──
  await p.evaluate(STUB);
  const e1=await p.evaluate(()=>{try{showApp();return '';}catch(e){return String(e&&e.message);}});
  await p.waitForTimeout(450);
  s=await p.evaluate(STATE);
  ok(!e1&&s.wait&&!s.late&&s.vis==='visible','C: nach dem Start, vor der Antwort des Servers: Hinweis da '+e1);
  ok(!s.drain,'C: die Seite bleibt, wie sie ist – nichts liegt abdunkelnd darüber');
  ok(s.kids===1&&s.line===0&&s.pill===0&&!s.slow,'C: sofort ist nichts zu sehen außer der Seite – keine Linie, keine Worte');
  ok(s.pe==='none'&&s.pillPe==='none'&&s.through,'C: Klicks gehen durch');
  ok(s.r&&s.r.l>=12&&s.r.r<=1536-12&&s.r.b<=864-8&&!s.cut,'C: Zeile unten in der Mitte, ganz zu lesen '+JSON.stringify(s.r));
  const nav=await p.evaluate(()=>{const before=typeof _hxCur==='function'?_hxCur():'';hxGo('team');return [before,_hxCur()];});
  ok(nav[1]==='team','C: die App lässt sich dabei bedienen ('+nav.join(' → ')+')');
  await p.clock.fastForward(1600);await p.waitForTimeout(450);
  s=await p.evaluate(STATE);
  ok(s.wait&&s.slow&&s.pill===1&&s.txt==='Aktualisiere …'&&s.kids===1,'C: dauert es länger als 1,5 s, kommt „'+s.txt+'“ – sonst nichts');
  ok(!s.drain&&s.pillPe==='none'&&s.through,'C: auch dann nichts über der Seite, Klicks gehen durch');
  await p.clock.fastForward(3500);await p.waitForTimeout(300);
  s=await p.evaluate(STATE);
  ok(s.wait&&!s.late,'C: nach gut 5 s noch „Aktualisiere …“');

  // ── D: the first snapshot through the real listener ──
  const d1=await p.evaluate(()=>{startFbListener();const has=typeof window._cb==='function';let e='';
    try{window._cb({val:()=>fbEncode(G)});}catch(x){e=String(x&&x.message);}
    return {has,e,init:_fbInitialLoaded};});
  await p.waitForTimeout(450);
  s=await p.evaluate(STATE);
  ok(d1.has&&!d1.e&&d1.init,'D: erster Stand vom Server angekommen '+d1.e);
  ok(!s.wait&&!s.late&&s.vis==='hidden'&&!s.iv,'D: Hinweis weg, nichts läuft weiter ('+s.vis+')');
  ok(!s.slow&&s.pill===0,'D: die Worte sind weg');

  // ── E: no answer ──
  await p.evaluate(()=>{_fbInitialLoaded=false;});await sync(p);
  await p.clock.fastForward(8500);await p.waitForTimeout(450);
  s=await p.evaluate(STATE);
  ok(!s.wait&&s.late&&s.vis==='visible','E: nach 8 s ohne Antwort: kein Warten mehr');
  ok(s.txt==='Keine Verbindung – Stand vom Gerät Was du jetzt einträgst, wird später gesendet.'&&!s.cut,'E: Text „'+s.txt+'“');
  ok(s.r&&s.r.l>=12&&s.r.r<=1536-12&&s.r.b-s.r.t<=60,'E: zwei Zeilen, nicht mehr '+JSON.stringify(s.r));
  ok(!s.drain&&s.kids===1&&!s.slow,'E: nur der Hinweis');
  ok(s.pillPe==='auto','E: die Zeile lässt sich antippen');
  await p.mouse.click((s.r.l+s.r.r)/2,(s.r.t+s.r.b)/2);await p.waitForTimeout(450);
  s=await p.evaluate(STATE);
  ok(!s.wait&&!s.late&&s.vis==='hidden','E: antippen blendet sie aus');
  await p.clock.fastForward(5000);await p.waitForTimeout(300);
  s=await p.evaluate(STATE);
  ok(!s.late&&s.vis==='hidden','E: sie bleibt aus');
  await p.evaluate(()=>{_fbInitialLoaded=true;});await sync(p);
  s=await p.evaluate(STATE);
  ok(!s.wait&&!s.late&&!s.iv,'E: Antwort kommt doch: alles zurückgesetzt');

  // ── F: the device says it is offline ──
  await c.setOffline(true);
  await p.evaluate(()=>{_fbInitialLoaded=false;});await sync(p);await p.waitForTimeout(450);
  s=await p.evaluate(STATE);
  ok(!s.wait&&s.late&&/^Keine Verbindung – Stand vom Gerät/.test(s.txt),'F: offline sofort „Keine Verbindung“, ohne zu warten');
  await c.setOffline(false);
  await p.evaluate(()=>{_fbInitialLoaded=true;});await sync(p);

  // ── G: for whom it is not ──
  const not=async(name,fn)=>{await p.evaluate(()=>{_fbInitialLoaded=false;});await p.evaluate(fn);await sync(p);const x=await p.evaluate(STATE);
    await p.evaluate(()=>{_fbInitialLoaded=true;});await sync(p);ok(!x.wait&&!x.late,'G: nicht '+name);};
  await not('für Spieler',()=>{window._cu=CU;CU={name:'Max',role:'player',teams:['U19'],loginAt:Date.now()};});
  await p.evaluate(()=>{CU=window._cu;});
  await not('in der Demo',()=>{window.FL_DEMO=true;});
  await p.evaluate(()=>{window.FL_DEMO=false;});
  await not('ohne Anmeldung',()=>{window._cu=CU;CU=null;});
  await p.evaluate(()=>{CU=window._cu;});
  await not('ohne Datenbank',()=>{window._ref=fbRef;fbRef=null;});
  await p.evaluate(()=>{fbRef=window._ref;});
  await p.evaluate(()=>{_fbInitialLoaded=false;});await sync(p);
  s=await p.evaluate(STATE);
  ok(s.wait,'G: für den Trainer wieder ja (Gegenprobe)');
  await p.evaluate(()=>{_fbInitialLoaded=true;});await sync(p);
  ok(!errs.length,'keine Fehler '+errs.join(' | '));
  await c.close();

  // ── H: the phone: above the bottom bar, the long text fits at 360 px ──
  for(const [w,h] of [[390,844],[360,740]]){
    const c2=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:2});const q=await c2.newPage();const er2=[];q.on('pageerror',e=>er2.push(e.message));
    await q.clock.install({time:NOW});await q.goto('file://'+HTML);await q.waitForTimeout(600);
    await q.evaluate(`(${setupTrainer.toString()})({})`);
    await q.evaluate(STUB);await sync(q);await q.waitForTimeout(450);
    let m=await q.evaluate(STATE);
    ok(m.wait&&m.kids===1&&m.pill===0&&!m.drain,'H '+w+': sofort nichts zu sehen außer der Seite');
    await q.clock.fastForward(1600);await q.waitForTimeout(450);
    m=await q.evaluate(STATE);
    ok(m.wait&&m.pill===1&&m.navTop!=null&&m.r&&m.r.b<=m.navTop-6&&m.r.l>=12&&m.r.r<=w-12,'H '+w+': „Aktualisiere …“ über der Leiste unten '+JSON.stringify(m.r)+' Leiste '+m.navTop);
    ok(m.through,'H '+w+': Klicks gehen durch');
    await q.clock.fastForward(8500);await q.waitForTimeout(450);
    m=await q.evaluate(STATE);
    ok(m.late&&!m.cut&&m.r.l>=12&&m.r.r<=w-12&&m.r.b<=m.navTop-6&&m.r.b-m.r.t<=60,'H '+w+': „Keine Verbindung …“ in zwei Zeilen ganz zu lesen '+JSON.stringify(m.r));
    ok(!er2.length,'H '+w+': keine Fehler '+er2.join(' | '));
    await c2.close();
  }
  await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
