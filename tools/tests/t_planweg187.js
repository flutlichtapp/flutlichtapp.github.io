// Der Trainingsplan am Platz ohne Internet (1.2.187): Was einmal geladen war, bleibt auf dem Gerät – der Plan des
// nächsten Trainings auch dann, wenn er auf einem anderen Gerät entstanden ist. Ohne Netz ist er zum Ansehen da,
// „Auf dem Platz“ läuft; ein Plan, der nicht auf dem Gerät liegt, wird nicht als leeres Blatt gezeigt (wer dort
// tippte, hätte den echten ersetzt). node tools/tests/t_planweg187.js [index.html]
const {chromium}=require('playwright');const {setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:new Date('2026-11-09T18:00:00+01:00')});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
 // a small database: net 'ok' | 'weg' (no answer) ; the plans were made on another device
 await p.evaluate(()=>{const plan=(t,n)=>({v:1,upd:1794000000000,by:'x',blocks:[...Array(n)].map((_,i)=>({id:'b'+i,ph:'Hauptteil',cat:'Spielform',title:t+' '+(i+1),min:20,int:6}))});
  window.__T={'fcf_plans/U19/plans/pA':plan('Pressing',4),'fcf_plans/U19/plans/pB':plan('Aufbau',3),'fcf_plans/U19/idx':{pA:{n:4,m:80,upd:1},pB:{n:3,m:60,upd:1}}};window.__net='ok';window.__w=[];window.__wait=[];
  fbDb={ref:q=>({once:()=>window.__net==='ok'?Promise.resolve({val:()=>JSON.parse(JSON.stringify(window.__T[q]===undefined?null:window.__T[q]))}):new Promise(r=>window.__wait.push(()=>r({val:()=>JSON.parse(JSON.stringify(window.__T[q]===undefined?null:window.__T[q]))}))),
    set:v=>{window.__w.push([q,v]);if(window.__net==='ok'){window.__T[q]=v;return Promise.resolve();}return new Promise(()=>{});},update:()=>Promise.resolve(),transaction:f=>{const v=f(window.__T[q]);if(window.__net!=='ok')return new Promise(()=>{});window.__T[q]=v;window.__w.push(['T '+q,v]);return Promise.resolve();},on:()=>{},off:()=>{},push:()=>Promise.resolve()})};
  _fbInitialLoaded=true;_fbReady=()=>true;const D=cd();D.sessions.find(s=>s.date==='Di 10.11').pid='pA';D.sessions.find(s=>s.date==='Fr 13.11').pid='pB';});
 const si=d=>p.evaluate(d=>cd().sessions.findIndex(s=>s.date===d),d),kept=()=>p.evaluate(()=>Object.keys(typeof _tplKept==='function'?_tplKept():{}).map(k=>k.split('/').slice(2).join('/')).sort().join(', '));
 const see=()=>p.evaluate(()=>({st:(document.getElementById('tplSt')||{innerText:''}).innerText.replace(/\s+/g,' ').trim(),bl:TPL.plan?TPL.plan.blocks.map(b=>b.title).join(', '):'–',list:document.getElementById('tplList').innerText.replace(/\s+/g,' ').slice(0,120),ro:document.getElementById('tplOverlay').classList.contains('tpl-ro'),ed:_tplEditor()}));
 const net=(x)=>p.evaluate(x=>{window.__net=x;Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>x!=='aus'});if(x==='ok')window.__wait.splice(0).forEach(f=>f());if(x==='aus')window.__net='weg';},x);
 // Monday evening, with a connection: the plan for Tuesday comes along by itself, the one for Friday does not yet
 await p.evaluate(()=>_tplKeepNext());await w(200);ok(/plans\/pA/.test(await kept())&&!/pB/.test(await kept()),'am Abend davor mit Netz: der Plan für morgen liegt auf dem Handy, ohne dass er geöffnet war ('+await kept()+')');
 // Tuesday, changing room, no network
 await p.clock.setSystemTime(new Date('2026-11-10T18:10:00+01:00'));await net('aus');const A=await si('Di 10.11'),B=await si('Fr 13.11');
 await p.evaluate(i=>tplOpen(i),A);await w(400);let v=await see();ok(v.bl==='Pressing 1, Pressing 2, Pressing 3, Pressing 4','ohne Netz geöffnet: der Plan ist sofort da ('+v.bl+')');
 ok(/Ohne Internet/.test(v.st)&&v.ro&&!v.ed,'… zum Ansehen, und es steht da („'+v.st+'“)');
 await p.evaluate(()=>{tplAddBlock&&tplAddBlock();tplDel&&tplDel(0);});ok((await see()).bl.split(', ').length===4,'… ändern geht nicht');
 await p.evaluate(()=>{tplPitchOpen();tplPitchStart();});await p.clock.runFor(61000);await p.evaluate(()=>{tplPitchEndView();});ok(await p.evaluate(()=>/Speichern/.test(document.getElementById('tplPitch').innerText)),'„Auf dem Platz“ läuft auch ohne Netz');
 await p.evaluate(()=>tplPitchSave());await w(200);const W=await p.evaluate(()=>window.__w.map(x=>x[0]));ok(W.length===1&&W[0]==='fcf_plans/U19/plans/pA/done','… gespeichert werden nur die Zeiten, nicht der Plan von gestern ('+W.join(', ')+')');
 await p.evaluate(()=>tplClose());ok(await p.evaluate(()=>_tplEditor()),'nach dem Schließen gelten die normalen Rechte');
 // a plan that is not on the device
 await p.evaluate(i=>tplOpen(i),B);await p.clock.runFor(9000);await w(300);v=await see();ok(/Dieser Plan liegt nicht auf dem Gerät/.test(v.list)&&!v.ed,'ein Plan, der nicht auf dem Gerät liegt: gesagt, kein leeres Blatt („'+v.list.slice(0,60)+'…“)');
 await p.evaluate(()=>{tplAddBlock&&tplAddBlock();tplClose();});ok((await p.evaluate(()=>window.__w.length))===1,'… und nichts, was den echten ersetzen würde');
 // the network comes back
 await net('ok');await p.evaluate(i=>tplOpen(i),B);await w(300);v=await see();ok(v.bl==='Aufbau 1, Aufbau 2, Aufbau 3'&&v.ed&&!v.ro,'wieder Netz: der Plan ist da und lässt sich ändern');await p.evaluate(()=>tplClose());
 ok(await p.evaluate(()=>window.__T['fcf_plans/U19/plans/pA/done']&&window.__T['fcf_plans/U19/plans/pA/done'].tot>=60),'… die Zeiten vom Platz sind nachgeschickt');
 // a slow line: first the copy, then the answer
 await p.evaluate(()=>{window.__T['fcf_plans/U19/plans/pA']=Object.assign({},window.__T['fcf_plans/U19/plans/pA'],{blocks:window.__T['fcf_plans/U19/plans/pA'].blocks.slice(0,2)});});await net('weg');
 await p.evaluate(i=>{tplOpen(i);},A);await p.clock.runFor(4500);await w(250);v=await see();ok(v.bl.split(', ').length===4&&!v.ed,'schwacher Empfang: nach vier Sekunden der Stand vom Gerät');await net('ok');await w(500);v=await see();ok(v.bl==='Pressing 1, Pressing 2'&&v.ed,'… kommt die Antwort doch noch, steht der neue da ('+v.bl+')');await p.evaluate(()=>tplClose());
 // a training without a plan may be planned without a connection, as before
 await net('aus');const N=await si('Di 17.11');await p.evaluate(i=>tplOpen(i),N);await p.clock.runFor(9000);await w(200);ok((await see()).ed,'ein Training ohne Plan lässt sich auch ohne Netz planen');await p.evaluate(()=>tplClose());
 await p.evaluate(()=>_localWipe());ok(await kept()==='','Abmelden: die Pläne bleiben nicht auf dem Gerät');
 ok(!errs.length,'keine Fehler '+errs.slice(0,3).join(' | '));await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
