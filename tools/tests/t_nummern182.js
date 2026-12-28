// 1.2.182 (found 28.12. while moving the U19's rules into settings): what is
// open refers to events and players by number, and the numbers shift when one
// is added, removed or moved.
//  • Bearbeiten: a match gets a new date, then a new time — the time landed on
//    the event that now stood at the old number (a training on the day between)
//  • a date typed on a keyboard moved the event with every digit, and from the
//    second digit on it moved another one
//  • Anwesenheit erfassen / Spielbericht / Kader / Aufstellung / Profil open
//    while another device removes an event or a player: the next tap went to
//    the wrong event or player, under the right heading
// The other device is a second page that runs the app's own functions.
// node tools/tests/t_nummern182.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
  const open=async(vp,opt)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();
    p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(600);
    await p.evaluate(`(${setupTrainer.toString()})(${J(opt||{})})`);await p.evaluate(()=>{window.siOf=d=>cd().sessions.findIndex(s=>s.date===d);});return {c,p};};
  const online=async p=>{await p.evaluate(`(${installFake.toString()})()`);await p.evaluate(()=>{G.pubCleanedAt=1;window.__g=JSON.parse(JSON.stringify(G));startPresence=()=>{};modifyBackups=()=>Promise.resolve();});
    await p.evaluate(`(${startSync.toString()})({server:window.__g,local:window.__g})`);await p.waitForTimeout(600);};
  // the other device: takes the state of this one, does something, sends the result back
  const other=await open({width:1366,height:657});
  const far=async(p,fn,arg)=>{await p.waitForTimeout(1500);const st=await p.evaluate(()=>JSON.stringify(fbDecode(__FB.get('fcf_data'))));
    const out=await other.p.evaluate(async([st,src,arg])=>{G=sanitizeG(JSON.parse(st));CU={name:'Kai',role:'admin',teams:[],loginAt:Date.now()};autoBackupBeforeOp=()=>{};render();
      const yes=setInterval(()=>{const k=document.getElementById('mcd-confirm');if(k&&k.getClientRects().length)k.click();},50);
      await (0,eval)('('+src+')')(arg);clearInterval(yes);G._lastSaveBy='Kai';G._lastSaveAt=Date.now();return JSON.stringify(G);},[st,fn.toString(),arg]);
    await p.evaluate(s=>{__FB.remote('fcf_data',fbEncode(JSON.parse(s)));},out);await p.waitForTimeout(900);};
  const near=(p)=>p.evaluate(()=>cd().sessions.filter(s=>dispToSortKey(s.date)>=20261106&&dispToSortKey(s.date)<=20261115).map(s=>s.date+' '+s.time+' '+(s.label||'Training')).join(' | '));
  const set=(p,id,v)=>p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));},[id,v]);

  // ── A: new date, then new time — in the same form ──
  for(const vp of [{width:393,height:851},{width:1536,height:864}]){
    const {c,p}=await open(vp);const tag=vp.width<500?'Handy':'PC';
    await p.evaluate(()=>openSessStats(siOf('So 08.11')));await p.waitForTimeout(300);await p.click('#ss-edit-toggle');await p.waitForTimeout(200);
    const h0=await p.evaluate(()=>history.length);
    await set(p,'ss-e-date','2026-11-11');await p.waitForTimeout(250);await set(p,'ss-e-time','19:30');await p.waitForTimeout(150);await set(p,'ss-e-lbl','SG Heidekamp II');await p.waitForTimeout(150);await set(p,'ss-e-dur','80');await p.waitForTimeout(200);
    const l=await near(p);
    ok(l==='Fr 06.11 18:30 Training | Di 10.11 18:30 Training | Mi 11.11 19:30 SG Heidekamp II | Fr 13.11 18:30 Training | So 15.11 13:00 RW Seefeld','A '+tag+': Spiel auf Mi 11.11. verlegt, dann 19:30, Gegner und Dauer: alles beim Spiel – '+l);
    const s=await p.evaluate(()=>({t:document.getElementById('ss-title').textContent,edit:document.getElementById('ss-edit-toggle').classList.contains('active')&&document.getElementById('ss-edit').getClientRects().length>0,d:document.getElementById('ss-e-date').value,dur:[cd().sessions[siOf('Di 10.11')].duration,cd().sessions[siOf('Mi 11.11')].duration],h:history.length}));
    ok(/^Mi 11\.11 – SG Heidekamp/.test(s.t)&&s.edit&&s.d==='2026-11-11'&&s.dur[1]===80&&s.dur[0]!==80,'A '+tag+': das Formular bleibt offen, Titel „'+s.t+'“');
    ok(s.h===h0,'A '+tag+': kein zusätzlicher Schritt für die Zurück-Taste');
    ok(!p.errs.length,'A '+tag+': keine Fehler '+p.errs.join(' | '));await c.close();
  }
  // ── B: typed on the keyboard ──
  {
    const {c,p}=await open({width:1536,height:864});
    await p.evaluate(()=>{window.__ch=[];const f=updSessDate;updSessDate=function(si,v){window.__ch.push(v);return f.apply(this,arguments);};openSessStats(siOf('So 08.11'));});await p.waitForTimeout(300);await p.click('#ss-edit-toggle');await p.waitForTimeout(200);
    const all0=await p.evaluate(()=>cd().sessions.map(s=>s.date+s.time).join());
    await p.evaluate(()=>{const e=document.getElementById('ss-e-date');e.focus();e.dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));
      ['2026-11-01','2026-11-12'].forEach(v=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});});await p.waitForTimeout(200);
    ok(await p.evaluate(()=>window.__ch.length)===0&&all0===await p.evaluate(()=>cd().sessions.map(s=>s.date+s.time).join()),'B: während des Tippens (01.11., dann 12.11.) wird nichts verschoben');
    await p.focus('#ss-e-time');await p.waitForTimeout(250);
    ok(J(await p.evaluate(()=>window.__ch))==='["2026-11-12"]'&&/Di 10\.11 18:30 Training \| Do 12\.11 13:00 SG Heidekamp/.test(await near(p)),'B: beim Verlassen des Feldes gilt das Datum, ein Termin verschoben – '+(await near(p)));
    // real keys, and Enter
    const r=await p.evaluate(()=>{const q=document.getElementById('ss-e-date').getBoundingClientRect();return [q.left,q.top+q.height/2];});
    const c0=await p.evaluate(()=>cd().sessions.map(s=>s.date+'|'+(s.label||'')));
    await p.mouse.click(r[0]+16,r[1]);await p.keyboard.type('10',{delay:60});await p.keyboard.press('Enter');   // the day or the month, as the browser's language has itawait p.waitForTimeout(300);
    const c1=await p.evaluate(()=>cd().sessions.map(s=>s.date+'|'+(s.label||'')));
    const gone=c0.filter(x=>!c1.includes(x)),neu=c1.filter(x=>!c0.includes(x));
    ok(gone.length===1&&neu.length===1&&/SG Heidekamp/.test(gone[0])&&/SG Heidekamp/.test(neu[0]),'B: echte Tasten und Enter: nur das geöffnete Spiel ist verschoben ('+(gone[0]||'–')+' → '+(neu[0]||'–')+')');
    // outside the season
    const before=await p.evaluate(()=>cd().sessions.map(s=>s.date).join());
    await p.evaluate(()=>{window.__dl.length=0;});await set(p,'ss-e-date','2027-08-08');await p.waitForTimeout(150);
    ok(before===await p.evaluate(()=>cd().sessions.map(s=>s.date).join())&&/Saison 2026\/27 wählen \(01\.07\.2026 bis 30\.06\.2027\)/.test(await p.evaluate(()=>window.__dl[0]||'')),'B: Datum außerhalb der Saison: Hinweis, nichts verschoben');
    ok(await p.evaluate(()=>{const s=cd().sessions[currentSI];return document.getElementById('ss-e-date').value===dispToISO(s.date);}),'B: im Feld steht wieder das richtige Datum');
    await set(p,'ss-e-date','');await p.waitForTimeout(100);
    ok(await p.evaluate(()=>document.getElementById('ss-e-date').value===dispToISO(cd().sessions[currentSI].date)),'B: Feld geleert: das Datum steht wieder da');
    // picked, then typed back
    await p.evaluate(()=>{const e=document.getElementById('ss-e-date');e.focus();});await set(p,'ss-e-date','2026-11-11');await p.waitForTimeout(150);
    await p.evaluate(()=>{const e=document.getElementById('ss-e-date');e.focus();e.dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));e.value='2026-10-14';e.dispatchEvent(new Event('change',{bubbles:true}));e.blur();});await p.waitForTimeout(200);
    ok(await p.evaluate(()=>cd().sessions[currentSI].date.endsWith('14.10')&&cd().sessions[currentSI].type==='match'),'B: erst ausgewählt, dann getippt: beides gilt');
    // a suspension's date, typed
    const bn=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),D=cd(),i=siOf('So 01.11'),q=D.players[5];q.cards=[];q.cards[i]='r';D.sessions[i].rep={st:[q.name]};sbOpen(i);await w(150);const f=()=>document.querySelector('.sb-ban input[type=date]');const e=f();e.focus();e.dispatchEvent(new KeyboardEvent('keydown',{key:'2',bubbles:true}));e.blur();await w(50);const a=JSON.stringify(D.sessions[i].rep.ban||null);
      const g=f();g.focus();g.dispatchEvent(new KeyboardEvent('keydown',{key:'2',bubbles:true}));g.value='2026-11-02';g.dispatchEvent(new Event('change',{bubbles:true}));const same=g.isConnected;g.value='2026-11-29';g.dispatchEvent(new Event('change',{bubbles:true}));g.blur();await w(50);return {a,same,b:D.sessions[i].rep.ban};});
    ok(bn.a==='null'&&bn.same&&JSON.stringify(bn.b)==='{"Noah Becker":"2026-11-29"}','B: „bis“ einer Sperre getippt: gilt erst am Ende, eine Taste allein ändert nichts '+JSON.stringify(bn));
    ok(!p.errs.length,'B: keine Fehler '+p.errs.join(' | '));await c.close();
  }
  // ── C: one computer, an open panel and something else changes the list ──
  {
    const {c,p}=await open({width:1536,height:864});
    const st=()=>p.evaluate(()=>{const S=cd().sessions;return {t:document.getElementById('ss-title').textContent,i:S[currentSI]&&S[currentSI].date,j:S[_currentSessIdx]&&S[_currentSessIdx].date,f:[...document.querySelectorAll('#moSession2 [onchange*="updSessTime("]')].map(e=>S[+e.getAttribute('onchange').match(/\((\d+)/)[1]].date).join()};});
    const right=(x,d)=>x.t.startsWith(d)&&x.i===d&&x.j===d&&x.f===d;
    await p.evaluate(()=>{hxGo('cal');openSessStats(siOf('So 08.11'));});await p.waitForTimeout(300);
    await p.evaluate(()=>{openM('moSession');document.getElementById('newDate').value='2026-11-07';addTraining();});await p.waitForTimeout(300);
    let x=await st();ok(right(x,'So 08.11'),'C: Training davor hinzugefügt: der offene Termin bleibt So 08.11 '+J(x));
    await p.evaluate(()=>undo());await p.waitForTimeout(200);x=await st();ok(right(x,'So 08.11'),'C: Rückgängig: ebenso');
    await p.evaluate(()=>redo());await p.waitForTimeout(200);x=await st();ok(right(x,'So 08.11'),'C: Wiederholen: ebenso');
    // typing while the list shifts
    await p.click('#ss-edit-toggle');await p.waitForTimeout(150);await p.focus('#ss-e-link');await p.keyboard.type('https://beispiel');
    await p.evaluate(()=>{snap();const D=cd();D.sessions.splice(0,1);D.players.forEach(q=>_sessRemoveAt(q,0));saveG();});await p.waitForTimeout(250);
    await p.keyboard.type('.de');await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(200);
    x=await st();const ln=await p.evaluate(()=>cd().sessions.filter(s=>s.planLink).map(s=>s.date+' '+s.planLink));
    ok(right(x,'So 08.11')&&J(ln)==='["So 08.11 https://beispiel.de"]','C: beim Tippen verschoben: Text und Feld bleiben, gespeichert beim richtigen Termin '+J(ln));
    // a player removed next to an open profile
    await p.evaluate(()=>{closeM('moSession2');hxGo('team');openPlayerStats(5);});await p.waitForTimeout(250);
    await p.evaluate(()=>{setTimeout(()=>document.getElementById('mcd-confirm').click(),200);autoBackupBeforeOp=()=>{};return delPlayer(1);});await p.waitForTimeout(300);
    const pr=await p.evaluate(()=>({n:cd().players[currentPI].name,h:document.getElementById('moPlayer').innerText.includes('Noah Becker'),row:[...document.querySelectorAll('#tmgr-pl-list .pl-row[data-pi]')].filter(e=>e.querySelector('.pl-name').textContent.startsWith(cd().players[+e.dataset.pi].name)).length+'/'+document.querySelectorAll('#tmgr-pl-list .pl-row[data-pi]').length,n2:cd().players.length}));
    ok(pr.n==='Noah Becker'&&pr.h&&pr.n2===14&&pr.row==='14/14','C: Spieler gelöscht, Profil daneben bleibt Noah Becker, die Liste ist neu '+J([pr.n,pr.h,pr.n2,pr.row]));
    // onto a day that already has a training at the same time: two events alike
    await p.evaluate(()=>{closeM('moPlayer');openSessStats(siOf('Fr 13.11'));});await p.waitForTimeout(200);await p.click('#ss-edit-toggle');await p.waitForTimeout(120);
    await p.evaluate(()=>{const S=cd().sessions;window.__a=S[siOf('Fr 13.11')];window.__b=S[siOf('Di 10.11')];});
    await set(p,'ss-e-date','2026-11-10');await p.waitForTimeout(200);await set(p,'ss-e-time','20:15');await p.waitForTimeout(150);
    ok(await p.evaluate(()=>window.__a.time==='20:15'&&window.__b.time==='18:30'&&cd().sessions[currentSI]===window.__a),'C: auf einen Tag verlegt, an dem schon ein gleiches Training ist: die neue Uhrzeit bekommt das verlegte');
    // a change inside another one, and one that is never saved
    const nest=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),D=cd(),rm=()=>{D.sessions.splice(0,1);D.players.forEach(q=>_sessRemoveAt(q,0));};openSessStats(siOf('So 15.11'));await w(80);
      snap();rm();snap();rm();saveG();const a=D.sessions[currentSI].date;await w(50);snap();rm();await w(50);const b=D.sessions[currentSI].date;openSessStats(siOf('So 08.11'));await w(50);snap();saveG();await w(50);return [a,b,D.sessions[currentSI].date];});
    ok(J(nest)==='["So 15.11","So 15.11","So 08.11"]','C: zwei Änderungen ineinander, eine nicht gespeicherte: der offene Termin stimmt jedes Mal '+J(nest));
    ok(!p.errs.length,'C: keine Fehler '+p.errs.join(' | '));await c.close();
  }
  // ── D: another device ──
  {
    const {c,p}=await open({width:1536,height:864});await online(p);
    const names=()=>p.evaluate(()=>{const P=cd().players;return {slots:Object.values(lpState.slots).map(i=>P[i]&&P[i].name),subs:lpState.subs.map(i=>P[i]&&P[i].name),d:cd().sessions[lpState.sessIdx].date,dirty:_lpIsDirty()};});
    const rmFirst=()=>{delSess=delSess;return delSess(0);};
    // Anwesenheit erfassen
    await p.evaluate(()=>rcOpen(siOf('Fr 06.11')));await p.waitForTimeout(200);
    await far(p,rmFirst);
    const rc=await p.evaluate(async()=>{const D=cd(),bef=JSON.stringify(D.players.map(q=>q.s));const b=[...document.querySelectorAll('#rc-list [onclick*="rcSet("]')].find(e=>/,0\)/.test(e.getAttribute('onclick')));const n=+b.getAttribute('onclick').match(/\((\d+)/)[1];b.click();await new Promise(r=>setTimeout(r,60));
      const o=JSON.parse(bef),ch=[];D.players.forEach((q,pi)=>q.s.forEach((v,si)=>{if(v!==o[pi][si])ch.push(q.name+' '+D.sessions[si].date);}));return {h:document.getElementById('rc-date').textContent,ch,want:D.players[n].name+' Fr 06.11'};});
    ok(rc.h==='Fr 06.11'&&rc.ch.length===1&&rc.ch[0]===rc.want,'D: „Anwesenheit erfassen“ offen, woanders wird ein früherer Termin gelöscht: der Tipp landet bei '+rc.ch.join());
    await far(p,()=>delPlayer(1));
    const rc2=await p.evaluate(async()=>{const D=cd(),P=D.players;const rows=[...document.querySelectorAll('#rc-list [onclick*="rcSet("]')].map(e=>+e.getAttribute('onclick').match(/\((\d+)/)[1]);return {max:Math.max(...rows),n:P.length,ali:/Ali/.test(document.getElementById('rc-list').innerText)};});
    ok(rc2.max===rc2.n-1&&!rc2.ali&&rc2.n===14,'D: … wird ein Spieler gelöscht: die Zeilen sind neu');
    await far(p,()=>delSess(cd().sessions.findIndex(s=>s.date==='Fr 06.11')));
    ok(await p.evaluate(()=>!document.getElementById('rcOverlay').classList.contains('open')&&_rcSi===null&&/gerade gelöscht/.test((document.getElementById('lp-save-flash')||{}).textContent||'')),'D: … wird genau dieser Termin gelöscht: das Fenster schließt sich mit Hinweis');
    // Spielbericht
    await p.evaluate(()=>sbOpen(siOf('So 01.11')));await p.waitForTimeout(200);
    await far(p,()=>{document.getElementById('newDate').value='2026-09-02';addTraining();});
    ok(await p.evaluate(()=>cd().sessions[_sbSi].date==='So 01.11'&&cd().sessions[_sbSi].type==='match'),'D: Spielbericht offen, woanders kommt ein früheres Training dazu: er bleibt beim Spiel');
    await p.evaluate(()=>sbClose());
    // the panel
    await p.evaluate(()=>openSessStats(siOf('So 08.11')));await p.waitForTimeout(200);
    await far(p,()=>{document.getElementById('newDate').value='2026-09-03';addTraining();});
    ok(await p.evaluate(()=>cd().sessions[_currentSessIdx].date==='So 08.11'&&cd().sessions[currentSI].date==='So 08.11'&&/So 08\.11/.test(document.getElementById('ss-title').textContent)),'D: Termin offen: auch der Knopf „Anwesenheit erfassen“ zeigt weiter auf ihn');
    // Kader festlegen
    await p.evaluate(()=>{closeM('moSession2');squadOpen(siOf('So 08.11'));});await p.waitForTimeout(250);
    const sel0=await p.evaluate(()=>{const P=cd().players;[..._SQ.sel].slice(9).forEach(i=>sqToggle(i,false));return [..._SQ.sel].map(i=>P[i].name).sort();});
    await far(p,()=>delPlayer(cd().players.findIndex(q=>q.name==='Jan Hoffstedt')));
    const sq=await p.evaluate(()=>{const P=cd().players;return {d:cd().sessions[_SQ.si].date,s:[..._SQ.sel].map(i=>P[i].name).sort(),box:[...document.querySelectorAll('#moKader input[data-pi]')].filter(e=>e.checked).map(e=>P[+e.dataset.pi].name).sort()};});
    ok(sq.d==='So 08.11'&&J(sq.s)===J(sel0.filter(n=>n!=='Jan Hoffstedt'))&&J(sq.box)===J(sq.s),'D: Kader offen, ein Spieler wird gelöscht: dieselben übrigen '+sq.s.length+' bleiben angehakt');
    await p.evaluate(()=>closeM('moKader'));
    // Aufstellung
    await p.evaluate(()=>{const nx=siOf('So 08.11');openLineupPlanner(nx);KB.si=nx;kbLineup();lpSave();});await p.waitForTimeout(1800);
    await p.evaluate(()=>{document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));openLineupPlanner(siOf('So 08.11'));});await p.waitForTimeout(300);
    const n0=await names();
    await far(p,()=>delPlayer(cd().players.findIndex(q=>q.name==='Max Neumann')));await far(p,()=>delSess(0));
    const n1=await names();
    ok(n0.slots.length>=9&&J(n1.slots.sort())===J(n0.slots.filter(n=>n!=='Max Neumann').sort())&&J(n1.subs)===J(n0.subs.filter(n=>n!=='Max Neumann'))&&n1.d==='So 08.11','D: Aufstellung offen, Spieler und Termin fallen weg: dieselben '+n1.slots.length+' auf dem Feld, dasselbe Spiel');
    ok(!n0.dirty&&!n1.dirty,'D: … und sie gilt nicht plötzlich als geändert');
    ok(!p.errs.length,'D: keine Fehler '+p.errs.join(' | '));await c.close();
  }
  // ── E: everyday changes do not redraw anything ──
  {
    const {c,p}=await open({width:1536,height:864});await online(p);
    await p.evaluate(()=>{window.__n=0;const f=_idxDraw;_idxDraw=function(){window.__n++;return f.apply(this,arguments);};openSessStats(siOf('So 08.11'));});await p.waitForTimeout(250);await p.click('#ss-edit-toggle');await p.focus('#ss-e-link');await p.keyboard.type('https://b');
    await far(p,()=>{snap();const D=cd(),n=D.sessions.findIndex(s=>s.date==='So 08.11');D.players[2].s[n]=2;saveG();});
    await far(p,()=>{document.getElementById('newDate').value='2026-11-25';addTraining();});
    await p.evaluate(()=>{setSessPlayerStatus(4,siOf('Fr 06.11'),1);});await p.waitForTimeout(200);
    ok(await p.evaluate(()=>window.__n)===0&&await p.evaluate(()=>document.activeElement.id==='ss-e-link'&&document.activeElement.value==='https://b'),'E: Antworten, Anwesenheit, ein späterer Termin: nichts wird neu gezeichnet, das Tippen läuft weiter');
    ok(!p.errs.length,'E: keine Fehler '+p.errs.join(' | '));await c.close();
  }
  // ── F: the comparison itself ──
  {
    const F=await other.p.evaluate(()=>{const s=(date,type,time,label)=>_idxKeyS({date,type,time,label}),t=(d,h)=>s(d,'training',h||'18:30'),m=(d,l)=>s(d,'match','13:00',l);const A=[t('Di 03.11'),t('Fr 06.11'),m('So 08.11','X'),t('Di 10.11')];
      return {gleich:_idxMap(A,A),dazu:_idxMap(A,[t('Mo 02.11')].concat(A)),weg:_idxMap(A,A.slice(1)),verlegt:_idxMap(A,[A[0],A[1],A[3],m('Mi 11.11','X')]),uhrzeit:_idxMap(A,[A[0],t('Fr 06.11','19:00'),A[2],A[3]]),gegner:_idxMap(A,[A[0],A[1],m('So 08.11','Y'),A[3]]),
        zwei:_idxMap([t('Sa 07.11','10:00'),t('Sa 07.11','15:00')],[t('Sa 07.11','09:00'),t('Sa 07.11','10:00'),t('Sa 07.11','15:00')]),ersetzt:_idxMap(A,[A[0],A[1],m('So 15.11','Z'),A[3]]),leer:_idxMap([],A)};});
    ok(J(F.gleich)==='[0,1,2,3]'&&J(F.dazu)==='[1,2,3,4]'&&J(F.weg)==='[-1,0,1,2]','F: gleich, einer dazu, einer weg');
    ok(J(F.verlegt)==='[0,1,3,2]','F: Spiel auf einen anderen Tag verlegt');
    ok(J(F.uhrzeit)==='[0,1,2,3]'&&J(F.gegner)==='[0,1,2,3]'&&J(F.zwei)==='[1,2]','F: neue Uhrzeit, neuer Gegner, zwei Termine am selben Tag');
    ok(J(F.ersetzt)==='[0,1,-1,3]'&&J(F.leer)==='[]','F: ein anderes Spiel an anderem Tag ist nicht dasselbe');
  }
  ok(!other.p.errs.length,'keine Fehler (zweites Gerät) '+other.p.errs.join(' | '));
  await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0);
})();
