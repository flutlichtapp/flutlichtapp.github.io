// Zwei Trainer zugleich (1.2.190), mit der echten Firebase-Bibliothek: Einer trägt ein, während sein Netz
// weg ist oder tot, der andere fügt inzwischen Termine und Spieler hinzu oder löscht sie. Alles liegt unter
// der Nummer von Spieler und Termin – bis 1.2.189 landete ein Haken danach beim Training davor, eine Notiz
// war weg, von zwei neuen Spielern blieb einer. Jetzt wartet die App selbst auf die Leitung und legt die
// eigenen Einträge nach Namen und Datum auf den Stand des Servers.
// node tools/tests/t_zusammen190.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const {Server,device}=require('./realfb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify,w=ms=>new Promise(r=>setTimeout(r,ms));
const upTo=async(f,ms)=>{const e=Date.now()+(ms||12000);for(;;){let r=false;try{r=await f();}catch(x){}if(r)return true;if(Date.now()>e)return false;await w(100);}};
const off=async(S,p)=>{S.net(p.name,false);await p.context().setOffline(true);await w(250);},on=async(S,p)=>{S.net(p.name,true);await p.context().setOffline(false);};
(async()=>{const b=await chromium.launch();const S=new Server();
 const A=await device(b,S,'A',{first:true,phone:true}),B=await device(b,S,'B',{who:'Kai B.'});
 for(const p of [A,B])await p.evaluate(()=>{confirmDestructive=async()=>true;
  window.st=(n,d,t)=>{const D=cd(),q=D.players.find(x=>x.name===n),i=D.sessions.findIndex(s=>s.date===d&&(!t||s.time===t));return q&&i>=0?q.s[i]:null;};
  window.tick=(n,d,v)=>{const D=cd();maSetStatus(D.players.findIndex(x=>x.name===n),D.sessions.findIndex(s=>s.date===d),v);};
  window.train=(d,t)=>{snap();insertSorted(cd(),{date:d,month:moFromDisp(d),type:'training',focus:'Pressing',time:t,duration:90,comments:[]});saveG();};
  window.note=(d,x)=>{snap();const s=cd().sessions.find(s=>s.date===d);if(!Array.isArray(s.comments))s.comments=[];s.comments.push({id:x,text:x,by:CU.name,ts:Date.now()});saveG();};
  window.man=n=>{snap();const D=cd();D.players.push({nr:50+D.players.length,name:n,pos:'ST',birthdate:'2008-05-05',s:D.sessions.map(()=>3)});saveG();};
  window.has=n=>cd().players.filter(x=>x.name===n).length;window.notes=d=>(cd().sessions.find(s=>s.date===d).comments||[]).map(c=>c.text);});
 const srv=f=>A.evaluate(([raw,f])=>{const keep=G;G=_padPlayerArrays(sanitizeG(fbDecode(raw)));try{return (0,eval)('('+f+')')();}finally{G=keep;}},[S.get('fcf_data'),f.toString()]);
 const all=async(f,ms)=>await upTo(async()=>await A.evaluate(f)&&await B.evaluate(f)&&await srv(f),ms);
 const N=await A.evaluate(()=>cd().players.map(q=>q.name)),row=n=>A.evaluate(n=>cd().players.find(x=>x.name===n).s.join(''),n);
 // ── the phone in the changing room, the app stays open; at home somebody plans ──
 await off(S,A);
 await A.evaluate(N=>{tick(N[5],'Fr 06.11',2);tick(N[9],'Di 10.11',2);tick(N[14],'Fr 13.11',0);note('Di 10.11','von A');},N);await w(300);
 const u0=await A.evaluate(N=>{const v=st(N[6],'Fr 13.11');tick(N[6],'Fr 13.11',v===2?0:2);undo();return v;},N);await A.clock.runFor(1200);await w(200);
 await B.evaluate(()=>train('Mi 04.11','18:00'));await B.evaluate(()=>delPlayer(2));await B.evaluate(()=>note('Fr 13.11','von B'));await w(1500);
 ok(await A.evaluate(()=>_fbHold)&&!/von A/.test(J(S.get('fcf_data/db'))),'ohne Netz wartet die App selbst, nicht die Bibliothek');
 await on(S,A);
 ok(await all(()=>cd().sessions.some(s=>s.date==='Mi 04.11')&&st('Noah Becker','Fr 06.11')===2),'wieder Netz: der Haken steht beim richtigen Training, obwohl davor eines dazukam');
 const x=await srv(()=>[st('Ben Vogel','Di 10.11'),st('Mika Busch','Fr 13.11'),st('Noah Becker','Mi 04.11'),has('Tom Berg'),notes('Di 10.11'),notes('Fr 13.11'),cd().players.length,cd().sessions.length]);
 ok(x[0]===2&&x[1]===0,'… und beim richtigen Spieler, obwohl einer gelöscht wurde ('+J(x.slice(0,2))+')');
 ok(x[2]!==2&&x[3]===0&&J(x[4])==='["von A"]'&&J(x[5])==='["von B"]','… das neue Training, das Löschen und beide Notizen gelten ('+J(x.slice(2,6))+')');
 ok(await srv(()=>st('Leon Schulz','Fr 13.11'))===u0&&await srv(()=>st('Leon Schulz','Di 10.11'))!==undefined,'… und was ohne Netz gleich zurückgenommen wurde, bleibt zurückgenommen');
 // ── both add a player, both add a training ──
 await w(1500);await off(S,A);await A.evaluate(()=>{man('Neu Von A');train('Mi 11.11','17:00');});await w(200);await B.evaluate(()=>{man('Neu Von B');});await B.evaluate(()=>train('Mi 18.11','17:30'));await B.evaluate(N=>tick(N[7],'So 22.11',2),N);await w(1500);await on(S,A);
 ok(await all(()=>has('Neu Von A')===1&&has('Neu Von B')===1),'beide haben einen Spieler hinzugefügt: beide sind da, jeder einmal');
 ok(await all(()=>['Mi 11.11','Mi 18.11'].every(d=>cd().sessions.filter(s=>s.date===d).length===1)&&st('Jonas Kraus','So 22.11')===2),'… beide Trainings auch, und der Haken dahinter');
 // ── the line is dead and nobody says so ──
 await w(1500);S.mute('A',true);await A.evaluate(N=>{tick(N[11],'Di 17.11',2);},N);await w(300);await B.evaluate(()=>delSess(cd().sessions.findIndex(s=>s.date==='Mi 04.11')));await w(1000);
 for(let i=0;i<14;i++){await A.clock.runFor(2000);await w(40);}S.mute('A',false);
 ok(await all(()=>!cd().sessions.some(s=>s.date==='Mi 04.11')&&st('Paul Richter','Di 17.11')===2,25000),'tote Leitung, inzwischen ein Training gelöscht: der Haken landet nicht eins daneben ('+J(await srv(()=>[st('Paul Richter','Di 17.11'),st('Paul Richter','Mi 18.11'),st('Paul Richter','So 15.11')]))+')');
 // ── entered, and the phone goes into the pocket at once; the line was dead and nobody had noticed ──
 const hide=v=>A.evaluate(v=>{window.__hid=v;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__hid});document.dispatchEvent(new Event('visibilitychange'));},v);
 await w(1500);S.mute('A',true);await A.clock.runFor(5500);await A.evaluate(N=>{tick(N[12],'Di 17.11',0);},N);await hide(true);await w(300);await B.evaluate(()=>train('Do 12.11','18:00'));await w(1000);
 await hide(false);for(let i=0;i<14;i++){await A.clock.runFor(2000);await w(40);}S.mute('A',false);
 ok(await all(()=>cd().sessions.some(s=>s.date==='Do 12.11')&&st('Mats Lange','Di 17.11')===0,25000),'gleich danach weggesteckt, die Leitung war schon tot: auch dieser Haken steht richtig');
 // ── a tick on its way when the other one's change comes in ──
 await w(1200);await B.evaluate(()=>train('Do 05.11','19:00'));await A.evaluate(N=>{tick(N[3],'Fr 20.11',2);},N);await w(60);await A.evaluate(N=>{tick(N[4],'Fr 20.11',0);},N);
 ok(await all(()=>cd().sessions.some(s=>s.date==='Do 05.11')&&st('Max Neumann','Fr 20.11')===2&&st('Finn Wolf','Fr 20.11')===0),'beide online, im selben Augenblick: nichts verrutscht');
 // ── the other one moves the very event to another day and corrects a name ──
 await w(1500);await off(S,A);await A.evaluate(N=>{tick(N[10],'Fr 20.11',2);tick(N[13],'Fr 20.11',0);},N);await w(300);
 await B.evaluate(N=>{const D=cd();updSessDate(D.sessions.findIndex(s=>s.date==='Fr 20.11'),'2026-11-19');snap();cd().players.find(q=>q.name===N[13]).name='Anders Geschrieben';saveG();},N);await w(1500);await on(S,A);
 ok(await all(()=>!cd().sessions.some(s=>s.date==='Fr 20.11')&&st('Luca Brandt','Do 19.11')===2&&st('Anders Geschrieben','Do 19.11')===0),'der andere verlegt genau diesen Termin und berichtigt einen Namen: die Haken gehen mit');
 // ── the same thing, decided differently while one of them was away for long ──
 await w(1500);await off(S,A);await A.evaluate(N=>{tick(N[6],'Fr 13.11',0);tick(N[8],'Fr 13.11',2);},N);await w(1900);await B.evaluate(N=>{tick(N[6],'Fr 13.11',2);},N);await B.evaluate(()=>train('Mi 25.11','18:00'));await w(1000);
 for(let i=0;i<13;i++)await A.clock.runFor(2000);await on(S,A);
 ok(await upTo(async()=>await A.evaluate(()=>_uqAsk().length)===1)&&await srv(()=>st('Leon Schulz','Fr 13.11'))===2&&await upTo(()=>srv(()=>st('Emil Hartmann','Fr 13.11')===2)),'länger weg, und der andere hat dasselbe anders entschieden: die App fragt, das übrige gilt');
 await A.evaluate(()=>{uqOpen();uqSet(0,true);uqSave();});ok(await all(()=>st('Leon Schulz','Fr 13.11')===0),'… „Deins“ gilt dann überall');
 // ── what both show, and what the server has ──
 const sum=()=>JSON.stringify([cd().sessions.map(s=>s.date+s.time+(s.comments||[]).map(c=>c.text)),cd().players.map(q=>[q.name,q.s.join('')])]);
 ok(await upTo(async()=>{const a=await A.evaluate(sum),c=await B.evaluate(sum),s=await srv(sum);return a===c&&a===s;}),'am Ende zeigen beide Geräte genau das, was am Server steht');
 // ── a write the library refuses, and one that is never answered, do not block the next ──
 await A.evaluate(()=>{const u=fbRef.update;window.__u=u;fbRef.update=()=>{fbRef.update=window.__u;throw new Error('ungültig');};note('Fr 06.11','abgelehnt');});await w(1500);await A.evaluate(()=>note('Fr 06.11','danach'));
 ok(await upTo(()=>srv(()=>notes('Fr 06.11').join()==='abgelehnt,danach')),'die Bibliothek lehnt etwas ab: das Nächste geht trotzdem raus und nimmt es mit');
 ok(!A.errs.length&&!B.errs.length,'keine Fehler '+[...A.errs,...B.errs].join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
