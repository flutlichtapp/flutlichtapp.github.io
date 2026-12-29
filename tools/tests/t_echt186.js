// Mit der echten Firebase-Bibliothek und zwei Geräten am selben (kleinen) Server: eigene Schritte,
// Änderungen vom anderen Gerät, gleichzeitige Änderungen, eine tote Leitung, kein Netz. Die übrigen
// Sync-Tests benutzen einen Nachbau (fakefb.js); hier zeigt sich, ob er stimmt.
// node tools/tests/t_echt186.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const {Server,device}=require('./realfb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const K='fcf_data/db/U19__2026__SL__27/players/v/';
(async()=>{const b=await chromium.launch();const S=new Server();
 const A=await device(b,S,'A',{first:true}),B=await device(b,S,'B',{who:'Jimmy T.',phone:true});
 const w=ms=>new Promise(r=>setTimeout(r,ms)),upTo=async(f,ms)=>{const e=Date.now()+(ms||6000);for(;;){if(await f())return true;if(Date.now()>e)return false;await w(100);}};
 // time passes in small steps, so that answers can come in between
 const sec=async(p,n)=>{for(let i=0;i<n;i+=5){await p.clock.runFor(5000);await w(12);}};
 const s=await A.evaluate(()=>cd().sessions.findIndex(s=>s.date==='Fr 06.11'));const st=(p,pi)=>p.evaluate(([pi,s])=>cd().players[pi].s[s],[pi,s]),un=p=>p.evaluate(()=>undoStack.length),srv=(pi,f)=>S.get(K+pi+'/'+f);
 ok(await A.evaluate(()=>_fbInitialLoaded&&cd().players.length===15)&&await B.evaluate(()=>_fbInitialLoaded&&cd().players.length===15),'zwei Geräte, derselbe Stand');
 // ── own step, seen by the other, taken back ──
 await A.evaluate(s=>maSetStatus(2,s,0),s);ok(await upTo(async()=>srv(2,'s/v/'+s)===0&&await st(B,2)===0),'ein Tipp auf A: am Server und auf B');await w(1500);ok(await un(A)===1,'… und bleibt auf A zurücknehmbar, wenn das Echo da ist ('+await un(A)+')');
 await A.evaluate(()=>undo());ok(await upTo(async()=>srv(2,'s/v/'+s)===1&&await st(B,2)===1),'… „Rückgängig“ auf A: überall wieder wie vorher');await w(1200);
 // ── the other one changes something: no step back over his head ──
 await A.evaluate(s=>maSetStatus(3,s,0),s);await w(1800);const n0=await un(A);await B.evaluate(()=>{snap();cd().players[6].note='von B';saveG();});ok(n0===1&&await upTo(async()=>await A.evaluate(()=>cd().players[6].note)==='von B'&&await un(A)===0),'B ändert etwas: A bekommt es, der Schritt davor ist nicht mehr zurückzunehmen');await A.evaluate(()=>undo());await w(1500);ok(srv(6,'note')==='von B'&&srv(3,'s/v/'+s)===0,'… und nichts davon geht verloren');
 // ── the job enters a number while a step is open ──
 await A.evaluate(s=>maSetStatus(4,s,0),s);await w(1800);const r=Array(s).fill(null);r.push(7);S.remote(K+'5/rpe',{__arr:1,v:r});ok(await upTo(async()=>await A.evaluate(s=>(cd().players[5].rpe||[])[s],s)===7),'eine Zahl vom Dienst kommt an');await A.evaluate(()=>undo());await w(1500);ok((srv(5,'rpe/v')||{})[s]===7,'… „Rückgängig“ löscht sie nicht');
 // ── both at the same moment ──
 await Promise.all([A.evaluate(s=>{maSetStatus(7,s,0);},s),B.evaluate(()=>{snap();cd().players[8].note='gleichzeitig';saveG();})]);await w(3500);ok(srv(7,'s/v/'+s)===0&&srv(8,'note')==='gleichzeitig'&&await st(B,7)===0&&await A.evaluate(()=>cd().players[8].note)==='gleichzeitig','beide im selben Moment: beides bleibt, auf beiden Geräten');
 // ── the line of A dies without a word ──
 S.mute('A',true);await A.evaluate(s=>{maSetStatus(12,s,0);},s);await B.evaluate(()=>{snap();cd().players[9].note='während A stumm war';saveG();});await w(1500);const own=await A.evaluate(()=>fbRef.child('version').once('value').then(s=>s.val())),l0=S.log.length;ok(own>=14&&await A.evaluate(()=>cd().players[9].note)!=='während A stumm war','tote Leitung: die eigene Kopie antwortet weiter, der neue Eintrag fehlt');
 await sec(A,220);ok(await upTo(async()=>await A.evaluate(()=>cd().players[9].note)==='während A stumm war',9000),'… die App merkt es nach spätestens drei Minuten und baut die Leitung neu auf ('+S.log.slice(l0).filter(x=>/^A (auf|zu)/.test(x)).join(', ')+')');await w(400);ok(await upTo(async()=>srv(12,'s/v/'+s)===0&&await st(B,12)===0),'… und ein Tipp auf A, den der Server nie bestätigt hatte, kommt an');ok(await A.evaluate(()=>{window.__dl.length=0;return _guardDestructive();}),'… löschen geht wieder');
 // ── A has no network, both work on ──
 S.net('A',false);await A.context().setOffline(true);await w(300);await A.evaluate(s=>{maSetStatus(10,s,0);},s);await B.evaluate(()=>{snap();cd().players[11].note='B arbeitet weiter';saveG();});await w(1500);await sec(A,220);await w(300);
 const g=await A.evaluate(()=>{window.__dl.length=0;return [_guardDestructive(),window.__dl.join('|'),cd().sessions.length];});ok(!g[0]&&/keine Verbindung zum Server/.test(g[1]),'ohne Netz: löschen geht nicht ('+g[1].split('\n')[0]+')');ok(srv(10,'s/v/'+s)===1&&await st(A,10)===0,'… der Tipp steht nur auf dem Gerät');
 // (after a failure the library would first take the way over https, which this small server does not speak)
 await A.evaluate(()=>localStorage.removeItem('firebase:previous_websocket_failure'));S.net('A',true);await A.context().setOffline(false);ok(await upTo(async()=>srv(10,'s/v/'+s)===0&&await A.evaluate(()=>cd().players[11].note)==='B arbeitet weiter'&&await st(B,10)===0,12000),'… wieder Netz: der Tipp geht zum Server, der Eintrag von B ist da, nichts ist verloren');
 await w(1500);const same=await Promise.all([A,B].map(p=>p.evaluate(()=>JSON.stringify(cd().players.map(q=>[q.name,q.note||'',q.s])))));ok(same[0]===same[1],'am Ende zeigen beide Geräte dasselbe');
 ok(!A.errs.length&&!B.errs.length,'keine Fehler '+[...A.errs,...B.errs].join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
