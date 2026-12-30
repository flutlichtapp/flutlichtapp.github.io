// Ohne Internet eingetragen (1.2.187), zweiter Teil: was dabei NICHT passieren darf, und die besonderen Fälle.
// Nur eigene Schritte zählen (nichts, was die App auf einem alten Stand selbst ausrechnet), Aufstellungen
// halten ihre Spieler über den Namen, zwei Notizen bleiben zwei, fremde und alte Einträge gehen nicht einfach raus.
// node tools/tests/t_ausgang187.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const {Server,device,again,closed}=require('./realfb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const DB='fcf_data/db/U19__2026__SL__27/',K=DB+'players/v/',w=ms=>new Promise(r=>setTimeout(r,ms));
const upTo=async(f,ms)=>{const e=Date.now()+(ms||8000);for(;;){if(await f())return true;if(Date.now()>e)return false;await w(100);}};
const off=async(S,p)=>{S.net(p.name,false);await p.context().setOffline(true);await w(250);},on=async(S,p)=>{S.net(p.name,true);await p.context().setOffline(false);};
const kept=p=>p.evaluate(()=>{const k=Object.keys(localStorage).filter(k=>k.startsWith('fcf_unsent_'));return k.flatMap(k=>JSON.parse(localStorage.getItem(k)).e).map(e=>e.id);});
(async()=>{const b=await chromium.launch();const S=new Server();
 let A=await device(b,S,'A',{first:true,phone:true});const B=await device(b,S,'B',{who:'Jimmy T.'});
 const si=(p,d)=>p.evaluate(d=>cd().sessions.findIndex(s=>s.date===d),d),s=await si(A,'Fr 06.11'),m=await si(A,'So 08.11'),srv=(pi,i)=>S.get(K+pi+'/s/v/'+i);
 // ── the copy on the device follows the server ──
 await B.evaluate(()=>{snap();cd().players[2].note='von Jimmy, mittags';saveG();});ok(await upTo(async()=>await A.evaluate(()=>cd().players[2].note)==='von Jimmy, mittags'),'Jimmy ändert etwas, A sieht es nur an');
 await w(3200);await off(S,A);A=await again(S,A);ok(await A.evaluate(()=>cd().players[2].note)==='von Jimmy, mittags','ohne Netz neu geöffnet: der zuletzt gesehene Stand, nicht der vom letzten eigenen Eintrag');
 // ── what the app does by itself is nobody's entry ──
 await A.evaluate(()=>{const D=cd(),n=D.sessions.length-1;D.players[0].s[n]=3;D.players[0].ay[n]=null;_ayStarted=false;_ayStart();autoConvertPast();logAudit('Probe','','');render();});await w(1900);
 ok((await kept(A)).length===0,'Antwort-Regel, Kader nach dem Anpfiff, Protokoll: davon wird nichts als Eintrag aufgehoben');
 // ── a step taken while the server is silent, and the app put away at once ──
 await on(S,A);ok(await upTo(async()=>await A.evaluate(()=>_fbInitialLoaded)),'wieder Netz');await w(1200);
 const t=await A.evaluate(async s=>{let n=0;const f=_fbWriteWithStamp;_fbWriteWithStamp=function(){n++;return f.apply(this,arguments);};snap();cd().players[1].note='kurz vor dem Einstecken';saveG();const a=n;_uqHide();const b=n;_fbWriteWithStamp=f;return [a,b];},s);ok(t[0]===0&&t[1]===1&&await upTo(async()=>S.get(K+'1/note')==='kurz vor dem Einstecken'),'geschrieben und sofort weggesteckt: es geht sofort raus, nicht erst nach einer Pause');
 // ── line-up: players by name ──
 await w(1500);await off(S,A);await A.evaluate(m=>{snap();G.matchLineups[_mlKey('U19','2026/27',m)]={formation:'4-2-3-1',slots:{gk:0,cb1:1,st:11},subs:[7],guests:[],customSlots:null,matchKind:'meisterschaft',savedAt:Date.now(),sessDate:'So 08.11',season:'2026/27'};saveG();},m);await w(1700);
 await closed(A);await B.evaluate(()=>{snap();const D=cd(),x=D.players.splice(1,1)[0];D.players.push(x);saveG();});await w(1500);   // Ali now stands last
 await on(S,A);A=await again(S,A);const lu=await (async()=>{await upTo(async()=>S.get('fcf_data/matchLineups/U19__2026__SL__27__'+m));return A.evaluate(m=>{const l=G.matchLineups[_mlKey('U19','2026/27',m)];return l?[l.slots.gk,l.slots.cb1,l.slots.st].map(i=>cd().players[i].name).concat(l.subs.map(i=>cd().players[i].name)).join(', '):'–';},m);})();
 ok(lu==='Jan Hoffstedt, Ali Kaya, Paul Richter, Jonas Kraus','Aufstellung ohne Netz, inzwischen andere Reihenfolge im Kader: dieselben Leute ('+lu+')');
 // ── two notes for the same training ──
 const nt=(p,x)=>p.evaluate(([s,x])=>{snap();cd().sessions[s].comments.push({id:x,text:x,by:x,ts:Date.now()});saveG();},[s,x]);
 await w(1500);await off(S,A);await nt(A,'von-A');await w(1700);await closed(A);await nt(B,'von-B');await w(1500);await on(S,A);A=await again(S,A);
 ok(await upTo(async()=>{const c=JSON.stringify(S.get(DB+'sessions/v/'+s+'/comments')||'');return c.includes('von-A')&&c.includes('von-B');}),'zwei Notizen zum selben Training: beide bleiben');
 // ── nobody had decided at the server: his tick counts without a question ──
 const id=n=>B.evaluate(n=>cd().players.findIndex(p=>p.name===n),n),q=await si(B,'So 01.11'),noah=await id('Noah Becker'),leon=await id('Leon Schulz');
 await B.evaluate(([q,a,c])=>{const D=cd();[a,c].forEach(i=>{D.players[i].s[q]=3;});saveG();},[q,noah,leon]);await upTo(async()=>await A.evaluate(([q,c])=>cd().players[c].s[q],[q,leon])===3);
 await w(1500);await off(S,A);await A.evaluate(([q,a,c])=>{maSetStatus(a,q,1);maSetStatus(c,q,1);},[q,noah,leon]);await w(1700);await closed(A);
 await B.evaluate(([q,a,c])=>{const D=cd();D.players[a].s[q]=4;D.players[c].s[q]=5;D.sessions[q].squad={p:['Jan Hoffstedt'],t:1};saveG();render();},[q,noah,leon]);await w(2500);await on(S,A);A=await again(S,A);
 ok(await upTo(async()=>srv(noah,q)===1&&srv(leon,q)===1)&&await A.evaluate(()=>_uqAsk().length)===0,'am Server noch offen oder von selbst „nicht im Kader“: der Tipp gilt, ohne Frage');
 // ── two starts without a network, the same player twice ──
 const tom=await id('Tom Berg'),v0=srv(tom,s);await w(1500);await off(S,A);await A.evaluate(([i,s])=>maSetStatus(i,s,2),[tom,s]);await w(1700);A=await again(S,A);await A.evaluate(([i,s])=>maSetStatus(i,s,0),[tom,s]);await w(1700);A=await again(S,A);
 ok(v0===1&&(await kept(A)).filter(x=>/\|s\|/.test(x)).length===1&&await A.evaluate(()=>{_uqLoad();const e=Object.values(_uqE).find(e=>e.f==='s');return e.o+'→'+e.n;})==='1→0','zweimal geöffnet, zweimal geändert: ein Eintrag, vom alten auf den letzten Wert');await on(S,A);ok(await upTo(async()=>srv(tom,s)===0),'… und er kommt an');
 // ── somebody else's, and very old ones ──
 await w(1800);await closed(A);const uns=(u,t,n)=>JSON.stringify({v:1,u,t,e:[{id:'c|U19__2026/27|x|s|y',ty:'c',k:'U19__2026/27',p:['nein','Paul Richter|2007-12-14',''],s:['Fr 06.11|training|18:30|','Fr 06.11|training',''],f:'s',o:1,n,t,q:3,w:'alt'}]});
 const paul=await B.evaluate(()=>{const i=cd().players.findIndex(p=>p.name==='Paul Richter');return [i,cd().players[i].birthdate];}),put=x=>{const o=JSON.parse(A.kept);o.fcf_unsent_alt1=x.replace('2007-12-14',paul[1]);A.kept=JSON.stringify(o);},now=new Date('2026-11-07T10:30:00+01:00').getTime();
 put(uns('ein-anderes-konto',now-3600e3,0));A=await again(S,A);await w(1500);ok(srv(paul[0],s)===1&&await A.evaluate(()=>_uqAsk().length)===0,'Einträge eines anderen Kontos auf demselben Gerät bleiben liegen');
 await closed(A);put(uns('Admin',now-20*864e5,0));A=await again(S,A);await w(1500);ok(srv(paul[0],s)===1&&await A.evaluate(()=>_uqAsk().length)===1,'nach mehr als zwei Wochen geht nichts mehr von allein raus: die App fragt');
 await A.evaluate(()=>{uqOpen();uqSave();});await w(600);ok((await kept(A)).length===0&&srv(paul[0],s)===1,'… „Inzwischen“ gelassen: weg, nichts geändert');
 // ── an event that no longer exists ──
 await w(800);await off(S,A);await A.evaluate(()=>{const i=cd().sessions.findIndex(s=>s.date==='Di 03.11');maSetStatus(3,i,cd().players[3].s[i]===1?0:1);});await w(1700);await closed(A);
 await B.evaluate(()=>{snap();const D=cd(),i=D.sessions.findIndex(s=>s.date==='Di 03.11');D.sessions.splice(i,1);D.players.forEach(p=>SESS_PLAYER_FIELDS.forEach(f=>{if(Array.isArray(p[f]))p[f].splice(i,1);}));saveG();});await w(1500);await on(S,A);A=await again(S,A);
 ok(await upTo(async()=>/Nicht gesendet, weil es den Spieler oder den Termin so nicht mehr gibt: .*Di 03\.11/.test(await A.evaluate(()=>document.getElementById('moUq').classList.contains('open')?document.getElementById('uq-body').innerText.replace(/\s+/g,' '):''))),'der Termin ist inzwischen gelöscht: die App sagt, was nicht mehr passt');
 await A.evaluate(()=>uqSave());await w(500);const same=await Promise.all([A,B].map(p=>p.evaluate(()=>JSON.stringify(cd().players.map(q=>[q.name,q.s.map(v=>v==null?3:v).slice(0,20)])))));ok(same[0]===same[1],'am Ende zeigen beide Geräte dasselbe');
 // ── demo and players keep nothing ──
 ok(await A.evaluate(()=>{const a=_uqOn();window.FL_DEMO=true;const b=_uqOn();window.FL_DEMO=false;const c0=CU;CU={name:'x',role:'player'};const c=_uqOn();CU=c0;return a&&!b&&!c;}),'Demo und Spieler: kein Ausgang');
 ok(!A.errs.length&&!B.errs.length,'keine Fehler '+[...A.errs,...B.errs].join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
