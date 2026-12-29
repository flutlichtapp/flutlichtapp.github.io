// Jedes kleine Menü geht dort auf, wo man es sieht: ganz im Bild, nichts liegt darüber,
// der erste und der letzte Eintrag lassen sich antippen – von 360 bis 1920 Punkten.
// Anlass: das Menü ⋯ im Trainingsplaner ging am Computer (bis 1440) unter dem
// Bildschirm auf; Vorlage speichern, Drucken und Rückgängig waren nicht zu erreichen.
// node tools/tests/t_menus185.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
// name, how the page comes up, what is clicked (selector), what opens, its entries, [from width, to width]
const M=[
 ['Benutzer',"hxGo('home')",'[onclick^="hxUserMenu("]','#userDropdown','button,a,.ud-item',768],
 ['Mannschaft',"hxGo('home')",'[onclick^="hxTeamMenu("]','#teamTabs','.ttab,button',768],
 ['Saison',"hxGo('home')",'[onclick^="hxSeasonMenu("]','#seasonTabs','.stab,button',768],
 ['Nachrichten',"hxGo('home')",'[onclick^="hxNotif("]','.notif-panel','button,.notif-item,.notif-empty,div'],
 ['Links',"hxGo('home')",'[onclick^="hxLinks("]','#linksDropdown','a,input,button',768],
 ['Aktivität',"hxGo('home')",'[onclick^="hxActivity("]','#hxActivity','div',768],
 ['Ansicht',"hxGo('table')",'[onclick^="toggleViewMenu2("]','#viewDropdown2','.vd-item',768],
 ['Legende',"hxGo('table')",'#btn-legend','#legendPop','.li',768],
 ['Zelle unten rechts',"hxGo('table');mxRange('past')",'CELL','#cellStMenu','.ssx-menu-i',768],
 ['Kalender +',"hxGo('cal')",'#cal-add-one','#calxMenu','.calx-mi'],
 ['Kalender ⋯',"hxGo('cal')",'#cal-more','#calxMenu','.calx-mi'],
 ['Statistik, Export',"hxGo('stats')",'.db-export-btn','#db-export-dd','button,div'],
 ['Termin, erster Name',"openSessStats(IX('Di 10.11'))",'#ss-hx-att .ssx-chip >> nth=0','#ssx-menu','.ssx-menu-i'],
 ['Termin, letzter Name',"openSessStats(IX('Di 10.11'))",'#ss-hx-att .ssx-chip >> nth=-1','#ssx-menu','.ssx-menu-i'],
 ['Termin, Liste oben',"openSessStats(IX('Di 10.11'))",'#pnav-s [onclick^="pnavMenu("]','.pnav-menu,#pnavMenu','button'],
 ['Tore, letzter Spieler',"openSessStats(IX('So 25.10'));ssAttOpen(IX('So 25.10'),1)",'#ss-att-body button.ssa-st >> nth=-1','#ssa-menu','.ssa-menu-i'],
 ['Spieler, Foto',"openPlayerStats(3)",'#ps-avatar-wrap','.photo-menu','.photo-menu-item'],
 ['Spieler, Status in der Liste',"openPlayerStats(3);document.querySelector('#moPlayer .ps-more').open=true",'#ps-sessions button.sr-st >> nth=-1','#ssx-menu.open,[id^="am_"][style*="block"]','button,div'],
 ['Neuer Spieler, Position',"openM('moAddPlayer')",'#moAddPlayer [onclick*="togglePosDD("] >> nth=0','.pos-dd.open .pos-dd-list','button,div'],
 ['Trainingsplan ⋯',"tplOpen(IX('Di 10.11'))",'.tpl-morebtn','#tplMoreMenu','button'],
];
(async()=>{const b=await chromium.launch();const none=new Set(M.map(m=>m[0]));
 for(const [W,H] of [[360,640],[393,851],[768,1024],[1024,768],[1180,820],[1280,720],[1366,657],[1440,780],[1536,730],[1920,950]]){const ph=W<768;
 const c=await b.newContext({viewport:{width:W,height:H},isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
 await p.evaluate(()=>{window.alert=()=>{};window.confirm=()=>true;G.pubCleanedAt=1;G.quickLinks=[{text:'Spielplan',url:'https://example.org/'}];G.teamList.push('U17');G.db['U17__2026/27']={sessions:[],players:[]};window.IX=d=>cd().sessions.findIndex(s=>s.date===d);document.getElementById('homeOverlay').style.display='';hxGo('home');render();});
 const bad=[];let n=0;
 for(const [name,go,sel,box,item,from] of M){if(from&&W<from)continue;
  await p.evaluate(()=>{tplClose();document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id));document.body.click();});await p.waitForTimeout(60);await p.evaluate(go);await p.waitForTimeout(350);
  let s=sel;if(sel==='CELL')s=await p.evaluate(()=>{const v=document.getElementById('tableWrap').getBoundingClientRect(),L=[...document.querySelectorAll('#tBody td.cs[onclick*="cellOpenMenu("]')].filter(t=>{const r=t.getBoundingClientRect();return r.right<Math.min(v.right,innerWidth)-2&&r.bottom<Math.min(v.bottom,innerHeight)-2&&r.left>v.left+260;});L[L.length-1].setAttribute('data-mt','1');return '[data-mt="1"]';});
  const t=p.locator(s).first();const vis=await t.isVisible().catch(()=>false);if(!vis)continue;
  await t.scrollIntoViewIfNeeded().catch(()=>{});try{if(ph)await t.tap({timeout:3000});else await t.click({timeout:3000});}catch(e){bad.push(name+': Knopf verdeckt');continue;}await p.waitForTimeout(180);
  const r=await p.evaluate(([box,item])=>{const m=[...document.querySelectorAll(box)].find(e=>e.getClientRects().length);if(!m)return 'geht nicht auf';const q=m.getBoundingClientRect(),R=Math.round;
   if(q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1)return 'außerhalb: '+[q.left,q.top,q.right,q.bottom].map(R).join();
   const I=[...m.querySelectorAll(item)].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height>8);for(const e of [I[0],I[I.length-1]]){if(!e)continue;e.scrollIntoView({block:'nearest'});const x=e.getBoundingClientRect(),h=document.elementFromPoint(x.left+Math.min(x.width/2,60),x.top+x.height/2);if(!h||!(m.contains(h)))return 'verdeckt: '+(e.textContent||'').trim().slice(0,30)+' von '+(h?h.id||h.className:'nichts');}
   return '';},[box,item]);
  n++;none.delete(name);if(r)bad.push(name+': '+r);
  await p.keyboard.press('Escape');}
 ok(!bad.length&&!errs.length,W+'×'+H+': '+n+' Menüs ganz im Bild und antippbar'+(bad.length?' – '+bad.join(' | '):'')+errs.join(' | '));await c.close();}
 ok(!none.size,'jedes Menü war dabei '+[...none].join(', '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
