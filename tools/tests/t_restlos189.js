// Ohne Internet eingetragen, der ganze Rest (1.2.189), mit der echten Firebase-Bibliothek: Notizen zum
// Gegner, Spieler des Monats, Thema der Woche, Einstellungen der Mannschaft, Video, Nachricht, Trainer-
// profil, gelöschte Aufstellung. Bis 1.2.188 war das nach dem Schließen der App weg, und nach einem
// Start ohne Netz sogar bei offener App. Dazu: ein Termin auf einen anderen Tag, eine neue Saison und
// der Papierkorb nur mit Verbindung; in der Demo führt kein Link mehr hinaus.
// node tools/tests/t_restlos189.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const {Server,device,again,closed}=require('./realfb.js');const http=require('http'),fs=require('fs');const {HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const T='fcf_data/db/U19__',DB=T+'2026__SL__27/',w=ms=>new Promise(r=>setTimeout(r,ms));
const upTo=async(f,ms)=>{const e=Date.now()+(ms||9000);for(;;){let r=false;try{r=await f();}catch(x){}if(r)return true;if(Date.now()>e)return false;await w(100);}};
const off=async(S,p)=>{S.net(p.name,false);await p.context().setOffline(true);await w(250);},on=async(S,p)=>{S.net(p.name,true);await p.context().setOffline(false);};
const n=p=>p.evaluate(()=>{_uqLook();return _uqCount();}),txt=x=>JSON.stringify(x||'');
const alerts=p=>p.evaluate(()=>window.__dl.splice(0).join('|'));
(async()=>{const b=await chromium.launch();const S=new Server();
 let A=await device(b,S,'A',{first:true,phone:true});const B=await device(b,S,'B',{who:'Kai B.'});
 const si=(p,d)=>p.evaluate(d=>cd().sessions.findIndex(s=>s.date===d),d);
 const opp=(p,i,f)=>p.evaluate(([i,f])=>{oppOpen(i);Object.keys(f).forEach(k=>{document.getElementById('opp-'+k).value=f[k];});oppSave();},[i,f]);
 // with a connection: something is there already, from both
 const m=await si(A,'So 08.11'),lbl=await A.evaluate(i=>cd().sessions[i].label,m),key=await A.evaluate(l=>_oppKey(l),lbl);
 await opp(A,m,{wie:'4-4-2, tief'});await A.evaluate(()=>{snap();G.trainers=[{id:'t1',name:'Admin',teams:['U19']},{id:'t2',name:'Kai B.',teams:['U19']}];saveG();});
 await A.evaluate(i=>{snap();G.matchLineups[_mlKey('U19','2026/27',i)]={formation:'4-3-3',slots:{gk:0},subs:[5],sessDate:cd().sessions[i].date,savedAt:1};saveG();},m);
 ok(await upTo(async()=>/tief/.test(txt(S.get(T+'gegner')))&&!!S.get('fcf_data/matchLineups')&&await B.evaluate(()=>(G.trainers||[]).length===2)),'Ausgangslage am Server');await w(2200);
 // ── no network: one of each kind, entered the way the app does it ──
 await off(S,A);
 await opp(A,m,{wie:'4-4-2, tief',acht:'Standards über links'});
 await A.evaluate(()=>{somOpen('2026-10');document.querySelector('#som-b input[name="som-p"]').checked=true;document.getElementById('som-why').value='Immer da';somSave();});
 await A.evaluate(()=>{_wtApply(20261116,'Tiefe');absSet('h',12);});
 await A.evaluate(()=>{vdOpen();document.getElementById('vdT').value='Pressing';document.getElementById('vdU').value='https://example.org/p';vdSave();});
 await A.evaluate(()=>{snap();G.db['U19__news']={t:Date.now(),title:'Platz gesperrt',body:'Wir laufen',by:'Admin'};saveG();});
 await A.evaluate(()=>{snap();G.trainers[0].phone='0231 555';saveG();});
 await A.evaluate(i=>{snap();delete G.matchLineups[_mlKey('U19','2026/27',i)];saveG();},m);
 await w(1900);const n1=await n(A);
 ok(n1===8,'ohne Netz: acht Einträge liegen auf dem Gerät ('+n1+')');
 const L=await A.evaluate(()=>Object.values(_uqE).filter(e=>!e.fol).map(e=>_uqTxt(e).join(' · ')));
 ok(['Notizen zum Gegner · '+lbl,'Spieler des Monats · Oktober 2026','Thema der Woche · KW 47','Absagen · Einstellung','Video · Pressing','Nachricht an die Mannschaft · Platz gesperrt','Admin · Trainerprofil','Aufstellung · So 08.11'].every(x=>L.includes(x)),'… jeder mit seinem Namen: '+L.join(', '));
 await closed(A);
 // meanwhile somebody else: another field about the same opponent, another month, another rule
 await opp(B,await si(B,'So 08.11'),{wie:'4-4-2, tief',platz:'Kunstrasen, eng'});
 await B.evaluate(()=>{somOpen('2026-09');document.querySelector('#som-b input[name="som-p"]').checked=true;somSave();_wtApply(20261123,'Breite');});await w(1500);
 S.net('A',true);await A.context().setOffline(false);A=await again(S,A);
 const g=()=>((S.get(T+'gegner')||{}).o||{})[key]||{};
 ok(await upTo(()=>g().acht==='Standards über links')&&g().platz==='Kunstrasen, eng'&&g().wie==='4-4-2, tief','App geschlossen, wieder Empfang: Notiz zum Gegner ist da, die des anderen auch');
 const som=S.get(T+'som')||{};ok((som['2026-10']||{}).why==='Immer da'&&!!som['2026-09'],'… Spieler des Monats: beide Monate');
 const wk=S.get(DB+'wk')||{};ok(wk.w20261116==='Tiefe'&&wk.w20261123==='Breite','… Thema der Woche: beide Wochen');
 ok(((S.get(T+'rules')||{}).abs||{}).h===12,'… die Absagefrist der Mannschaft');
 ok(/Pressing/.test(txt(S.get(T+'vids')))&&(S.get(T+'news')||{}).title==='Platz gesperrt','… Video und Nachricht an die Mannschaft');
 ok(/0231 555/.test(txt(S.get('fcf_data/trainers'))),'… die Telefonnummer im Trainerprofil');
 ok(!/4-3-3/.test(txt(S.get('fcf_data/matchLineups'))),'… die gelöschte Aufstellung bleibt gelöscht');
 ok(await upTo(async()=>await n(A)===0)&&await A.evaluate(()=>_uqAsk().length)===0,'… nichts bleibt liegen, keine Frage');
 // ── both the same field ──
 await w(1500);await off(S,A);await opp(A,m,{wie:'Dreierkette',acht:'Standards über links',platz:'Kunstrasen, eng'});await w(1900);await closed(A);
 await opp(B,await si(B,'So 08.11'),{wie:'4-2-3-1 und sehr hoch',acht:'Standards über links',platz:'Kunstrasen, eng'});await w(1500);
 S.net('A',true);await A.context().setOffline(false);A=await again(S,A);
 ok(await upTo(async()=>await A.evaluate(()=>document.getElementById('moUq').classList.contains('open')),12000),'beide dasselbe Feld: die App fragt');
 const q=(await A.evaluate(()=>document.getElementById('uq-body').innerText)).replace(/\s+/g,' ');
 ok(new RegExp('Notizen zum Gegner '+lbl+' Deins Dreierkette Inzwischen 4-2-3-1 und sehr hoch').test(q)&&await A.evaluate(()=>document.querySelectorAll('#uq-body .uq-r').length)===1,'… einmal, mit beiden Texten: '+q);
 await A.evaluate(()=>{uqSet(0,true);uqSave();});ok(await upTo(()=>g().wie==='Dreierkette'&&g().by==='Admin'),'… „Deins“ gilt dann überall');
 // ── started without a network, the app stays open ──
 await w(1500);await off(S,A);A=await again(S,A);await A.evaluate(()=>{_userActAt=Date.now();_wtApply(20261130,'Tiefe');absSet('h',6);});await w(300);
 for(let i=0;i<40;i++)await A.clock.runFor(12000);
 await on(S,A);ok(await upTo(()=>(S.get(DB+'wk')||{}).w20261130==='Tiefe'&&((S.get(T+'rules')||{}).abs||{}).h===6,15000),'ohne Netz gestartet, acht Minuten später Empfang: Wochenthema und Absagefrist sind nicht weg');
 // ── a note typed letter by letter, and the reminder for the group ──
 await w(1500);await off(S,A);const nt=await si(A,'Di 10.11');
 await A.evaluate(()=>{window.__el={};});for(const t of ['P','Pl','Platz','Platz nass'])await A.evaluate(([i,t])=>updSessNote(i,t,window.__el),[nt,t]);
 await A.evaluate(()=>{snap();insertSorted(cd(),{date:'Di 10.11',month:moFromDisp('Di 10.11'),type:'training',focus:'Regeneration',time:'10:00',duration:45,comments:[]});saveG();});
 await A.evaluate(i=>{_openWhatsAppGroupCompose=()=>{};rpeRemindGroup(i);},await si(A,'Fr 06.11'));await w(1900);await closed(A);S.net('A',true);await A.context().setOffline(false);A=await again(S,A);
 const ss=i=>S.get(DB+'sessions/v/'+i)||{},fr=await si(A,'Fr 06.11');
 ok(await upTo(()=>ss(nt).note==='Platz nass'),'eine getippte Notiz kommt ganz an, nicht nur ihr erster Buchstabe („'+ss(nt).note+'“)');
 ok(!!(ss(fr).rpeGrp||{}).t,'… und dass die Gruppe schon erinnert ist');
 ok(ss(nt+1).date==='Di 10.11'&&ss(nt+1).focus==='Regeneration'&&ss(nt).time==='18:30','… ein zweites Training am selben Tag ist ein eigener Termin (er ging verloren, weil an dem Tag schon eines war)');
 // ── every trainer his own line-up; meanwhile a player is deleted, all numbers behind him shift ──
 await w(1500);await off(S,A);const mm=await si(A,'So 15.11');
 await A.evaluate(i=>{snap();G.matchLineups[_mlKey('U19','2026/27',i)]={sessDate:cd().sessions[i].date,vars:{admin:{formation:'4-4-2',slots:{gk:0,lm:3},subs:[5],guests:[6],by:'Admin',t:1}}};saveG();},mm);await w(1900);await closed(A);
 await B.evaluate(i=>{snap();G.matchLineups[_mlKey('U19','2026/27',i)]={sessDate:cd().sessions[i].date,vars:{kai:{formation:'3-5-2',slots:{gk:0,st:4},subs:[2],by:'Kai B.',t:1}}};saveG();},mm);await w(1200);
 const nm=await B.evaluate(async()=>{const n=[0,1,3,5,6].map(i=>cd().players[i].name);confirmDestructive=async()=>true;await delPlayer(1);return n;});await w(1500);
 S.net('A',true);await A.context().setOffline(false);A=await again(S,A);
 const lv=()=>A.evaluate(i=>{const l=G.matchLineups[_mlKey('U19','2026/27',i)],P=cd().players,f=v=>v&&{s:Object.values(v.slots||{}).map(x=>P[x].name),b:(v.subs||[]).map(x=>P[x].name),g:(v.guests||[]).map(x=>P[x].name)};return l&&{a:f((l.vars||{}).admin),j:f((l.vars||{}).kai)};},mm);
 ok(await upTo(async()=>{const l=await lv();return !!(l&&l.a&&l.j);})&&await A.evaluate(()=>_uqAsk().length)===0,'beide Trainer haben ihre eigene Aufstellung, keine Frage');
 const l1=await lv();ok(JSON.stringify(l1.a)===JSON.stringify({s:[nm[0],nm[2]],b:[nm[3]],g:[nm[4]]}),'… mit den richtigen Spielern, obwohl davor einer gelöscht wurde ('+JSON.stringify(l1.a)+')');
 // ── a name corrected without a network: he stays where he was put ──
 await w(1500);await off(S,A);const ix=await A.evaluate(n=>cd().players.findIndex(p=>p.name===n),nm[2]);
 await A.evaluate(i=>{snap();cd().players[i].name='Neu Geschrieben';saveG();},ix);await w(1900);await closed(A);S.net('A',true);await A.context().setOffline(false);A=await again(S,A);
 ok(await upTo(async()=>{const l=await lv();return !!l&&l.a.s[1]==='Neu Geschrieben';})&&(await A.evaluate(()=>cd().players.length))===await B.evaluate(()=>cd().players.length),'ein Name, ohne Netz berichtigt: er steht weiter in der Aufstellung ('+JSON.stringify((await lv()).a.s)+')');
 const ren=await A.evaluate(i=>{const k='U19__2026/27',C=x=>JSON.parse(JSON.stringify(x)),g0=C(G),out=[];
   for(const link of [true,false]){const b=C(g0);b.db[k].players.forEach((p,j)=>{if(link)p.confirmToken=p.confirmToken||'tok'+j;else delete p.confirmToken;});
    const a=C(b);a.db[k].players[i].name='Noch Mal Anders';const L=[],keep=G;_uqDiff(b,a,e=>L.push(C(e)));G=b;L.sort((x,y)=>_uqRank(x)-_uqRank(y)).forEach(e=>{const c=_uqAt_(e);if(c)c.put(e.n);});
    out.push([L.length,JSON.stringify(G.matchLineups)===JSON.stringify(a.matchLineups),G.db[k].players.length===a.db[k].players.length,G.db[k].players[i].name]);G=keep;}
   return JSON.stringify(out);},ix);
 ok(ren===JSON.stringify([[1,true,true,'Noch Mal Anders'],[1,true,true,'Noch Mal Anders']]),'… ein einziger Eintrag, auch bei einem Spieler, der noch keinen Link hat ('+ren+')');
 // ── only with a connection ──
 await w(1500);await off(S,A);await alerts(A);
 const tr=await si(A,'Fr 13.11');await A.evaluate(i=>{openSessStats(i);updSessDate(i,'2026-11-12');},tr);
 const a1=await alerts(A);ok(/Gerade keine Verbindung[\s\S]*Löschen und Verschieben geht nur mit Verbindung/.test(a1)&&await si(A,'Fr 13.11')===tr,'ohne Netz: ein Termin auf einen anderen Tag – die App sagt, dass das nur mit Verbindung geht');
 await A.evaluate(()=>{const s=document.getElementById('newSeasonSel');if(s&&![...s.options].some(o=>o.value==='2027/28'))s.add(new Option('2027/28','2027/28'));if(s)s.value='2027/28';addSeason();});
 const a2=await alerts(A);ok(/Eine neue Saison geht nur mit Verbindung/.test(a2)&&!await A.evaluate(()=>G.seasonList.includes('2027/28')),'… eine neue Saison auch');
 await A.evaluate(()=>{pickPlayerPhoto(()=>{});});ok(/Ein Foto geht nur mit Verbindung/.test(await alerts(A)),'… und ein Foto');
 await on(S,A);await w(1500);
 // ── with a connection it moves with everything it has, and comes back the same way after a restart ──
 await A.evaluate(i=>{maSetStatus(2,i,2);},tr);await w(1500);
 ok(await upTo(async()=>{await A.evaluate(()=>{const i=cd().sessions.findIndex(s=>s.date==='Fr 13.11');if(i>=0)updSessDate(i,'2026-11-12');});return await si(A,'Do 12.11')>=0;},9000)&&await A.evaluate(()=>{const i=cd().sessions.findIndex(s=>s.date==='Do 12.11');return cd().players[2].s[i]===2;}),'mit Netz: der Termin geht auf den anderen Tag, die Entschuldigung mit');
 const way=await A.evaluate(()=>{const D=cd(),i=D.sessions.findIndex(s=>s.date==='So 15.11'),b=JSON.stringify(G),keep=G;_sessMoveTo(D,i,'Mi 11.11');const a=JSON.stringify(G),L=[];_uqDiff(JSON.parse(b),JSON.parse(a),e=>L.push(e));
   G=JSON.parse(b);L.sort((x,y)=>_uqRank(x)-_uqRank(y)).forEach(e=>{const c=_uqAt_(e);if(c)c.put(e.n);});const ord=cd().sessions.map(s=>dispToSortKey(s.date)),r={same:JSON.stringify(cd().sessions.map(s=>s.date+s.time))===JSON.stringify(JSON.parse(a).db['U19__2026/27'].sessions.map(s=>s.date+s.time)),sorted:ord.every((x,j)=>!j||ord[j-1]<=x),n:L.length};G=keep;G=JSON.parse(b);return r;});
 ok(way.same&&way.sorted,'… als Eintrag vom Gerät landet er an der richtigen Stelle der Liste ('+way.n+' Einträge)');
 ok(!A.errs.length&&!B.errs.length,'keine Fehler '+[...A.errs,...B.errs].join(' | '));
 // ── the demo ──
 {const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(fs.readFileSync(HTML));}).listen(0);const c=await b.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true});await c.route(/^https?:/,r=>/localhost/.test(r.request().url())?r.continue():r.abort());const p=await c.newPage();
  await p.goto('http://localhost:'+srv.address().port+'/?demo=1&p=d0505050505050505050');await p.waitForTimeout(1800);
  ok(/Deine Woche|alle Termine/.test(await p.evaluate(()=>document.body.innerText))&&!/Anderen Spieler wählen/.test(await p.evaluate(()=>document.body.innerText)),'Demo, Spieler: kein „Anderen Spieler wählen“ (der Link führte aus der Demo hinaus)');srv.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
