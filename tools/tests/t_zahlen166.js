// 1.2.166 (Artem 30.11.: „а просто с цифрами решения нет?“ → „давай“):
// until the server's first snapshot only the FIGURES of the overview that can
// be old are pale (verfügbar, offen, Wochenquote, n/n je Tag, „Zuletzt“).
// Everything else — headings, the date tile, „Im Blick behalten“, buttons, the
// navigation — stays as it is, and nothing lies over the page (1.2.164 had
// drained the whole screen, which looked like a slower start). With the
// server's answer, and with „Keine Verbindung“, the figures are normal.
// Also: in „Nacht“ the labels on the yellow date tile of a match were pale on
// yellow (hardly readable) — now dark as in the light design.
// 1.2.168 (Artem: „Оцени, как теперь выглядит“ → «Да»): the figures come back
// softly (the overview is drawn anew, so they used to jump from pale to dark),
// the bars beside them are pale too, and pale is 0.42 instead of 0.32.
// node tools/tests/t_zahlen166.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const STUB=()=>{
  const snap={val:()=>null,exists:()=>false,forEach(){}};
  const node=()=>new Proxy(function(){},{get:(t,k)=>k==='then'?undefined:(['once','set','update','remove','get','transaction','push'].includes(k)?()=>Promise.resolve(snap):(k==='on'||k==='off')?()=>{}:node()),apply:()=>node()});
  fbDb=node();
  fbRef=new Proxy({},{get:(t,k)=>k==='on'?((ev,cb)=>{window._cb=cb;}):k==='then'?undefined:(['once','set','update','remove','get'].includes(k)?()=>Promise.resolve(snap):k==='off'?()=>{}:node())});
  _fbInitialLoaded=false;fbListening=false;_fbAuthOk=true;
};
// The figures that can be old, and what must not be touched
const FIG=['.hx-att-n b','.hx-lg b','.hx-big b','.hx-day-n','.hx-bar em','.hx-seg i','.hx-bar i'];
const REST=['.hx-hello','.hx-dtile b','.hx-hero-tx','.hx-att-n span','.hx-day-d b','.hx-flag-x b','.hx-flag-x span','.hx-card button','.hx-bar span'];
const LOOK=({FIG,REST})=>{
  const root=document.getElementById('homeOverlay');
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
  // an element is as pale as the palest of itself and what is around it
  const eff=e=>{let o=1;for(let x=e;x&&x!==document.documentElement;x=x.parentElement)o*=+getComputedStyle(x).opacity;return Math.round(o*100)/100;};
  const of=list=>{const out={};list.forEach(s=>{const els=[...root.querySelectorAll(s)].filter(vis);out[s]={n:els.length,min:els.length?Math.min(...els.map(eff)):null,max:els.length?Math.max(...els.map(eff)):null};});return out;};
  const nav=document.querySelector('#hxNav, #mobNav');
  return {fig:of(FIG),rest:of(REST),nav:nav?eff(nav):null,cls:(document.body.className.match(/fl-boot\S*/g)||[]).join(' '),
    layer:!!document.querySelector('#flBoot .w'),txt:root.innerText.replace(/\s+/g,' ').slice(0,60)};
};
const sync=p=>p.evaluate(()=>{if(typeof _bootSync==='function')_bootSync();});
const pale=o=>Object.values(o).filter(x=>x.n).every(x=>x.max<=0.5&&x.min>=0.35);
const full=o=>Object.values(o).filter(x=>x.n).every(x=>x.min===1);
const some=o=>Object.entries(o).filter(([k,x])=>!x.n).map(([k])=>k);
(async()=>{const b=await chromium.launch();
  for(const [w,h,mob,dk] of [[1536,864,false,false],[390,844,true,false],[1366,657,false,true]]){
    const T=w+(dk?' Nacht':'')+': ';
    const c=await b.newContext({viewport:{width:w,height:h},isMobile:mob,hasTouch:mob,deviceScaleFactor:mob?2:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
    await p.evaluate(`(${setupTrainer.toString()})({})`);
    await p.evaluate(dk=>{if(dk)document.body.classList.add('hxk-dk');document.getElementById('homeOverlay').style.display='';hxRender();},dk);
    await p.waitForTimeout(400);
    // the yellow date tile of a match: its labels are dark in every design
    const tile=await p.evaluate(()=>{const t=document.querySelector('#homeOverlay .hx-dtile.match');if(!t)return null;
      const lum=c=>{const m=String(c).match(/[\d.]+/g).map(Number);const k=/^color\(/.test(c)?255:1;return (0.2126*m[0]*k+0.7152*m[1]*k+0.0722*m[2]*k)/255;};
      return {bg:lum(getComputedStyle(t).backgroundColor),sm:[...t.querySelectorAll('small')].map(e=>lum(getComputedStyle(e).color)),b:lum(getComputedStyle(t.querySelector('b')).color)};});
    ok(tile&&tile.bg>0.55&&tile.sm.length===2&&tile.sm.every(x=>x<0.3)&&tile.b<0.3,T+'gelbe Datumskachel: „So“, Zahl und „Nov“ dunkel auf Gelb '+JSON.stringify(tile));
    let s=await p.evaluate(LOOK,{FIG,REST});
    ok(!some(s.fig).length&&some(s.rest).length<=1,T+'die Übersicht zeigt die Zahlen, um die es geht '+some(s.fig).concat(some(s.rest)).join(' '));
    ok(full(s.fig)&&full(s.rest),T+'ohne Warten ist nichts blass');

    // the server has not answered yet
    await p.evaluate(STUB);await sync(p);await p.waitForTimeout(450);
    s=await p.evaluate(LOOK,{FIG,REST});
    ok(/fl-boot/.test(s.cls)&&pale(s.fig),T+'beim Warten sind die Zahlen blass '+JSON.stringify(Object.fromEntries(Object.entries(s.fig).map(([k,x])=>[k,x.min]))));
    ok(full(s.rest)&&s.nav===1,T+'alles andere bleibt, wie es ist (Datum, Überschriften, Im Blick, Knöpfe, Navigation) '+JSON.stringify(Object.fromEntries(Object.entries(s.rest).filter(([k,x])=>x.n&&x.min!==1).map(([k,x])=>[k,x.min]))));
    ok(!s.layer,T+'nichts liegt über der Seite');

    // the first snapshot through the real listener: the overview is drawn anew
    const d=await p.evaluate(()=>{startFbListener();let e='';try{window._cb({val:()=>fbEncode(G)});}catch(x){e=String(x&&x.message);}return {e,init:_fbInitialLoaded};});
    // the overview is drawn anew: the new figures fade in, they do not jump
    const back=await p.evaluate(()=>{document.getElementById('homeOverlay').style.display='';hxRender();
      const e=document.querySelector('#homeOverlay .hx-att-n b'),g=document.querySelector('#homeOverlay .hx-seg i'),h=document.querySelector('#homeOverlay .hx-hello');
      return {done:document.body.classList.contains('fl-boot-done'),wait:document.body.classList.contains('fl-boot'),
        an:getComputedStyle(e).animationName,dur:getComputedStyle(e).animationDuration,bar:g?getComputedStyle(g).animationName:'',other:getComputedStyle(h).animationName,o:+getComputedStyle(e).opacity};});
    ok(back.done&&!back.wait&&back.an==='flBootIn'&&back.bar==='flBootIn'&&parseFloat(back.dur)>=0.2&&parseFloat(back.dur)<=0.5,T+'die Zahlen und Balken kommen weich zurück ('+back.an+' '+back.dur+')');
    ok(back.o<1&&back.other==='none',T+'im ersten Moment noch blass ('+back.o+'), sonst bewegt sich nichts');
    await p.waitForTimeout(450);
    s=await p.evaluate(LOOK,{FIG,REST});
    ok(!d.e&&d.init&&!/fl-boot( |$)/.test(s.cls)&&full(s.fig)&&full(s.rest),T+'mit der Antwort des Servers sind die Zahlen normal '+d.e);
    await p.clock.fastForward(700);
    ok(!(await p.evaluate(()=>document.body.classList.contains('fl-boot-done'))),T+'danach ist nichts mehr gesetzt');

    // no answer: the figures are normal, the note says whose they are
    await p.evaluate(()=>{_fbInitialLoaded=false;});await sync(p);await p.waitForTimeout(450);
    s=await p.evaluate(LOOK,{FIG,REST});
    ok(pale(s.fig),T+'(wartet wieder: blass)');
    await p.clock.fastForward(8500);await p.waitForTimeout(450);
    s=await p.evaluate(LOOK,{FIG,REST});
    ok(/fl-boot-late/.test(s.cls)&&!/fl-boot( |$)/.test(s.cls)&&full(s.fig)&&full(s.rest),T+'„Keine Verbindung“: Zahlen normal ('+s.cls.replace(/fl-boot-done ?/,'').trim()+')');
    await p.evaluate(()=>{_fbInitialLoaded=true;});await sync(p);
    ok(!errs.length,T+'keine Fehler '+errs.join(' | '));
    await c.close();
  }
  await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
