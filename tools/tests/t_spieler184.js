// Was ein Spieler jede Woche in Flutlicht tut – mit echten Tipps auf seinem Handy,
// und was davon bei den Trainern ankommt: „Kann nicht“/„Komme“, Belastung, „Ich war
// nicht dabei“, Physio, Spieler des Spiels. Bis 1.2.183 lief der Weg vom Knopf des
// Spielers bis in die Daten in keinem Test (die alten gingen am 11.11. verloren).
//  Trainer (Computer) → Ausschnitt des Spielers → sein Handy → Eingang → Trainer
// node tools/tests/t_spieler184.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');const {installFake,startSync}=require('./fakefb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify,wait=ms=>new Promise(r=>setTimeout(r,ms));
const PI=2,NAME='Tom Berg';
(async()=>{const b=await chromium.launch();
 const open=async(time,phone,q)=>{const c=await b.newContext({viewport:phone?{width:393,height:851}:{width:1440,height:900},isMobile:!!phone,hasTouch:!!phone,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time});await p.goto('file://'+HTML+(q||''));await p.waitForTimeout(600);return p;};
 // the trainers' computer with a server; prep changes the data before it goes there
 const trainer=async(time,prep)=>{const p=await open(time);await p.evaluate(`(${setupTrainer.toString()})({})`);await p.evaluate(`(${installFake.toString()})()`);await p.evaluate(`window.startSync=${startSync.toString()}`);await p.clock.resume();
  await p.evaluate(`(${prep.toString()})(cd(),${PI})`);await p.evaluate(()=>{G.pubCleanedAt=1;startSync({server:G,local:G});_acctUser={uid:'t'};});await wait(400);return p;};
 const slice=p=>p.evaluate(async pi=>{const r=_pvBuildSync('U19','2026/27'),q=r.people.find(x=>x.pi===pi);
   return JSON.parse(JSON.stringify({tok:q.tok,x:{pk:await pvKeyOf(q.tok),t:Date.now(),P:Object.assign({},q.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'}),T:r.shared,mvp:{},inbox:{}}}));},PI);
 // his phone: the slice, and a server that only takes what he may write
 const player=async(time,sl)=>{const p=await open(time,1);await p.clock.resume();await p.evaluate(sl=>{window._hubMode=true;window._hubAction='';window.__w=[];window.__off=false;
   fbDb={ref:path=>({set:v=>{if(window.__off)return Promise.reject(new Error('offline'));window.__w.push([path,JSON.parse(JSON.stringify(v))]);return Promise.resolve();},update:v=>{window.__w.push(['UPDATE '+path,JSON.parse(JSON.stringify(v))]);return Promise.resolve();},once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};
   _pvAdopt(sl.x,sl.tok);_pmEnterSlice(sl.tok);},sl);await p.waitForTimeout(300);return p;};
 const go=(p,a)=>p.evaluate(a=>{const t=document.getElementById('hubThanks');if(t)t.remove();window._hubAction=a;window._rpeOnly=a==='rpe';window._rpeOnlySi=null;window._mvpSi=a==='vote'?cd().sessions.findIndex(s=>s.date==='So 08.11'):null;renderPlayerMode();window.scrollTo(0,0);},a);
 const sent=(p,from)=>p.evaluate(n=>window.__w.slice(n||0),from);
 const txt=p=>p.evaluate(()=>document.getElementById('playerModeWrap').innerText.replace(/\s+/g,' '));
 const card=(p,d)=>p.locator('#playerModeWrap .pm-card',{has:p.locator('.pm-day',{hasText:new RegExp('^'+d+'$')})});
 const thanks=p=>p.evaluate(()=>{const t=document.getElementById('hubThanks');return t?t.innerText.replace(/\s+/g,' '):'';});
 // his entries arrive in the inbox, one after the other
 const deliver=async(t,w)=>{for(const [path,v] of w)await t.evaluate(([p,v])=>__FB.remote(p,v),[path,v]);await t.evaluate(()=>{pvInboxWatch();});await wait(2600);};
 const srv=(t,f)=>t.evaluate(`(()=>{const S=fbDecode(__FB.get('fcf_data')).db['U19__2026/27'];const ix=d=>S.sessions.findIndex(s=>s.date===d);const p=S.players[${PI}];return (${f})(S,p,ix);})()`);

 // ══ Monday 09.11., 12:00: the week and the physio ══
 {const MO=new Date('2026-11-09T12:00:00+01:00');const T=await trainer(MO,D=>{G.db['U19__rules']=Object.assign({},G.db['U19__rules'],{phy:true});D.sessions[D.sessions.findIndex(s=>s.date==='Fr 13.11')].physio=true;});const sl=await slice(T);const P=await player(MO,sl);
  ok(/Tom/.test(await txt(P))&&!/Jan Hoffstedt/.test(J(sl.x.P)),'der Spieler ist in seiner Übersicht, mit seinem Ausschnitt');
  await go(P,'week');await P.waitForTimeout(200);
  await card(P,10).locator('.pm-no').tap();await P.waitForTimeout(250);const w1=await sent(P);const v1=w1[0]||[];
  ok(w1.length===1&&v1[0]==='fcf_in/'+sl.x.pk+'/a_k1110-1830t'&&v1[1].a==='rsvp'&&v1[1].v===0&&v1[1].k==='k1110-1830t'&&Object.keys(v1[1]).every(k=>['a','t','k','si','v','st'].includes(k)),'Woche: „Kann nicht“ für Di 10.11 – ein Eintrag in seinem Eingang, nichts anderes ('+J(v1[1])+')');
  ok(await card(P,10).locator('.pm-no.active').count()===1&&/Abgesagt · noch nicht entschuldigt/.test(await card(P,10).innerText()),'… steht sofort da, mit der Regel der Mannschaft (Anruf)');
  await card(P,10).locator('.pm-yes').tap();await P.waitForTimeout(200);await card(P,13).locator('.pm-no').tap();await P.waitForTimeout(200);await card(P,13).locator('.pm-yes').tap();await P.waitForTimeout(250);const w2=await sent(P);
  ok(w2.length===4&&w2[1][0]===v1[0]&&w2[1][1].v===1&&w2[3][1].v===1&&await card(P,10).locator('.pm-yes.active').count()===1,'… und wieder „Komme“: derselbe Eintrag, der neue Stand');
  await go(P,'physio');await P.waitForTimeout(200);ok(/Fr 13\.11/.test(await txt(P))&&/Möchtest du einen Termin/.test(await txt(P)),'Physio: gefragt wird zu dem Termin, an dem er da ist');
  await P.locator('.phy-yes').tap();await P.waitForTimeout(250);const w3=await sent(P,4);ok(w3.length===1&&/\/f_k1113-1830t$/.test(w3[0][0])&&w3[0][1].a==='phy'&&w3[0][1].v===true&&/Physio-Antwort ist gespeichert/.test(await thanks(P)),'… „Ja, bitte“: '+J(w3[0]&&w3[0][1]));
  await deliver(T,await sent(P));const r=await srv(T,(S,p,ix)=>({s:[p.s[ix('Di 10.11')],p.s[ix('Fr 13.11')],p.s[ix('So 15.11')]],ay:[p.ay[ix('Di 10.11')],p.ay[ix('Fr 13.11')],p.ay[ix('So 15.11')]],phy:p.physio[ix('Fr 13.11')],an:S.players.filter((q,i)=>i!==2&&(q.physio||[]).some(x=>x!=null)).length}));
  ok(J(r)==='{"s":[4,4,4],"ay":[0,0,1],"phy":true,"an":0}','bei den Trainern: zugesagt – Di und Fr seine eigene Antwort, So noch die automatische –, Physio, und nur bei ihm ('+J(r)+')');
  // the net is gone while he says no
  await go(P,'week');await P.waitForTimeout(150);await P.evaluate(()=>{window.__off=true;});await card(P,10).locator('.pm-no').tap();await P.waitForTimeout(250);
  const box=()=>P.evaluate(()=>Object.keys(_pvOutbox()));const n0=(await sent(P)).length,o0=await box();await P.evaluate(sl=>{window.__off=false;_pvAdopt(sl.x,sl.tok);window._hubAction='week';renderPlayerMode();},sl);await P.waitForTimeout(250);
  ok(n0===5&&J(o0)==='["a_k1110-1830t"]'&&(await sent(P)).length===6&&!(await box()).length&&await card(P,10).locator('.pm-no.active').count()===1,'ohne Netz: die Antwort bleibt auf dem Handy und geht beim nächsten Öffnen hinaus');
  await deliver(T,(await sent(P)).slice(5));const r2=await srv(T,(S,p,ix)=>({s:p.s[ix('Di 10.11')],exc:(p.excOK||[])[ix('Di 10.11')]||null}));ok(J(r2)==='{"s":0,"exc":null}','bei den Trainern: abgesagt, nicht entschuldigt – erst nach dem Anruf ('+J(r2)+')');
  const j=await T.evaluate(()=>Object.values((__FB.get('fcf_data')||{}).auditLogP||{}).map(x=>[x.user,x.action,x.detail||x.details].join(' | ')));
  ok(j.length===1&&j[0]==='Tom Berg | Anmeldung (Spieler-App) | Di 10.11 (Training): Angemeldet → Fehlend','Verlauf: nur, was sich geändert hat ('+J(j)+')');
  // after the deadline the buttons are off
  await P.evaluate(()=>{const D=cd();D.sessions[D.sessions.findIndex(s=>s.date==='Di 10.11')].rsvpUntil=Date.now()-6e4;});await go(P,'week');await P.waitForTimeout(150);
  const n=(await sent(P)).length;ok(await card(P,10).locator('.pm-yes').isDisabled()&&await P.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 10.11');window.alert=m=>{window.__al=m;};pmSetStatus(i,1);return /abgelaufen/.test(window.__al||'')&&D.players[CU.playerIdx].s[i]===0;})&&(await sent(P)).length===n,'Antwortzeit vorbei: die Knöpfe sind aus, auch über einen alten Knopf geht nichts');
  ok(!P.errs.length&&!T.errs.length,'Woche und Physio: keine Fehler '+P.errs.concat(T.errs).join(' | '));await P.context().close();
  // a trainer looking at the player's page sends nothing
  const V=await open(MO,1,'?preview=1');await V.clock.resume();const pv=await V.evaluate(async sl=>{window.__w=[];fbDb={ref:p=>({set:v=>{window.__w.push(p);return Promise.resolve();},update:()=>{window.__w.push(p);return Promise.resolve();},once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};
    window._hubMode=true;window._hubAction='week';_pvAdopt(sl.x,sl.tok);_pmEnterSlice(sl.tok);const D=cd(),ix=d=>D.sessions.findIndex(s=>s.date===d),t=/Vorschau/.test(document.getElementById('playerModeWrap').innerText);pmSetStatus(ix('Di 10.11'),0);rpoSet(ix('So 08.11'),5);pmAnswerPhysio(ix('Fr 13.11'),true);pvSend('seen',null,null,{t:Date.now()});pvSend('push',null,null,true);await new Promise(r=>setTimeout(r,200));return {w:window.__w.length,s:D.players[CU.playerIdx].s[ix('Di 10.11')],t};},sl);
  ok(pv.w===0&&pv.t,'Vorschau der Trainer: alles lässt sich antippen, nichts wird gesendet, auch nicht „gesehen“ ('+J(pv)+')');await V.context().close();await T.context().close();}

 // ══ Saturday 07.11., 10:00: Friday's load ══
 {const T=await trainer(NOW,(D,pi)=>{D.players[pi].s[D.sessions.findIndex(s=>s.date==='Fr 06.11')]=1;});const sl=await slice(T);const P=await player(NOW,sl);
  await go(P,'rpe');await P.waitForTimeout(200);ok(await P.locator('.rpo-opt').count()===11&&/Fr 6\. ?Nov|Fr 0?6\.11/i.test(await txt(P)),'Belastung: elf Stufen für das Training am Freitag („'+(await txt(P)).slice(0,60)+'…“)');
  await P.locator('.rpo-opt[data-v="7"]').tap();await P.waitForTimeout(300);const w4=await sent(P);ok(w4.length===1&&/\/r_k1106-1830t$/.test(w4[0][0])&&w4[0][1].a==='rpe'&&w4[0][1].v===7&&/Deine Belastung ist gespeichert/.test(await thanks(P)),'… 7: '+J(w4[0]&&w4[0][1])+', „Danke“');
  await go(P,'rpe');await P.waitForTimeout(200);ok(await P.locator('.rpo-opt.on').getAttribute('data-v')==='7','… noch einmal geöffnet: seine 7 ist gewählt');
  await P.locator('.rpo-opt[data-v="7"]').tap();await P.waitForTimeout(150);ok((await sent(P,1)).length===0,'… dieselbe Zahl noch einmal löscht nichts und schickt nichts');
  const at=(S,p,ix)=>{const i=ix('Fr 06.11');return {rpe:p.rpe[i],nd:((p.rpeMeta||{})['k1106-1830t']||{}).nd||0,an:S.players.filter((q,k)=>k!==2&&(q.rpe||[]).some(x=>typeof x==='number')).length};};
  await deliver(T,await sent(P));const r=await srv(T,at);ok(J(r)==='{"rpe":7,"nd":0,"an":0}','bei den Trainern: die 7, nur bei ihm ('+J(r)+')');
  await go(P,'rpe');await P.waitForTimeout(200);await P.locator('.rpo-nd').tap();await P.waitForTimeout(300);const w5=await sent(P,1);ok(w5.length===1&&w5[0][0]===w4[0][0]&&w5[0][1].a==='nd'&&!('v' in w5[0][1])&&/warst nicht dabei/.test(await thanks(P)),'„Ich war nicht dabei“: '+J(w5[0]&&w5[0][1]));
  await deliver(T,w5);const r2=await srv(T,at);ok(r2.rpe==null&&r2.nd===1&&r2.an===0,'bei den Trainern: keine Zahl mehr, „nicht dabei“ ('+J(r2)+')');
  ok(!P.errs.length&&!T.errs.length,'Belastung: keine Fehler '+P.errs.concat(T.errs).join(' | '));await P.context().close();await T.context().close();}

 // ══ Sunday 08.11., 16:00: after the match – load, then the vote ══
 {const SO=new Date('2026-11-08T16:00:00+01:00');const T=await trainer(SO,(D,pi)=>{const i=D.sessions.findIndex(s=>s.date==='So 08.11');D.players.forEach((p,k)=>{p.s[i]=k===9?0:1;});});const sl=await slice(T);const P=await player(SO,sl);
  await go(P,'vote');await P.waitForTimeout(200);ok(/Erst die Belastung bewerten/.test(await txt(P))&&!await P.locator('.mvp-opt').count(),'Spieler des Spiels: erst nach der Belastung');
  await P.locator('.mvp-go').tap();await P.waitForTimeout(250);await P.locator('.rpo-opt[data-v="8"]').tap();await P.waitForTimeout(400);
  const L=await P.evaluate(()=>[...document.querySelectorAll('.mvp-opt .mvp-nm')].map(x=>x.textContent));ok(L.length===13&&!L.some(x=>/Tom/.test(x))&&!L.some(x=>/Ben/.test(x)),'… nach der 8 kommt gleich die Wahl: 13 Mitspieler, er selbst und wer nicht da war stehen nicht darin');
  ok(await P.locator('#mvp-go').isDisabled(),'… ohne Auswahl geht nichts');await P.locator('.mvp-opt',{hasText:'Max'}).tap();await P.waitForTimeout(150);const n=(await sent(P)).length;ok(n===1&&/Stimme für Max/.test(await P.locator('#mvp-go').innerText()),'… angetippt ist noch nicht abgestimmt');
  await P.locator('#mvp-go').tap();await P.waitForTimeout(300);const w=(await sent(P)).slice(1);
  ok(w.length===1&&w[0][0]==='fcf_vote/'+sl.x.pk+'/k1108-1300m'&&w[0][1].n==='Max Neumann'&&J(Object.keys(w[0][1]).sort())==='["n","t"]'&&/Deine Stimme ist gespeichert/.test(await thanks(P)),'… die Stimme geht in das Fach, das die Trainer nicht lesen ('+w[0][0].replace(sl.x.pk,'…')+')');
  await go(P,'vote');await P.waitForTimeout(150);ok(/Stimme abgegeben/.test(await txt(P))&&!await P.locator('.mvp-opt').count()&&await P.evaluate(()=>!mvpVote(cd().sessions.findIndex(s=>s.date==='So 08.11'),'Finn Wolf'))&&(await sent(P)).length===2,'… eine zweite gibt es nicht');
  await deliver(T,(await sent(P)).slice(0,1));const r=await srv(T,(S,p,ix)=>({rpe:p.rpe[ix('So 08.11')],mvp:S.sessions[ix('So 08.11')].mvp||null}));ok(r.rpe===8&&!r.mvp,'bei den Trainern: die 8, von der Stimme nichts ('+J(r)+')');
  ok(!P.errs.length&&!T.errs.length,'Abstimmung: keine Fehler '+P.errs.concat(T.errs).join(' | '));await P.context().close();await T.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
