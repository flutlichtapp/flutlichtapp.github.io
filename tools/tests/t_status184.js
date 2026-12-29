// Status eines Spielers – Pause, Probetraining, nicht mehr dabei – und seine Ziele:
// über die Knöpfe eingetragen, wie es zählt (Quote), wer gefragt wird, was er selbst
// sieht. Die alten Tests (phy55, pz52, st51, prb …) gingen am 11.11. verloren.
// node tools/tests/t_status184.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 for(const vp of [{width:1440,height:900},{width:393,height:851}]){const ph=vp.width<500,tag=ph?'Handy':'PC';
 const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
 await p.evaluate(()=>{window.__q=[];window.__ans=[];window.alert=m=>{window.__q.push('! '+m);};window.confirm=m=>{window.__q.push('? '+m);return window.__ans.length?window.__ans.shift():true;};G.pubCleanedAt=1;document.getElementById('homeOverlay').style.display='';hxGo('home');
  // Tom (2): der zu prüfende Spieler – jedes Training der letzten vier Wochen A, F oder E bekannt
  const D=cd();D.sessions.forEach((s,i)=>{if(sessTookPlace(s))D.players[2].s[i]=1;});const x=d=>D.sessions.findIndex(s=>s.date===d);D.players[2].s[x('Di 27.10')]=0;D.players[2].s[x('Fr 30.10')]=0;D.players[2].s[x('Di 03.11')]=0;D.players[2].s[x('Fr 06.11')]=0;render();});
 const w=ms=>p.waitForTimeout(ms||250);const q=()=>p.evaluate(()=>window.__q.splice(0).join('\n'));const ans=(...a)=>p.evaluate(a=>{window.__ans=a;},a);
 const open=pi=>p.evaluate(pi=>{hxGo('team');openPlayerStats(pi);},pi);const btn=t=>p.locator('#ps-status .pst-btn',{hasText:t}).first().click();
 const P=(pi,f)=>p.evaluate(`(${f})(cd().players[${pi}],cd())`);const stat=()=>p.evaluate(()=>document.getElementById('ps-sec-status').hidden?'':document.getElementById('ps-status').innerText.replace(/\s+/g,' '));
 // the season's quote as the player window shows it, and who gets asked for the next training
 const quote=()=>p.evaluate(()=>[...document.querySelectorAll('#ps-cards .ps-tile')].map(t=>t.innerText.replace(/\s+/g,' ')).slice(0,2).join(' | '));
 const next=pi=>p.evaluate(pi=>{const D=cd(),o={};D.sessions.forEach((s,i)=>{if(/10\.11|13\.11|15\.11|17\.11/.test(s.date))o[s.date]=D.players[pi].s[i]+(D.players[pi].ay&&D.players[pi].ay[i]===1?'*':'');});return JSON.stringify(o);},pi);
 const mode=m=>p.locator('#moPSt .pst-opt:has(input[value="'+m+'"]) b').click();
 const app=pi=>p.evaluate(pi=>{const r=_pvBuildSync('U19','2026/27');return r.people.some(x=>x.pi===pi);},pi);

 // ── A: a break, backdated: the four absences do not count any more ──
 await open(2);await w();const q0=await quote();
 await p.evaluate(()=>pstOpen(2,'pause'));await w();await p.fill('#pst-pf','2026-10-26');await p.fill('#pst-pt','2026-10-01');await p.click('#moPSt .bp');await w(100);ok(/„bis“ liegt vor „von“/.test(await q())&&await P(2,p=>!p.pauses),tag+', Pause: „bis“ vor „von“ geht nicht');
 await p.fill('#pst-pf','2026-10-01');await p.fill('#pst-pt','2026-11-12');await ans(false);await p.click('#moPSt .bp');await w(100);const t0=await q();ok(/In diesem Zeitraum ist er \d+× als anwesend eingetragen/.test(t0)&&await P(2,p=>!p.pauses),'… war er in der Zeit da, fragt es nach („'+t0.slice(2,70)+'…“); „Abbrechen“ trägt nichts ein');
 await p.fill('#pst-pf','2026-10-26');await ans(true);await p.click('#moPSt .bp');await w(400);const q1=await quote();
 ok(J(await P(2,p=>p.pauses))==='[{"f":"2026-10-26","t":"2026-11-12"}]'&&/^Pause seit 26\.10\. bis 12\.11\. Termine in dieser Zeit zählen nicht/.test(await stat())&&/100%/.test(q1)&&!/100%/.test(q0),'… 26.10.–12.11.: die vier Fehlzeiten zählen nicht mehr ('+q0+' → '+q1+')');
 ok(await next(2)==='{"Di 10.11":3,"Fr 13.11":"4*","So 15.11":"4*","Di 17.11":"4*"}'.replace('3,','"3",'),'… am 10.11. ist er nicht eingeplant, ab 13.11. wieder ('+await next(2)+')');
 // the window of the training: he stands under „In Pause“, one tap and he is back
 await p.evaluate(()=>{closeM('moPlayer');openSessStats(cd().sessions.findIndex(s=>s.date==='Di 10.11'));});await w(400);const pz=()=>p.evaluate(()=>{const g=document.querySelector('#ss-hx-att .ssx-pz');return g?g.innerText.replace(/\s+/g,' '):'';});const sum=()=>p.evaluate(()=>document.querySelector('#ss-hx-att .ssx-sum').textContent);
 ok(/In Pause 1/.test(await pz())&&/Tom/.test(await pz())&&/von 14/.test(await sum()),'… im Termin steht er unter „In Pause“, gezählt wird ohne ihn („'+await sum()+'“)');
 await p.locator('#ss-hx-att .ssx-pz .ssx-chip').first().click();await w(400);ok(/Tom ist wieder dabei\?[\s\S]*Die Pause endet am 09\.11\./.test(await q())&&J(await P(2,p=>p.pauses))==='[{"f":"2026-10-26","t":"2026-11-09"}]'&&/von 15/.test(await sum())&&JSON.parse(await next(2))['Di 10.11']==='4*','… angetippt: ab diesem Termin wieder dabei und eingeplant');
 await p.evaluate(()=>undo());await w(300);ok(J(await P(2,p=>p.pauses))==='[{"f":"2026-10-26","t":"2026-11-12"}]','… „Rückgängig“');
 // „Pause ab hier …“ from the menu of a name
 await p.evaluate(()=>{closeM('moSession2');openSessStats(cd().sessions.findIndex(s=>s.date==='Fr 13.11'));});await w(400);await p.locator('#ss-hx-att .ssx-chip',{hasText:'Max'}).first().click();await w(120);await p.locator('#ssx-menu .ssx-menu-pl',{hasText:'Pause ab hier'}).click();await w(300);
 ok(await p.inputValue('#pst-pf')==='2026-11-13'&&await p.inputValue('#pst-pt')===''&&await p.isChecked('#moPSt input[value="pause"]'),'„Pause ab hier …“ im Termin: das Datum steht schon da, Ende offen');await p.click('#moPSt .bp');await w(400);
 ok(await next(3)==='{"Di 10.11":"4*","Fr 13.11":"3","So 15.11":"3","Di 17.11":"3"}'&&/In Pause 1/.test(await pz()),'… gespeichert: ab dann nicht mehr eingeplant ('+await next(3)+')');
 const put=async(f,t)=>{await p.evaluate(()=>pstOpen(3,'pause'));await w();await p.fill('#pst-pf',f);await p.fill('#pst-pt',t);await p.evaluate(()=>{window.__ans=[true];});await p.click('#moPSt .bp');await w(350);};
 await put('2026-11-17','2026-11-20');await put('2026-09-01','2026-09-10');ok(J(await P(3,p=>p.pauses))==='[{"f":"2026-09-01","t":"2026-09-10"},{"f":"2026-11-17","t":"2026-11-20"}]','… eine zweite, die sich überschneidet, ersetzt sie; eine andere steht daneben');await q();
 await p.evaluate(()=>{closeM('moSession2');});await open(2);await w();await btn('Pause beenden');await w(300);ok(await stat()===''&&J(await P(2,p=>p.pauses))==='[{"f":"2026-10-26","t":"2026-11-06"}]','„Pause beenden“ im Profil: ab heute wieder dabei');
 await p.evaluate(()=>pstOpen(2));await w();await p.locator('#moPSt .pst-li button').first().click();await w(300);ok(await P(2,p=>!p.pauses)&&/Die Termine darin zählen dann wieder/.test(await q())&&await quote()===q0,'eine Pause entfernt: alles zählt wieder ('+await quote()+')');

 // ── B: a trial, impressions, taken on ──
 await p.evaluate(()=>{try{closeM('moPSt');}catch(e){}pstOpen(14);});await w();await mode('trial');await p.fill('#pst-t','2026-10-26');await p.click('#moPSt .bp');await w(400);await open(14);await w();
 ok(/^Probetraining seit 26\.10\. · \d Termine, \d× dabei/.test(await stat())&&/zählt aber in keiner Quote/.test(await stat())&&await next(14)==='{"Di 10.11":"3","Fr 13.11":"3","So 15.11":"3","Di 17.11":"3"}','Probetraining: zählt in keiner Quote, wird nicht eingeplant („'+(await stat()).slice(0,60)+'…“)');
 await btn('Eindruck festhalten');await w();await p.click('#moPrb .bp');await w(100);ok(/mindestens eine Einschätzung/.test(await q()),'Eindruck: leer geht nicht');
 await p.locator('#moPrb .prb-k').nth(0).locator('button').nth(3).click();await p.locator('#moPrb .prb-k').nth(3).locator('button').nth(4).click();await p.locator('#moPrb .zl-chip',{hasText:'Ja'}).click();await p.fill('#moPrb textarea','starker linker Fuß');await p.click('#moPrb .bp');await w(400);
 const pr=await P(14,p=>p.prb.map(x=>({v:x.v,auf:x.auf,n:x.n,by:x.by})));ok(J(pr)==='[{"v":{"tech":4,"einst":5},"auf":"ja","n":"starker linker Fuß","by":"Admin"}]'&&/Technik/.test(await stat()),'… gespeichert ('+J(pr)+')');
 ok(!(await p.evaluate(()=>JSON.stringify(_pvBuildSync('U19','2026/27')))).includes('starker linker'),'… und in keinem Ausschnitt für Spieler');
 await btn('Aufnehmen');await w(400);const tk=await P(14,p=>[p.trial||null,p.probe]);ok(/Minus|Mika aufnehmen\?/.test(await q())&&J(tk)==='[null,{"f":"2026-10-26","t":"2026-11-06"}]'&&JSON.parse(await next(14))['Di 10.11']==='4*','„Aufnehmen“: ab heute zählt er und ist eingeplant, die Probezeit davor nicht ('+J(tk)+')');
 await p.evaluate(()=>undo());await w(300);ok(await P(14,p=>p.trial)==='2026-10-26','… „Rückgängig“');

 // ── C: no longer there, and back ──
 await open(5);await w();const a0=await app(5);await p.evaluate(()=>pstOpen(5));await w();await mode('gone');await p.fill('#pst-g','2026-11-01');await p.click('#moPSt .bp');await w(400);
 const bot=await p.evaluate(()=>{const f=()=>{const r=[...document.querySelectorAll('#tBody tr')];return [r.findIndex(x=>/Noah/.test(x.textContent)),r.findIndex(x=>/Nicht mehr dabei \(1\)/.test(x.textContent)),r.length];};const a=f();document.querySelector('.mx-former-b').click();const b=f();document.querySelector('.mx-former-b').click();return a[0]===-1&&a[1]===a[2]-1&&b[0]===b[1]+1;});
 ok(a0&&!await app(5)&&/^Nicht mehr dabei seit 01\.11\./.test(await stat())&&bot&&JSON.parse(await next(5))['Di 10.11']==='3','Nicht mehr dabei: sein Link ist aus, in der Tabelle steht er ganz unten zum Aufklappen, eingeplant ist er nicht mehr');
 await btn('Wieder dabei');await w(400);ok(await app(5)&&J(await P(5,p=>[p.gone||null,p.pauses]))==='[null,[{"f":"2026-11-01","t":"2026-11-06"}]]'&&JSON.parse(await next(5))['Di 10.11']==='4*','„Wieder dabei“: der Link geht wieder, die Zeit dazwischen gilt als Pause');

 // ── D: goals ──
 await open(4);await w();await p.locator('#ps-zl .zl-add').click();await w();await p.click('#moZl .bp');await w(80);await p.locator('#moZl .zl-chip',{hasText:'Technik'}).click();await p.click('#moZl .bp');await w(80);const zq=await q();ok(/Bereich wählen/.test(zq)&&/Ziel eintragen/.test(zq),'Ziel: ohne Bereich oder Text geht es nicht');
 await p.fill('#zl-txt','Mit links sicher passen');await p.fill('#zl-how','Vor dem Training an die Wand');await p.click('#moZl .bp');await w(350);
 await p.locator('#ps-zl .zl-b',{hasText:'Rückmeldung'}).click();await w();await p.click('#moZlFb .bp');await w(80);ok(/Bitte den Stand wählen/.test(await q()),'Rückmeldung: der Stand muss dabei sein');
 await p.locator('#moZlFb .zl-v').nth(0).click();await p.fill('#zl-c','Erster Schritt');await p.click('#moZlFb .bp');await w(300);await p.locator('#ps-zl .zl-b',{hasText:'Rückmeldung'}).click();await w();await p.locator('#moZlFb .zl-v').nth(1).click();await p.fill('#zl-c','Zweimal mit links gelöst');await p.click('#moZlFb .bp');await w(300);
 const z=await P(4,p=>p.ziele.map(z=>({a:z.area,t:z.txt,h:z.how,see:z.see||null,b:z.bis,fb:z.fb.map(f=>[f.v,f.c])})));ok(J(z)==='[{"a":"tech","t":"Mit links sicher passen","h":"Vor dem Training an die Wand","see":null,"b":1,"fb":[[1,"Zweimal mit links gelöst"]]}]','… die zweite am selben Tag ersetzt die erste ('+J(z)+')');
 const me=await p.evaluate(()=>{const r=_pvBuildSync('U19','2026/27'),f=i=>JSON.stringify(r.people.find(x=>x.pi===i).obj);return [f(4).includes('Zweimal mit links'),f(3).includes('Zweimal mit links'),JSON.stringify(r.shared).includes('Zweimal mit links')];});ok(J(me)==='[true,false,false]','… er sieht es in seiner App, sonst kein Spieler');
 await p.locator('#ps-zl .zl-b',{hasText:/Bearbeiten|Ändern/}).first().click();await w();await p.fill('#zl-txt','Mit links flanken');await p.click('#moZl .bp');await w(300);ok(await P(4,p=>p.ziele[0].txt+p.ziele[0].fb.length)==='Mit links flanken1','ändern behält die Rückmeldung');
 await p.locator('#ps-zl .zl-b',{hasText:/Bearbeiten|Ändern/}).first().click();await w();await ans(false);await p.click('#zl-del');await w(100);const k1=await P(4,p=>(p.ziele||[]).length);await p.click('#zl-del');await w(300);ok(k1===1&&await P(4,p=>!p.ziele),'löschen fragt vorher');
 const lg=await p.evaluate(()=>G.auditLog.filter(x=>x.action==='Spielerstatus'||x.action==='Ziele'||/Probetraining/.test(x.action)).length);ok(lg>=12,'jeder Schritt steht im Verlauf ('+lg+')');
 ok(!errs.length,tag+': keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
