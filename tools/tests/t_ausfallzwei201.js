// Fällt aus, zwei Trainer zugleich (1.2.201), mit der echten Firebase-Bibliothek: Einer sagt ab, während der andere das
// Fenster des Termins offen hat oder gerade etwas einträgt; der andere holt zurück; ohne Netz geht es nicht; beide
// zugleich ergibt einen Eintrag, nicht zwei.
// node tools/tests/t_ausfallzwei201.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const {Server,device}=require('./realfb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify,w=ms=>new Promise(r=>setTimeout(r,ms));
const upTo=async(f,ms)=>{const e=Date.now()+(ms||12000);for(;;){let r=false;try{r=await f();}catch(x){}if(r)return true;if(Date.now()>e)return false;await w(100);}};
(async()=>{const b=await chromium.launch();const S=new Server();
 const A=await device(b,S,'A',{first:true,phone:true}),B=await device(b,S,'B',{who:'Kai B.'});
 for(const p of [A,B])await p.evaluate(()=>{window.__dl=[];window.alert=m=>window.__dl.push(String(m));window.confirm=()=>true;window.open=()=>null;confirmDestructive=async()=>true;
  window.at=d=>cd().sessions.findIndex(s=>s.date===d);window.row=d=>{const i=at(d);return i<0?'':cd().players.map(q=>q.s[i]).join('');};
  window.off=(d,why)=>{offOpen(at(d));const x=[...document.querySelectorAll('#offWhy button')].find(y=>y.textContent===why);if(x)x.click();offGo();const m=document.getElementById('moSqWa');if(m&&m.classList.contains('open'))closeM('moSqWa');};
  window.back=()=>{offBack(getCalEvents().find(e=>e.x).id);offGo();const m=document.getElementById('moSqWa');if(m&&m.classList.contains('open'))closeM('moSqWa');};
  window.cx=()=>_offList().map(c=>[c.date,c.n,c.why].join(' ')).join(' | ');});
 const srv=f=>A.evaluate(([raw,f])=>{const keep=G;G=_padPlayerArrays(sanitizeG(fbDecode(raw)));try{return (0,eval)('('+f+')')();}finally{G=keep;}},[S.get('fcf_data'),f.toString()]);
 const all=async(f,ms)=>await upTo(async()=>await A.evaluate(f)&&await B.evaluate(f)&&await srv(f),ms);
 const days=await A.evaluate(()=>cd().sessions.filter(s=>s.type==='training'&&!sessTookPlace(s,UI.currentSeason)).slice(0,4).map(s=>s.date));const [d1,d2,d3]=days;
 const r1=await A.evaluate(d=>row(d),d1),n0=await A.evaluate(()=>cd().sessions.length);
 // ── one has the window open, the other calls it off ──
 await B.evaluate(d=>openSessFromMain(at(d)),d1);await w(500);await A.evaluate(d=>off(d,'Platz gesperrt'),d1);
 ok(await all(()=>/Platz gesperrt/.test(cx())),d1+': einer sagt ab, beide und der Server wissen es: '+await B.evaluate(()=>cx()));
 ok(await B.evaluate(d=>at(d)<0&&!document.getElementById('moSession2').classList.contains('open'),d1)&&await srv(()=>G.trash.length)===1,'… das offene Fenster beim anderen ist zu, die Kopie liegt im Papierkorb');
 ok(await B.evaluate(()=>{const n=G.db.U19__news;return !!n&&/fällt aus$/.test(n.title)&&!!n.u&&n.by!=='Kai B.';}),'… und die Mitteilung steht auch bei ihm');
 // ── the other brings it back, while the first enters something else ──
 await w(1200);await Promise.all([B.evaluate(()=>back()),A.evaluate(d=>{const D=cd();maSetStatus(4,at(d),2);},d2)]);
 ok(await all(()=>cx()==='')&&await upTo(async()=>await A.evaluate(d=>row(d),d1)===r1),'der andere holt den Termin zurück: überall wieder da, mit allen Antworten');
 ok(await upTo(async()=>await srv(()=>cd().sessions.length)===n0&&await B.evaluate(d=>cd().players[4].s[at(d)],d2)===2)&&await srv(()=>G.trash.length)===0,'… was der erste gleichzeitig eingetragen hat, gilt auch; nichts doppelt');
 // ── without a line ──
 await w(1200);S.net('A',false);await A.context().setOffline(true);await w(300);await A.evaluate(d=>{window.__dl=[];off(d,'Wetter');},d3);
 ok(await A.evaluate(d=>at(d)>=0&&!getCalEvents().length&&/Absagen geht nur mit Verbindung/.test(window.__dl.join()),d3),'ohne Netz: nichts passiert, und es steht da, warum');await A.evaluate(()=>closeM('moOff'));S.net('A',true);await A.context().setOffline(false);await w(2500);
 // ── both at the same moment ──
 await Promise.all([A.evaluate(d=>off(d,'Wetter'),d3),B.evaluate(d=>off(d,'Platz gesperrt'),d3)]);
 ok(await all(()=>_offList().length===1)&&await upTo(async()=>await A.evaluate(d=>at(d)<0,d3)&&await B.evaluate(d=>at(d)<0,d3)),'beide sagen zugleich ab: ein Eintrag ('+await A.evaluate(()=>cx())+')');
 await w(1500);await A.evaluate(()=>back());ok(await all(()=>!getCalEvents().length)&&await upTo(async()=>await srv(()=>cd().sessions.length)===n0)&&await B.evaluate(d=>cd().sessions.filter(s=>s.date===d).length,d3)===1,'… zurückgeholt: einmal da');
 ok(!A.errs.length&&!B.errs.length,'keine Fehler '+A.errs.concat(B.errs).join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message.slice(0,500));process.exit(1);});
