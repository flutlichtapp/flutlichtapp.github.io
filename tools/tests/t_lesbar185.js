// Jeder Bildschirm der Demo, hell und Nacht, Handy und Computer: Lässt sich jeder Text lesen?
// Gerechnet wird der Kontrast der Schrift gegen das, was wirklich dahinter liegt (auch
// halbdurchsichtige Schichten und Verläufe), auch in leeren Eingabefeldern. Unter 2,4 : 1 ist es ein Fehler; bewusst
// Blasses (vergangen, nicht wählbar) zählt nicht. Anlass (29.12.2026): „Eintragen“ in
// „Spiel hinzufügen“ war hellorange auf rosa, in Nacht standen Namen weiß auf weiß.
// node tools/tests/t_lesbar185.js [index.html]   (LIM=3 zeigt mehr)
const {chromium}=require('playwright');require('./netz.js');const path=require('path');const HTML=path.resolve(process.argv[2]||path.join(__dirname,'..','..','index.html'));const LIM=+(process.env.LIM||2.4);
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const H=`const S=cd().sessions,now=Date.now(),held=i=>sessTookPlace(S[i],UI.currentSeason);const last=(t,n=0)=>S.map((s,i)=>i).filter(i=>S[i]&&S[i].type===t&&held(i)).slice(-1-n)[0],next=(t,n=0)=>S.map((s,i)=>i).filter(i=>S[i]&&S[i].type===t&&_rpeStartMs(S[i])>now)[n];const click=q=>{const e=typeof q==='string'?document.querySelector(q):q;if(!e)throw new Error('nicht da: '+q);const r=e.getBoundingClientRect();e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));};`;
// name, step in the page, [wait]
const TR=[
 ['uebersicht',''],['uebersicht-ende','document.getElementById("homeOverlay").scrollTop=9999;'],
 ['tabelle',"hxGo('table');"],['tabelle-spiele',"hxGo('table');mxType('match');"],['tabelle-zukunft',"hxGo('table');mxType('all');mxRange('future');"],['tabelle-alles',"hxGo('table');mxRange('all');mxFold();"],['tabelle-zurueck',"hxGo('table');mxFold();"],
 ['liste-spieler',"hxGo('table');mxpView('players');"],['liste-termine',"hxGo('table');mxpView('sess');"],['liste-letztes',"hxGo('table');maSelectSession(last('match'));"],['liste-ende',"hxGo('table');const l=document.getElementById('maList');if(l)l.scrollTop=9999;"],
 ['kalender',"hxGo('cal');"],['kalender-vor',"hxGo('cal');calNavMonth(1);"],['kalender-zurueck',"hxGo('cal');calNavMonth(-1);"],['kalender-tag',"hxGo('cal');openEventTypeChooser('2026-11-19');"],
 ['kader',"hxGo('team');switchTab('spieler');"],['kader-ziele',"hxGo('team');switchTab('ziele');"],['kader-videos',"hxGo('team');switchTab('videos');"],['kader-auswahl',"hxGo('team');switchTab('spieler');toggleMultiSelectMode();document.querySelectorAll('#moTeamMgr .pl-row')[1].click();"],['kader-ende',"hxGo('team');switchTab('spieler');document.querySelectorAll('#moTeamMgr .tpanel.active *').forEach(e=>{if(e.scrollHeight>e.clientHeight+20)e.scrollTop=9999;});"],
 ['tafel',"openSpieltagKader(next('match'));"],['tafel-training',"openSpieltagKader(next('training'));"],
 ['spieler',"openPlayerStats(1);"],['spieler-ende',"openPlayerStats(1);document.querySelector('#moPlayer .mob').scrollTop=99999;"],['spieler-2',"openPlayerStats(6);"],['spieler-bearb',"openPlayerStats(4,{edit:true});"],['spieler-statistik',"openPlayerStats(4);openPlayerStatsExt();"],['spieler-aus-kader',"hxGo('team');switchTab('spieler');openPlayerStats(3);"],
 ['termin-spiel',"openSessStats(next('match'));"],['termin-spiel-alt',"openSessStats(last('match'));"],['termin-spiel-alt-ende',"openSessStats(last('match'));document.querySelector('#moSession2 .mob').scrollTop=99999;"],['termin-training',"openSessStats(next('training'));"],['termin-training-alt',"openSessStats(last('training'));"],['termin-bearb',"openSessStats(next('match'));toggleSessEdit();"],['termin-bearb-tr',"openSessStats(next('training'));toggleSessEdit();"],['termin-menue',"openSessStats(next('match'));click('#moSession2 .ssx-chip, #moSession2 .ssx-p, #moSession2 [onclick*=\"_ssxMenu\"]');"],
 ['termin-liste',"openSessStats(last('match'));ssAttOpen(last('match'),1);"],['termin-erinnern',"ssRemindOpen(next('match'));"],
 ['erfassen',"rcOpen(last('training'));"],['erfassen-spiel',"rcOpen(last('match'));"],['bericht-spiel',"sbOpen(last('match'));"],
 ['spieltag',"hxGo('lineup');"],['spieltag-feld',"hxGo('lineup');click('#lp-slots [data-slot]');"],['spieltag-bank',"hxGo('lineup');click('.lp-sub-circle');"],['spieltag-leer',"openLineupPlanner(next('match',1));"],['spieltag-alt',"openLineupPlanner(last('match'));"],['spieltag-system',"openLineupPlanner(next('match'));lpState.formation='4-4-2';lpRender();"],['spieltag-ohne',"openLineupPlanner(next('match'));lpState.slots={};lpState.subs=[];lpRender();"],['spieltag-gast',"openLineupPlanner(next('match'));lpState.guests=[{ref:'g_1',name:'Gast Eins',nr:77,pos:'ST'}];lpState.subs[0]='g_1';lpRender();"],
 ['saison',"kaderGo('saison');"],['saison-feld',"kaderGo('saison');click('#slp-slots [data-slot-id]');"],['saison-status',"kaderGo('saison');slpOpenStatusList();"],['saison-leer',"kaderGo('saison');slpState.slots={};slpRender();"],['saison-system',"kaderGo('saison');slpState.formation='3-5-2';slpRender();"],
 ['statistik',"hxGo('stats');"],['stat-spieler',"hxGo('stats');dbPage('team');"],['stat-zeit',"hxGo('stats');dbPage('zeit');"],['stat-last',"hxGo('stats');dbPage('last');"],['woche-vor',"openWeekReport(-1);"],['statistik-mitte',"hxGo('stats');document.getElementById('db-content').scrollTop=900;"],['statistik-ende',"hxGo('stats');document.getElementById('db-content').scrollTop=99999;"],
 ['woche',"hxGo('week');"],['woche-vor',"hxGo('week');dbWeekReportNav(-1);"],
 ...['konto','darstellung','benach','team','trainer','verein','daten'].map(s=>['set-'+s,`openSettings('${s}');`]),['set-backup','openBackupModal();'],['set-trash','openTrash();'],['set-audit','openAuditLog();'],['set-team-ende',"openSettings('team');document.querySelectorAll('#moSettings *').forEach(e=>{if(e.scrollHeight>e.clientHeight+20)e.scrollTop=99999;});"],['set-start',"openSettings();"],['set-verwaltung',"openSettings('verwaltung');"],
 ['trainer-profil',"openTrainerProfile(0);"],['trainer-bearb',"openTrainerProfile(1);"],
 ['suche',"openSearch();"],['neuigkeiten',"openNews(1);"],['kuerzel',"openShortcutsHelp();"],['nachricht',"openMsgComposer();"],['vorlagen',"manageTemplates();"],['orte',"openLocationManager();"],['saisonplan',"openGenSch();"],['zeiten',"openResched();"],['pause',"openPause();"],['belastung',"openRpeOverview();"],['datenschutz',"openPriv();"],['export',"openExportIcs();"],
 ['plan',"tplOpen(next('training'));",900],['plan-gruppen',"tplOpen(next('training')).then(()=>tplTab('g'));",900],['plan-statistik',"tplOpen(next('training')).then(()=>tplTab('s'));",900],['plan-platz',"tplOpen(next('training')).then(()=>tplPitchOpen());",900],['plan-platz-lauf',"tplOpen(next('training')).then(()=>{tplPitchOpen();tplPitchView('list');});",900],
 ['mehr',"mobSheetOpen();"],['menue-nutzer',"const u=document.querySelector('.hx-user,#hxUser,[onclick*=\"toggleUserMenu\"]');if(u)click(u);"],['menue-team',"const b=document.querySelector('[onclick*=\"hxTeamMenu\"]');hxTeamMenu(b,null);"],['menue-saison',"const b=document.querySelector('[onclick*=\"hxSeasonMenu\"]');hxSeasonMenu(b,null);"],['menue-links',"hxLinks(document.getElementById('hxLinksItem'),null);"],['menue-aktivitaet',"hxActivity(document.getElementById('hxActItem'),null);"],['glocke',"hxNotif(document.querySelector('.hx-club-bell'),null);"],
 ['legende',"hxGo('table');document.getElementById('btn-legend').click();"],['ansicht',"hxGo('table');document.getElementById('viewDropdown2').classList.add('open');_syncCompactCheck();updateViewChecks();"],['stat-export',"hxGo('stats');toggleDbExportMenu();"],['plan-mehr',"tplOpen(next('training')).then(()=>{const b=document.querySelector('[onclick*=\"tplMore\"]');if(b)b.click();});",900],['zelle',"hxGo('table');const c=[...document.querySelectorAll('#tBody td.cs')].find(x=>/cellOpenMenu/.test(x.getAttribute('onclick')||''));click(c);"],['spieler-mehr',"openPlayerStats(2);document.querySelectorAll('#moPlayer details').forEach(d=>d.open=true);document.querySelectorAll('#moPlayer .ps-more,#moPlayer [onclick*=\"psMore\"]').forEach(e=>{if(e.tagName==='BUTTON')e.click();});"],['neu-spieler',"openM('moAddPlayer');togglePosDD('add-pos1-sel__dd');"],['fuss',"openM('moAddPlayer');togglePosDD('add-foot-sel__dd');"],
 ['alle-hinweise',"hxGo('home');hxFlagsOpen();"],['zurueck',"openSessStats(last('match'));openPlayerFromSession(last('match'),2);"],['zurueck-2',"openSessStats(last('match'));openPlayerFromSession(last('match'),2);playerGoBack();"],
 // 1.2.198: the windows in their new dress
 ['kader-menue',"hxGo('team');switchTab('spieler');const b=document.getElementById('btn-mgr-multi');if(b&&b.getClientRects().length)b.click();"],
 ['termin-neu',"openCalEvent(null,20261112);_ceSelected.add(1);renderCeTeilnList();"],['termin-eigen-aendern',"openCalEvent('cev_t1');"],
 ['termin-spiel-bearb',"openSessStats(next('match'));toggleSessEdit();"],['termin-training-bearb',"openSessStats(next('training'));toggleSessEdit();"],
 ['spieler-bearb-details',"openPlayerStats(2);togglePlayerEdit();document.querySelectorAll('#moPlayer details').forEach(d=>d.open=true);"],['trainer-bearb-1',"openTrainerProfile(0);if(!_tpEditing)tpToggleEdit();"],
 ['verschieben',"if(!G.teamList.includes('U17'))G.teamList.push('U17');hxGo('team');switchTab('spieler');if(!_multiSelMode)toggleMultiSelectMode();multiSelectToggle(1);bulkMoveToTeam();"],
 ['alle-bewertungen',"openSessStats(last('match'));rpeAllOpen(last('match'));"],['hinweis',"hxGo('home');showSaveFlash('⚠ Nur auf diesem Gerät gespeichert');"],
 ['nachricht-lesen',"showMessageModal({id:'x1',text:'Bitte die Trikots mitbringen.',from:'Kai',by:'Kai',ts:Date.now(),to:'all'},true);"],
 ['termin-eigen',"viewCalEvent('cev_t1');"],['wartung',"CU={name:'Admin',role:'admin',teams:[],loginAt:1};openAdmin('wartung');"],
 ['spieler-link',"openPlayerStats(4,{edit:true});document.querySelectorAll('#moPlayer details').forEach(d=>d.open=true);"],
 ['spieler-details',"openPlayerStats(2);document.querySelectorAll('#moPlayer details').forEach(d=>d.open=true);"],
 ['saison-fragen',"kaderGo('saison');slpState.formation='3-5-2';slpRender();closeSeasonLineup();"],
 // 1.2.187/188: absence entered by a trainer, squad depth, search, friendly, substitutions, entries that wait
 ['abwesend',"abwNew(3);abnLen(14);"],['abwesend-aendern',"abwNew(3);abnSave();const k=Object.keys(cd().players[3].abw||{})[0];abwNew(3,{key:k});"],['abwesend-termin',"abwNew(3);abnLen(21);abnSave();openSessStats(next('training'));document.querySelector('.ssx-abw')?.scrollIntoView({block:'center'});"],
 ['kadertiefe',"kaderGo('saison');depthOpen();"],['kadertiefe-ende',"kaderGo('saison');depthOpen();document.querySelector('#moDepth .mob').scrollTop=9999;"],['kadertiefe-sommer',"kaderGo('saison');cd().players.forEach((q,i)=>{if(i%3===0)q.birthdate='2008-03-0'+(1+i%9);});depthOpen();depthNext(true);"],
 ['suche-spieler',"openSearch();document.getElementById('search-input').value='iv';renderSearchResults();"],['neues-spiel',"openM('moMatch');setMK('test');"],['bericht-wechsel',"sbOpen(last('match'));sbSubStart();"],
 // 1.2.192/194: a tournament with squad, pairs and results (from here on the next match is one)
 ['turnier',"openSessStats(__tur());"],['turnier-bearb',"openSessStats(__tur());toggleSessEdit();document.getElementById('ss-e-mk').scrollIntoView({block:'center'});"],['turnier-wechsel',"turWpOpen(__tur());"],['turnier-wechsel-gewaehlt',"turWpOpen(__tur());wpCell('p1',0);"],['turnier-wechsel-leer',"const s=cd().sessions[__tur()],x=s.tur;s.tur={};turWpOpen(__tur());s.tur=x;"],['turnier-wechsel-voll',"const s=cd().sessions[__tur()],x=JSON.parse(JSON.stringify(s.tur));for(let i=0;i<9;i++){const q=document.querySelector('.wp-f .rc-sc');turWpOpen(__tur());const z=document.querySelector('.wp-f .rc-sc');if(z)z.click();}s.tur=x;"],
 ['turnier-ergebnisse',"sbOpen(__tur());"],['turnier-uebersicht',"__tur();render();hxRender();"],['turnier-tafel',"openSpieltagKader(__tur());"],['turnier-kader',"squadOpen(__tur());"],['turnier-nachruecker',"squadOpen(__tur(),true);"],['turnier-anwesenheit',"const i=__tur();hxGo('table');_maDay=todaySK();_maSelectedSi=i;render();"],['turnier-frage',"const s=cd().sessions[__tur()];_uqE={a:{id:'a',ty:'q',k:'U19__2026/27',s:[s.date+'|m'],path:['tur','wp'],o:{},n:{n:4,p1:['Max','Finn']},c:{n:4,p1:['Max','Noah']},ask:1,t:Date.now()}};uqOpen();"],['turnier-neu',"openM('moMatch');setMK('tur');"],
 ['set-bild',"openSettings('verein');document.querySelectorAll('#setLogoDel,#setHeroDel,#add-photo-del').forEach(b=>b.style.display='');"],
];
const scan=lim=>{
  const memo={};const col=s=>{if(memo[s])return memo[s];const m=s.match(/^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)$/);if(m)return memo[s]=[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]];
    const q=s.match(/^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)$/);return memo[s]=q?[q[1]*255,q[2]*255,q[3]*255,q[4]===undefined?1:+q[4]]:[0,0,0,0];};
  const over=(t,b)=>[0,1,2].map(i=>t[i]*t[3]+b[i]*(1-t[3])).concat(1);
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
  const con=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  const out=[];let n=0;
  for(const el of document.body.querySelectorAll('*')){
    if(el.namespaceURI.includes('svg')||/^(SCRIPT|STYLE|TEMPLATE|OPTION|NOSCRIPT)$/.test(el.tagName))continue;   // names on the pitch lie on drawn circles
    let t='';for(const x of el.childNodes)if(x.nodeType===3)t+=x.data;t=t.trim();if(!t&&el.tagName==='INPUT'&&/text|number|date|time|email|tel|url|search/.test(el.type))t=el.value||'(leer)';if(!t&&el.tagName==='SELECT')t=(el.selectedOptions[0]||{}).textContent||'';if(!t&&el.tagName==='TEXTAREA')t=el.value||'(leer)';
    if(!t||!/[\p{L}\p{N}]/u.test(t)||!el.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}))continue;
    const r=el.getBoundingClientRect(),c=getComputedStyle(el);if(r.width<2||r.height<2||parseFloat(c.fontSize)<1||r.right<0||r.x>innerWidth)continue;
    const mx=Math.min(Math.max(r.x+Math.min(r.width/2,20),0),innerWidth-1),my=r.y+r.height/2;
    if(my>=0&&my<innerHeight){const h=document.elementFromPoint(mx,my);if(h&&h!==el&&!el.contains(h)&&!h.contains(el))continue;}else if(!el.closest('.mo.open,#homeOverlay,#playerModeWrap,.page'))continue;
    let op=1;for(let e=el;e;e=e.parentElement)op*=+getComputedStyle(e).opacity;if(op<.7)continue;
    const lay=[];let skip=false,done=false;
    for(let e=el;e&&!done;e=e.parentElement){const s=getComputedStyle(e);if(s.filter!=='none'&&/invert|brightness/.test(s.filter)){skip=true;break;}const bi=s.backgroundImage;
      if(bi!=='none'){const h=(s.backgroundSize.split(',')[0].match(/([\d.]+)px$/)||[])[1],in1=!(/^no-repeat/.test(s.backgroundRepeat)&&h&&my>e.getBoundingClientRect().top+ +h);
        if(/gradient/.test(bi)&&in1){const cs=(bi.match(/rgba?\([^)]*\)|color\([^)]*\)/g)||[]).map(col);if(cs.length){lay.push(cs);if(cs.every(x=>x[3]>=.99))done=true;}}
        else if(/url\(/.test(bi)&&(!/no-repeat/.test(s.backgroundRepeat)||/cover/.test(s.backgroundSize))){skip=true;break;}}
      if(!done){const b=col(s.backgroundColor);if(b[3]>0){lay.push([b]);if(b[3]>=.99)done=true;}}}
    if(skip)continue;n++;
    const all=[];const rec=(i,b)=>{if(i<0){all.push(b);return;}for(const x of lay[i])rec(i-1,over(x,b));};rec(lay.length-1,[255,255,255,1]);
    const fg=col(c.color);let w=99;for(const b of all.slice(0,64))w=Math.min(w,con(over([fg[0],fg[1],fg[2],fg[3]*op],b),b));
    if(w<lim&&!el.matches('.sr-st,.ma-btn,.calx-dn'))out.push(w.toFixed(2)+' '+el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+'.'+(el.getAttribute('class')||'').trim().replace(/\s+/g,'.')+' „'+t.replace(/\s+/g,' ').slice(0,30)+'“');}
  return {out,n};
};
const reset=()=>{const d=document.getElementById('_slpDraftDialog');if(d)d.querySelector('[data-act=discard]').click();
  for(let i=0;i<6;i++){const o=[...document.querySelectorAll('.mo.open')].pop();if(!o)break;try{closeM(o.id);}catch(e){}o.classList.remove('open');}
  try{if(document.getElementById('tplOverlay').classList.contains('open'))tplClose();}catch(e){}
  for(const [id,f] of [['moLineup','closeLineupPlanner'],['moSeasonLineup','closeSeasonLineup'],['rcOverlay','rcClose'],['sbOverlay','sbClose']])try{const e=document.getElementById(id);if(e&&e.classList.contains('open')){window[f]();e.classList.remove('open');}}catch(e){}
  {const e=document.getElementById('_slpDraftDialog');if(e)e.querySelector('[data-act=discard]').click();}
  try{mobSheetClose();}catch(e){}document.querySelectorAll('.ssx-menu.open,.team-tabs.open,.notif-panel.open,#linksDropdown.open,#userDropdown.open').forEach(e=>e.classList.remove('open'));
  try{document.getElementById('hxActivity').hidden=true;}catch(e){}CU=window.__cu||CU;try{hxGo('home');}catch(e){}};
// what the demo does not have: an own event with people, leftovers for „Wartung“, a template, a link, a note at a backup
const fill=()=>{window.__cu=CU;
  window.__tur=()=>{const D=cd(),i=D.sessions.findIndex(s=>s.type==='match'&&_rpeStartMs(s)>Date.now()),s=D.sessions[i],n=k=>D.players[k].name;if(s.mk==='tur')return i;
    G.matchLineups[_mlKey(UI.currentTeam,UI.currentSeason,i)]={sessDate:s.date,formation:'4-2-3-1',slots:{gk:0,cb1:1},subs:[]};D.players[4].s[i]=0;
    Object.assign(s,{mk:'tur',label:'Hallencup Lindenau',duration:240,squad:{p:D.players.slice(0,12).map(q=>q.name),out:[],meet:'09:00',where:'Bahnhof',t:Date.now()-36e5,by:'Kai'},tur:{g:[{k:1,o:'SV Westfeld',f:2,a:1,sc:[n(9)]},{k:2,o:'TuS Lindenau',f:0,a:1}],pl:3,of:8,wp:{n:4,tw:[n(0)],p1:[n(3),n(4)],p2:['',n(2)],p3:[n(5),n(6),n(7)]},t:1,by:'Kai'}});return i;};
  const D=cd(),k=calEventsKey(),i=D.sessions.findIndex(s=>_rpeStartMs(s)>Date.now());getCalEvents().push({id:'cev_t1',name:'Mannschaftsabend',date:D.sessions[i].date,time:'19:00',note:'Bitte pünktlich',players:[0,1,2]});G.calEvents['U17__2024/25']=[{id:'o1',name:'Altes Fest',date:'So 10.10'}];G.quickLinks=[{text:'Tabelle',url:'https://example.org'}];
  if(!Array.isArray(G.sessionTemplates))G.sessionTemplates=[];G.sessionTemplates.push({id:'v1',type:'training',name:'Dienstag',focus:'Pressing',time:'18:30',uses:4,team:UI.currentTeam});};
(async()=>{const b=await chromium.launch();const seen=new Set();let states=0,texts=0;
 const one=async(tag,vp,night)=>{const ph=vp.width<600;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE',reducedMotion:'reduce'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.addInitScript(()=>{window.open=()=>null;});
  await p.clock.install({time:new Date('2026-11-07T10:00:00+01:00')});const go=async q=>{await p.goto('file://'+HTML+q);await p.waitForTimeout(1600);await p.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'});};await go('?demo=1');
  if(night)await p.evaluate(()=>setHxPreset('nacht'));await p.evaluate(`(${fill.toString()})()`);const bad=[],no=[];
  const look=async name=>{states++;const r=await p.evaluate(`(${scan.toString()})(${LIM})`);texts+=r.n;for(const l of r.out){const k=l.replace(/^[\d.]+ /,'').replace(/ „.*/,'');if(!bad.some(z=>z[1]===k)){bad.push([name,k]);console.log('     '+tag+', '+name+': '+l);}}};
  for(const [name,code,w] of TR){await p.evaluate(reset);let e='';try{await p.evaluate(`(async()=>{${H}${code}})()`);}catch(z){e=String(z.message).split('\n')[0];}if(e)no.push(name);await p.waitForTimeout(w?500:130);await look(name);}
  const ids=await p.evaluate(()=>[...document.querySelectorAll('.mo')].map(m=>m.id).filter(Boolean));for(const id of ids){await p.evaluate(reset);await p.evaluate(i=>{try{openM(i);}catch(e){}},id);await p.waitForTimeout(60);await look('Fenster '+id);}
  if(!night&&ph){const tok=await p.evaluate(()=>cd().players.map(q=>q&&q.confirmToken));for(const i of [0,4]){await go('?p='+tok[i]+'&preview=1&demo=1');for(const a of [null,'week','rpe','physio','card','push']){await p.evaluate(a=>{window._hubAction=a;if(a===null)window._rpeOnly=false;try{renderPlayerMode();}catch(e){}},a);await p.waitForTimeout(200);await look('Spieler '+i+' '+(a||'Übersicht'));}}}
  ok(!bad.length,tag+': überall lesbar'+(bad.length?' – '+bad.length+' Stellen nicht':'')+(no.length?' (nicht möglich: '+no.join(', ')+')':''));ok(!errs.length,tag+': keine Fehler '+errs.slice(0,2).join(' | '));await c.close();};
 const PH={width:393,height:851},PC={width:1440,height:860};await Promise.all([one('Handy hell',PH,0),one('Handy Nacht',PH,1)]);await Promise.all([one('PC hell',PC,0),one('PC Nacht',PC,1)]);
 ok(states>500&&texts>20000,'wirklich nachgesehen: '+states+' Bilder, '+texts+' Texte');await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
