// 1.2.177 (Artem 10.12., Saisonkader auf dem Handy ausprobiert):
//  – das Blatt mit der Spielerauswahl ließ sich scheinbar nur mit „Zurück“
//    schließen: „Schließen“ und „Position ändern / verschieben“ lagen unter dem
//    Rand (das Blatt scrollte, darin scrollte die Liste noch einmal);
//  – „Bestätigt und spielberechtigt“ zeigte Spieler, die nicht mehr dabei sind.
// Jetzt: Titel und ✕ immer oben, nur die Liste scrollt, die Positions-Werkzeuge
// stehen ohne Scrollen unten, nach unten wischen schließt (überall, außer auf
// einer gescrollten Liste). Saisonkader und Aufstellung (Spieltag). Der
// Computer bleibt, wie er war. 23 Spieler, zwei davon nicht mehr dabei.
// node tools/tests/t_sheet177.js [index.html] [shotdir]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
const out=process.argv[3]||'';
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const more=()=>{const D=cd(),P=D.players,n=D.sessions.length;
  ['Kai Neu','Udo Alt','Rik Vos','Sam Lux','Tim Ost','Uwe Bär','Vik Rot','Wim Tal'].forEach((nm,i)=>{P.push({name:nm,nr:String(30+i),pos:['IV','ZM','ST','RV'][i%4],pos2:'',s:Array(n).fill(3),ay:Array(n).fill(null),phone:'',sb:true,birthdate:'2008-0'+(i+1)+'-10',confirmToken:'tok'+i});});
  P[20].gone='2026-10-01';P[21].gone='2026-10-15';};
// what the sheet shows, measured against the screen
const meas=id=>{const s=document.getElementById(id);if(!s||s.style.display==='none')return {open:false};
  const r=s.getBoundingClientRect();const q=x=>{const e=s.querySelector(x);if(!e)return null;const b=e.getBoundingClientRect();
    return {top:Math.round(b.top),bottom:Math.round(b.bottom),h:Math.round(b.height),w:Math.round(b.width),shown:getComputedStyle(e).display!=='none'&&b.height>0,in:b.height>0&&b.top>=r.top-1&&b.bottom<=innerHeight+1};};
  const pk=s.querySelector('.slp-player-picker');
  return {open:true,top:Math.round(r.top),bottom:Math.round(r.bottom),vh:innerHeight,scrolls:s.scrollHeight>s.clientHeight+1,tf:s.style.transform||'',
    title:q('.slp-popup-title'),x:q('.slp-sheet-x'),fmt:q('.fmt-pf'),mv:q('.fmt-mv'),chips:s.querySelectorAll('.fmt-chip').length,chipIn:[...s.querySelectorAll('.fmt-chip')].every(c=>{const b=c.getBoundingClientRect();return b.bottom<=innerHeight+1&&b.height>=34;}),
    close:q('.slp-popup-close'),pk:{h:pk.clientHeight,sh:pk.scrollHeight,st:pk.scrollTop,top:Math.round(pk.getBoundingClientRect().top)},
    titleText:(s.querySelector('.slp-popup-title')||{}).textContent||'',col:getComputedStyle(s.querySelector('.slp-sheet')).display};};
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:393,height:851},{width:360,height:640},{width:1536,height:864}]){
  const ph=vp.width<500,tag=(ph?'Handy '+vp.width+': ':'PC: ');
  const c=await b.newContext({viewport:vp,hasTouch:ph,isMobile:ph});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(`(${more.toString()})();window._meas=${meas.toString()};`);
  const cdp=ph?await c.newCDPSession(p):null;
  const swipe=async(x,y,dy,dx)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await p.waitForTimeout(40);
    for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(dx||0)*i/8,y:y+dy*i/8}]});await p.waitForTimeout(25);}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(450);};
  const openSlot=async(sel)=>{await p.evaluate(s=>{document.querySelector(s).dispatchEvent(new MouseEvent('click',{bubbles:true}));},sel);await p.waitForTimeout(450);};
  // ══ Saisonkader ══
  await p.evaluate(()=>openSeasonLineup());await p.waitForTimeout(600);
  await openSlot('#slp-slots [data-slot-id="cb1"]');
  let r=await p.evaluate(()=>_meas('slp-popup'));
  if(ph){
    ok(r.open&&r.col==='flex'&&!r.scrolls,tag+'Saisonkader-Blatt: eine Spalte, das Blatt selbst scrollt nicht');
    ok(r.title.in&&/IV – Spieler zuweisen/.test(r.titleText)&&r.x.shown&&r.x.in&&r.x.w>=44&&r.x.h>=44,tag+'Titel „IV – Spieler zuweisen“ und ✕ (44 px) oben sichtbar');
    ok(r.pk.sh>r.pk.h+50&&r.pk.h>=200,tag+'nur die Spielerliste scrollt ('+r.pk.h+' px sichtbar von '+r.pk.sh+')');
    ok(r.fmt.shown&&r.fmt.in&&r.chips===10&&r.chipIn&&r.mv.in,tag+'„Position ändern“ (10 Felder, je ≥ 34 px) und „Position verschieben“ ohne Scrollen sichtbar');
    ok(!r.close.shown,tag+'kein zweites „Schließen“ unter dem Rand');
    ok(r.top>=vp.height*0.2&&r.bottom<=vp.height+1,tag+'über dem Blatt bleibt ein Stück Seite zum Antippen (oben '+r.top+' px)');
    // three players on the position: still everything in view
    await p.evaluate(()=>{for(let i=0;i<3;i++)document.querySelector('#slp-popup-picker .slp-pick-item').click();});await p.waitForTimeout(300);
    r=await p.evaluate(()=>Object.assign(_meas('slp-popup'),{rows:document.querySelectorAll('#slp-popup-assigned .slp-assigned-row').length,lv:[...document.querySelectorAll('#slp-popup-assigned .slp-lv')].every(e=>{const b=e.getBoundingClientRect();return b.bottom<=innerHeight;})}));
    ok(r.rows===3&&r.lv&&r.title.in&&r.x.in&&r.fmt.in&&!r.scrolls&&r.pk.h>=92,tag+'mit drei Spielern auf der Position: Stufen, Titel, ✕ und Positions-Werkzeuge sichtbar, Liste '+r.pk.h+' px');
    if(out)await p.screenshot({path:out+'/sheet177_'+vp.width+'_saison.png'});
    if(out){await p.evaluate(()=>document.body.classList.add('hxk-dk'));await p.waitForTimeout(150);await p.screenshot({path:out+'/sheet177_'+vp.width+'_nacht.png'});await p.evaluate(()=>document.body.classList.remove('hxk-dk'));}
    // ✕ closes
    await p.tap('#slp-popup .slp-sheet-x');await p.waitForTimeout(300);
    r=await p.evaluate(()=>({o:_meas('slp-popup').open,slot:slpState.openSlot,kept:(slpState.slots.cb1||[]).length,tool:document.getElementById('moSeasonLineup').classList.contains('open')}));
    ok(!r.o&&r.slot===null&&r.kept===3&&r.tool,tag+'✕ schließt das Blatt; die drei Spieler bleiben, der Saisonkader bleibt offen');
    // a small pull springs back
    await openSlot('#slp-slots [data-slot-id="cb1"]');
    let m=await p.evaluate(()=>_meas('slp-popup'));
    await swipe(vp.width/2,m.title.top+8,30);
    r=await p.evaluate(()=>_meas('slp-popup'));
    ok(r.open&&r.tf===''&&r.top===m.top,tag+'kurz nach unten gezogen (30 px): bleibt offen und springt zurück');
    // a pull on the title closes
    await swipe(vp.width/2,m.title.top+8,170);
    r=await p.evaluate(()=>({o:_meas('slp-popup').open,slot:slpState.openSlot,tf:document.getElementById('slp-popup').style.transform,tool:document.getElementById('moSeasonLineup').classList.contains('open')}));
    ok(!r.o&&r.slot===null&&r.tf===''&&r.tool,tag+'am Titel nach unten gewischt (170 px): Blatt zu, Saisonkader bleibt offen');
    // a pull on the list at its top closes too
    await openSlot('#slp-slots [data-slot-id="cb2"]');
    m=await p.evaluate(()=>_meas('slp-popup'));
    await swipe(vp.width/2,m.pk.top+30,170);
    r=await p.evaluate(()=>_meas('slp-popup').open);
    ok(!r,tag+'auf der Liste (am Anfang) nach unten gewischt: Blatt zu');
    // a scrolled list scrolls instead
    await openSlot('#slp-slots [data-slot-id="cb2"]');
    await p.evaluate(()=>{document.querySelector('#slp-popup-picker').scrollTop=200;});await p.waitForTimeout(100);
    m=await p.evaluate(()=>_meas('slp-popup'));
    await swipe(vp.width/2,m.pk.top+40,120);
    r=await p.evaluate(()=>_meas('slp-popup'));
    ok(r.open&&r.tf===''&&r.pk.st<200,tag+'Liste gescrollt und nach unten gewischt: die Liste scrollt zurück ('+m.pk.st+' → '+r.pk.st+'), das Blatt bleibt');
    // up and sideways do nothing to the sheet
    await p.evaluate(()=>{document.querySelector('#slp-popup-picker').scrollTop=0;});
    await swipe(vp.width/2,m.title.top+8,-120);
    await swipe(60,m.fmt.top+60,10,200);
    r=await p.evaluate(()=>_meas('slp-popup'));
    ok(r.open&&r.tf==='',tag+'nach oben oder zur Seite wischen: Blatt bleibt');
    // a tap on the page above still closes
    await p.touchscreen.tap(vp.width/2,Math.max(70,r.top-60));await p.waitForTimeout(350);
    r=await p.evaluate(()=>_meas('slp-popup').open);
    ok(!r,tag+'Antippen über dem Blatt schließt weiter');
    // adding a player by tap still works after all the pulling
    await openSlot('#slp-slots [data-slot-id="cb2"]');
    await p.tap('#slp-popup-picker .slp-pick-item');await p.waitForTimeout(300);
    r=await p.evaluate(()=>(slpState.slots.cb2||[]).length);
    ok(r===1,tag+'Spieler antippen fügt ihn weiter hinzu');
    await p.evaluate(()=>slpClosePopup());
  }else{
    r=await p.evaluate(()=>Object.assign(_meas('slp-popup'),{w:Math.round(document.getElementById('slp-popup').getBoundingClientRect().width)}));
    ok(r.open&&!r.x.shown&&r.close.shown&&r.col==='block'&&r.w<=300,tag+'Saisonkader-Fenster wie bisher: kein ✕, „Schließen“ unten, kleines Fenster ('+r.w+' px)');
    await p.evaluate(()=>slpClosePopup());
  }
  // ══ „Bestätigt und spielberechtigt“ ══
  await p.evaluate(()=>slpOpenStatusList());await p.waitForTimeout(350);
  r=await p.evaluate(()=>{const P=cd().players;const nm=[...document.querySelectorAll('#slp-status-list input[title="Bestätigt"]')].map(x=>x.getAttribute('aria-label'));
    return {n:nm.length,gone:P.filter(x=>_pGone(x)).map(x=>getDisplayName(x)),nm,stats:document.getElementById('slp-status-stats').textContent,t:document.getElementById('slp-status-title').textContent};});
  ok(/Bestätigt und spielberechtigt/.test(r.t)&&r.n===21&&r.gone.length===2&&!r.gone.some(g=>r.nm.some(x=>x.startsWith(g+' '))),tag+'„Bestätigt und spielberechtigt“: 21 Spieler, die zwei „nicht mehr dabei“ ('+r.gone.join(', ')+') fehlen');
  ok(/^0 \/ 21 bestätigt · 21 \/ 21 spielberechtigt/.test(r.stats),tag+'Zählung ohne sie: „'+r.stats+'“');
  await p.evaluate(()=>{slpToggleConf(0);});await p.waitForTimeout(150);
  r=await p.evaluate(()=>document.getElementById('slp-status-stats').textContent);
  ok(/^1 \/ 21 bestätigt/.test(r),tag+'Haken setzen zählt weiter: „'+r.slice(0,40)+'“');
  if(out&&ph)await p.screenshot({path:out+'/sheet177_'+vp.width+'_status.png'});
  await p.evaluate(()=>{_slpStatusDraft=null;closeM('moSlpStatus');try{slpState.slots={};}catch(e){}closeSeasonLineup();});await p.waitForTimeout(300);
  await p.evaluate(()=>{if(document.getElementById('moSeasonLineup').classList.contains('open')){document.getElementById('moSeasonLineup').classList.remove('open');}});
  // ══ Aufstellung (Spieltag) ══
  await p.evaluate(()=>{const D=cd(),n=Date.now();const si=D.sessions.findIndex(s=>s.type==='match'&&_rpeStartMs(s)>n);openLineupPlanner(si);});await p.waitForTimeout(700);
  await openSlot('#lp-slots [data-slot="cb1"]');
  r=await p.evaluate(()=>_meas('lp-popup'));
  if(ph){
    ok(r.open&&r.col==='flex'&&!r.scrolls&&r.title.in&&r.x.in&&r.x.w>=44,tag+'Aufstellung-Blatt: Titel und ✕ oben, das Blatt scrollt nicht');
    ok(r.fmt.in&&r.chips===10&&r.chipIn&&r.mv.in&&!r.close.shown&&r.pk.h>=150,tag+'Aufstellung-Blatt: Positions-Werkzeuge sichtbar, Liste '+r.pk.h+' px');
    if(out)await p.screenshot({path:out+'/sheet177_'+vp.width+'_aufst.png'});
    await p.tap('#lp-popup-picker .slp-pick-item');await p.waitForTimeout(400);
    r=await p.evaluate(()=>({n:Object.values(lpState.slots).filter(v=>typeof v==='number').length,o:_meas('lp-popup').open}));
    ok(r.n===1,tag+'Aufstellung: Spieler antippen setzt ihn auf die Position');
    if(!r.o)await openSlot('#lp-slots [data-slot="cb1"]');
    const m=await p.evaluate(()=>_meas('lp-popup'));
    await swipe(vp.width/2,m.title.top+8,170);
    r=await p.evaluate(()=>({o:_meas('lp-popup').open,tool:document.getElementById('moLineup').classList.contains('open'),n:Object.values(lpState.slots).filter(v=>typeof v==='number').length}));
    ok(!r.o&&r.tool&&r.n===1,tag+'Aufstellung: nach unten gewischt – Blatt zu, Spieltag offen, der Spieler bleibt gesetzt');
    await openSlot('#lp-slots [data-slot="cb2"]');
    await p.tap('#lp-popup .slp-sheet-x');await p.waitForTimeout(300);
    r=await p.evaluate(()=>_meas('lp-popup').open);
    ok(!r,tag+'Aufstellung: ✕ schließt');
  }else{
    ok(r.open&&!r.x.shown&&r.close.shown&&r.col==='block',tag+'Aufstellung-Fenster wie bisher: kein ✕, „Schließen“ unten');
  }
  ok(!errs.length,tag+'keine Fehler'+(errs.length?': '+errs[0]:''));
  await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
