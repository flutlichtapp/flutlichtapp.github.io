// Ohne Internet eingetragen (1.2.187), mit der echten Firebase-Bibliothek: Tipps in der Kabine, die App
// wird vom Handy beendet oder ohne Netz gestartet, und später ist wieder Empfang da.
// node tools/tests/t_unterwegs187.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const {Server,device,again,closed}=require('./realfb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const DB='fcf_data/db/U19__2026__SL__27/',K=DB+'players/v/',w=ms=>new Promise(r=>setTimeout(r,ms));
const upTo=async(f,ms)=>{const e=Date.now()+(ms||7000);for(;;){if(await f())return true;if(Date.now()>e)return false;await w(100);}};
const off=async(S,p)=>{S.net(p.name,false);await p.context().setOffline(true);await w(250);};
const on=async(S,p)=>{S.net(p.name,true);await p.context().setOffline(false);};
const store=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('fcf_unsent_')).map(k=>JSON.parse(localStorage.getItem(k)).e.length).join('+'));
const chip=p=>p.evaluate(()=>{const e=document.getElementById('uqChip');return e&&e.classList.contains('on')?e.innerText.replace(/\s+/g,' '):'';});
const boot=p=>p.evaluate(()=>document.body.classList.contains('fl-boot-late')?document.getElementById('flBoot').innerText.replace(/\s+/g,' '):'');
(async()=>{const b=await chromium.launch();const S=new Server();
 let A=await device(b,S,'A',{first:true,phone:true});const B=await device(b,S,'B',{who:'Kai B.'});
 const si=(p,d)=>p.evaluate(d=>cd().sessions.findIndex(s=>s.date===d),d),s=await si(A,'Fr 06.11');
 const st=(p,pi,i)=>p.evaluate(([pi,i])=>cd().players[pi].s[i],[pi,i]),srv=(pi,i)=>S.get(K+pi+'/s/v/'+i);
 // ── with a connection nothing is kept ──
 await A.evaluate(s=>maSetStatus(2,s,0),s);ok(await upTo(async()=>srv(2,s)===0),'mit Netz: ein Tipp geht zum Server');await w(2200);ok(await store(A)===''&&await chip(A)==='','… und auf dem Gerät bleibt nichts liegen');
 // ── changing room: no network, ticks, a report, a note; the phone closes the app ──
 const m=await si(A,'So 01.11'),l0=(S.get('fcf_data/auditLogT')?Object.keys(S.get('fcf_data/auditLogT')).length:0);
 await off(S,A);
 await A.evaluate(([s,m])=>{maSetStatus(3,s,0);maSetStatus(4,s,2);maSetStatus(1,s,0);_sbSi=m;sbScore('f',1);sbScore('f',1);sbScore('a',1);_sbSi=null;snap();cd().sessions[s].comments.push({id:'n1',text:'Platz war hart',by:'Admin',ts:Date.now()});saveG();},[s,m]);
 await w(2200);ok(+(await store(A))>=6,'ohne Netz: die Einträge liegen einzeln auf dem Gerät ('+await store(A)+')');
 ok(await upTo(async()=>/6 Einträge warten auf Empfang.*gehen von selbst raus/.test(await chip(A))),'… die App sagt es: „'+await chip(A)+'“');
 await A.evaluate(s=>{maSetStatus(1,s,1);},s);await w(1800);ok(/5 Einträge warten auf Empfang/.test(await chip(A)),'… zurückgenommen ist zurückgenommen („'+await chip(A)+'“)');
 A=await again(S,A);ok(await st(A,3,s)===0&&/Keine Verbindung/.test(await boot(A))&&/5 Einträge warten auf Empfang und gehen von selbst raus/.test(await boot(A)),'neu geöffnet, noch immer ohne Netz: alles da, „'+await boot(A)+'“');
 ok(srv(3,s)===1,'… am Server steht noch der alte Stand');
 await A.evaluate(s=>{maSetStatus(6,s,0);},s);await w(1700);
 await on(S,A);ok(await upTo(async()=>srv(3,s)===0&&srv(4,s)===2&&srv(6,s)===0,12000),'wieder Empfang: die Tipps von vor und nach dem Neustart sind am Server');
 ok(srv(1,s)===1,'… der zurückgenommene nicht');const rep=S.get(DB+'sessions/v/'+m+'/rep')||{};ok(rep.f===2&&rep.a===1,'… der Spielbericht auch ('+rep.f+':'+rep.a+')');
 ok(JSON.stringify(S.get(DB+'sessions/v/'+s+'/comments')||'').includes('Platz war hart'),'… und die Notiz');
 ok(await upTo(async()=>/6 Einträge gesendet/.test(await chip(A))),'… die App sagt es („'+await chip(A)+'“)');await w(1200);ok(await store(A)==='','… auf dem Gerät liegt nichts mehr');
 ok(await st(B,3,s)===0&&await st(A,3,s)===0,'… beide Geräte zeigen dasselbe');
 const log=Object.values(S.get('fcf_data/auditLogT')||{});ok(log.length>l0&&log.some(x=>x.action==='Status geändert'&&x.target==='Max Neumann'&&/Fr 06\.11 \(Training\): Anwesend → Fehlend/.test(x.details)),'… mit Eintrag im Protokoll');ok(log.some(x=>x.action==='Ohne Internet eingetragen'&&/Spielbericht/.test(x.details)&&/Notiz/.test(x.details)),'… auch für Spielbericht und Notiz ('+(log.find(x=>x.action==='Ohne Internet eingetragen')||{}).details+')');
 // ── somebody else changed something meanwhile: nothing is overwritten, the trainer decides ──
 await off(S,A);await A.evaluate(s=>{maSetStatus(7,s,0);maSetStatus(8,s,0);maSetStatus(9,s,0);},s);await w(1700);await closed(A);
 await B.evaluate(s=>{maSetStatus(7,s,2);maSetStatus(8,s,0);},s);await w(1500);
 S.net('A',true);await A.context().setOffline(false);A=await again(S,A);
 ok(await upTo(async()=>srv(9,s)===0)&&srv(7,s)===2,'Kai hat inzwischen einen davon anders eingetragen: seiner bleibt, der unberührte kommt an');
 ok(await upTo(async()=>await A.evaluate(()=>document.getElementById('moUq').classList.contains('open'))),'… und die App fragt: „'+(await A.evaluate(()=>document.getElementById('uq-body').innerText.replace(/\s+/g,' ')))+'“');
 ok(await A.evaluate(()=>document.querySelectorAll('#uq-body .uq-r').length)===1&&/Jonas.*Deins Fehlend.*Inzwischen Entschuldigt/.test(await A.evaluate(()=>document.getElementById('uq-body').innerText.replace(/\s+/g,' '))),'… nur nach dem einen, mit beiden Werten');
 await A.evaluate(()=>closeM('moUq'));ok(await A.evaluate(()=>{hxGo('home');return /Ohne Internet eingetragen/.test(document.getElementById('homeOverlay').innerText);}),'… „Später“: sie steht in „Im Blick behalten“');
 A=await again(S,A);ok(await upTo(async()=>await A.evaluate(()=>_uqAsk().length)===1),'… auch nach dem nächsten Start');
 await A.evaluate(()=>{uqOpen();uqSet(0,true);uqSave();});ok(await upTo(async()=>srv(7,s)===0&&await st(B,7,s)===0)&&await store(A)==='','… „Deins“ gewählt: gilt überall, die Frage ist weg');
 // ── the numbers have shifted: found by name and date ──
 await off(S,A);await A.evaluate(s=>{maSetStatus(10,s,0);},s);await w(1700);await closed(A);
 await B.evaluate(()=>{snap();insertSorted(cd(),{date:'Mi 04.11',month:moFromDisp('Mi 04.11'),type:'training',focus:'Pressing',time:'18:30',duration:90});saveG();});await w(1500);const s2=await si(B,'Fr 06.11');
 S.net('A',true);await A.context().setOffline(false);A=await again(S,A);ok(s2===s+1&&await upTo(async()=>srv(10,s2)===0)&&srv(10,s)!==0,'ein neuer Termin davor: der Tipp landet beim richtigen Training ('+s+' → '+s2+')');
 // ── started without a network, open the whole evening ──
 await off(S,A);A=await again(S,A);await A.evaluate(s=>{_userActAt=Date.now();maSetStatus(11,s,0);maSetStatus(12,s,2);},s2);await w(300);
 for(let i=0;i<100;i++)await A.clock.runFor(12000);ok(srv(11,s2)===1,'ohne Netz gestartet, eingetragen, 20 Minuten offen');
 await on(S,A);ok(await upTo(async()=>srv(11,s2)===0&&srv(12,s2)===2,15000)&&await st(A,11,s2)===0,'… und dann Empfang: nichts ist weg (bis 1.2.186 waren die Tipps nach fünf Minuten verloren)');
 // ── a new player at the training ──
 await w(1500);await off(S,A);await A.evaluate(s=>{const D=cd();snap();D.players.push({nr:33,name:'Neu Hier',pos:'ST',birthdate:'2008-05-05',trial:'2026-11-06',s:D.sessions.map(()=>3)});saveG();setSessPlayerStatus(D.players.length-1,s,1);},s2);await w(1700);const nW=await A.evaluate(()=>_uqCount());await closed(A);S.net('A',true);await A.context().setOffline(false);A=await again(S,A);
 const pl=()=>{const v=S.get(DB+'players/v')||{};return Object.values(v).find(p=>p&&p.name==='Neu Hier');};
 ok(nW===2&&await upTo(async()=>pl()&&(pl().s.v||{})[s2]===1),'ein neuer Spieler und sein Tipp kommen auch an ('+nW+' Einträge)');
 // ── signing out ──
 await w(1500);await off(S,A);await A.evaluate(s=>{maSetStatus(13,s,0);window.__dl.length=0;},s2);await w(300);
 // since 1.2.197 the page is loaded anew after that: what the app asked is read before
 const q=await A.evaluate(()=>{window.__vorher=1;confirmLogout();return window.__dl.join('|');});await A.waitForFunction(()=>!window.__vorher&&typeof CU!=='undefined',null,{timeout:9000}).catch(()=>{});await w(300);
 ok(/1 Eintrag ist noch nicht gesendet/.test(q)&&await store(A)==='','Abmelden mit Ungesendetem: die App fragt, danach liegt nichts mehr auf dem Gerät');
 ok(!A.errs.length&&!B.errs.length,'keine Fehler '+[...A.errs,...B.errs].join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
