// 1.2.179 (Artem 14.12.: „auf dem Handy lässt sich das Trainingsprofil ein
// bisschen nach links und rechts schieben“). Die angeheftete erste Zeile eines
// Fensters (.mob > erste Zeile mit Schließen-Knopf) ragte fest 24 px nach
// beiden Seiten, der Rand des Fensters ist in der kompakten Ansicht (Standard)
// aber 16 px: 8 px Überstand, das Fenster ließ sich seitlich schieben – in 22
// Fenstern, auf dem Handy und am Computer. Jetzt folgt die Zeile dem Rand.
// Auf einem echten Handy nimmt die Bildlaufleiste keinen Platz weg; im Test-
// Browser sind es 8 px – genau der Überstand, deshalb ließ sich das Fenster hier
// nicht schieben, obwohl es breiter war. Für die Handy-Größen stellt der Test
// die Leiste deshalb wie auf dem Handy ein und schiebt dann wirklich.
// node tools/tests/t_rand179.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const all=()=>[...document.querySelectorAll('.mob')].map(m=>{const f=m.firstElementChild;if(!f||!f.matches(':has(button.bs)'))return null;const a=getComputedStyle(m),s=getComputedStyle(f);
  if(s.position!=='sticky')return null;
  return {mo:(m.parentElement&&m.parentElement.id)||'?',pl:parseFloat(a.paddingLeft),pr:parseFloat(a.paddingRight),ml:-parseFloat(s.marginLeft),mr:-parseFloat(s.marginRight),fl:parseFloat(s.paddingLeft)};}).filter(Boolean);
const win=id=>{const m=document.querySelector('#'+id+' > .mob');if(!m||!document.getElementById(id).classList.contains('open'))return null;const f=m.firstElementChild,r=m.getBoundingClientRect(),fr=f.getBoundingClientRect();
  m.scrollLeft=60;const sl=m.scrollLeft;m.scrollLeft=0;
  return {sw:m.scrollWidth,cw:m.clientWidth,sl,out:Math.round(Math.max(0,fr.right-(r.left+m.clientLeft+m.clientWidth),(r.left+m.clientLeft)-fr.left)),doc:document.documentElement.scrollWidth<=innerWidth};};
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:393,height:851},{width:360,height:640},{width:820,height:1180},{width:1536,height:864}]){
  const ph=vp.width<500;
  for(const compact of [true,false]){
   const tag=(ph?'Handy '+vp.width:vp.width<1000?'Tablet '+vp.width:'PC')+(compact?'':' (nicht kompakt)')+': ';
   const c=await b.newContext({viewport:vp,hasTouch:ph,isMobile:ph});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
   await p.evaluate(`(${setupTrainer.toString()})({})`);
   await p.evaluate(`window._all=${all.toString()};window._win=${win.toString()};`);
   if(!compact)await p.evaluate(()=>setAppCompact(false));
   if(ph)await p.addStyleTag({content:'.mob::-webkit-scrollbar{width:0 !important}.mob{scrollbar-gutter:auto !important}'});
   let r=await p.evaluate(()=>({a:_all(),c:document.body.classList.contains('compact')}));
   ok(r.c===compact&&r.a.length>=20,tag+r.a.length+' Fenster mit angehefteter erster Zeile, Ansicht '+(r.c?'kompakt':'normal'));
   const bad=r.a.filter(x=>Math.abs(x.pl-x.ml)>0.5||Math.abs(x.pr-x.mr)>0.5||(x.pl>0&&Math.abs(x.fl-x.pl)>0.5));   // a window with its own head (1.2.198) has no edge: the head spans it all
   ok(!bad.length,tag+'die Zeile ragt genau so weit wie der Rand des Fensters ('+[...new Set(r.a.map(x=>x.pl))].join('/')+' px)'+(bad.length?' – nicht bei: '+bad.map(x=>x.mo+' '+x.pl+'≠'+x.ml).join(', '):''));
   // the windows Artem means, opened for real
   const si=await p.evaluate(()=>cd().sessions.findIndex(s=>s.date==='Di 03.11'));
   await p.evaluate(i=>openSessStats(i),si);await p.waitForTimeout(500);
   r=await p.evaluate(()=>_win('moSession2'));
   ok(!!r&&r.sw<=r.cw&&r.sl===0&&r.out===0&&(!ph||r.doc),tag+'Trainingsprofil: lässt sich nicht seitlich schieben (Breite '+(r?r.sw+' ≤ '+r.cw:'?')+', Kopfzeile ragt '+(r?r.out:'?')+' px, geschoben um '+(r?r.sl:'?')+' px)');
   await p.evaluate(()=>{const m=document.getElementById('moSession2');m.classList.remove('open');});
   await p.evaluate(()=>openPlayerStats(3));await p.waitForTimeout(500);
   r=await p.evaluate(()=>_win('moPlayer'));
   ok(!!r&&r.sw<=r.cw&&r.sl===0&&r.out===0,tag+'Spielerprofil: lässt sich nicht seitlich schieben');
   await p.evaluate(()=>{document.getElementById('moPlayer').classList.remove('open');openSeasonLineup();slpOpenStatusList();});await p.waitForTimeout(500);
   r=await p.evaluate(()=>_win('moSlpStatus'));
   ok(!!r&&r.sw<=r.cw&&r.sl===0&&r.out===0,tag+'Fenster „Bestätigt und spielberechtigt“: lässt sich nicht seitlich schieben');
   ok(!errs.length,tag+'keine Fehler'+(errs.length?': '+errs[0]:''));
   await c.close();}}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
