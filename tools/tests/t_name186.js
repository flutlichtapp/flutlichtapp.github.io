// Spieler anlegen und berichtigen: Ein geänderter Name gilt auch in Kadern,
// Spielberichten, Wahlen und früheren Saisons; „Rückgängig“ nimmt genau diese Änderung
// zurück; niemand steht doppelt im Kader. Bis 1.2.185 fiel ein umbenannter Spieler aus
// dem veröffentlichten Kader und verlor Startelf und Minuten.
// node tools/tests/t_name186.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const PC={width:1280,height:860},PH={width:393,height:851};
(async()=>{const b=await chromium.launch();
 for(const vp of [PC,PH]){const ph=vp===PH,tag=ph?'Handy':'PC';const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.clock.resume();await p.waitForTimeout(400);await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(()=>{const D=cd(),ss=D.sessions,N=i=>D.players[i].name;const ms=ss.map((s,i)=>s.type==='match'?i:-1).filter(i=>i>=0);window.__m=ms;
   const st=[0,1,2,3,4,5,6,8,9,10,11].map(N);
   ss[ms[0]].rep={f:2,a:1,st:st.slice(),sub:[{i:N(7),o:N(2),m:60}],t:1,by:'Ole'};ss[ms[0]].subIn=[N(7)];ss[ms[0]].mvpWin=[N(2)];
   ss[ms[1]].rep={f:0,a:0,st:st.map(n=>n===N(2)?N(12):n),sub:[{i:N(2),o:N(3),m:70}],t:1,by:'Ole'};ss[ms[1]].subIn=[N(2)];
   ss[ms[2]].rep={f:1,a:3,st:st.slice(),sub:[],off:{[N(2)]:30},why:{[N(2)]:'x'},ban:{[N(2)]:'2026-10-10'},t:1,by:'Ole'};
   const nx=ss.findIndex(s=>s.date==='So 08.11');window.__n=nx;ss[nx].squad={p:[0,1,2,3,4,5,6,8,9,10,11].map(N),out:[N(12)],meet:'11:45',where:'Kunstrasen',t:Date.now(),by:'Ole'};
   ss[ms[3]].squad={p:[0,1].map(N),out:[N(2)],meet:'',where:'',t:1};ss[ms[3]].mvp={c:{[N(2)]:3,[N(5)]:1}};
   G.db['U19__som']={'2026-10':{n:N(2),why:'',t:1,by:'Ole'},'2026-09':{n:N(5),why:'',t:1,by:'Ole'},'2025-10':{n:N(2),why:'',t:1,by:'Ole'}};
   const alt=JSON.parse(JSON.stringify(D));alt.players.reverse();G.seasonList=['2025/26','2026/27'];G.db['U19__2025/26']=alt;alt.sessions=alt.sessions.slice(0,3);alt.players.forEach(q=>{q.s=[1,1,1];});
   D.players[13].gone='2026-10-01';D.players[7].phone='';render();});await p.waitForTimeout(200);
  const st=()=>p.evaluate(()=>{const D=cd(),q=D.players[2],s=D.sessions,m=window.__m;const t=document.createElement('div');t.innerHTML=_statsPlayerTable(D,{noHead:true});const h=[...t.querySelectorAll('th')].map(x=>x.textContent.trim());const r=[...t.querySelectorAll('tbody tr')].find(x=>x.querySelector('td')&&x.children[1].textContent.startsWith('Tom'));const col=n=>r.children[h.findIndex(x=>x.startsWith(n))].textContent.trim();
   const pv=_pvBuildSync('U19','2026/27').people.find(x=>x.pi===2);return {start:col('Startelf'),ein:col('Eingew'),min:col('Min'),squad:pv.obj.squad[window.__n].in,off:s[m[3]].squad.out.includes(q.name),mvp:s[m[0]].mvpWin.join(),votes:s[m[3]].mvp.c[q.name],som:_somWinsOf('U19',q.name).join(),ban:Object.keys(s[m[2]].rep.ban).join(),out:Object.keys(s[m[2]].rep.off).join(),alt:G.db['U19__2025/26'].players.filter(x=>x.name===q.name).length,occ:findPlayerOccurrences(q.name,q.birthdate).length};});
  const edit=async(pi,o)=>{await p.evaluate(pi=>{document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id));window.__dl=[];openPlayerStats(pi);},pi);await p.waitForTimeout(250);await p.locator('#ps-edit-toggle').click();await p.waitForTimeout(150);for(const [k,v] of Object.entries(o))await p.fill('#pe-'+k,v);const n0=await p.evaluate(()=>[undoStack.length,(G.auditLog||[]).length]);await p.locator('#ps-edit-toggle').click();await p.waitForTimeout(250);return p.evaluate(n0=>({u:undoStack.length-n0[0],a:(G.auditLog||[]).slice(n0[1]).map(e=>e.action+' | '+e.target+' | '+e.details).join(' ; '),dl:window.__dl.join(' ; ')}),n0);};
  // ── A: a corrected name ──
  const s0=await st();const e1=await edit(2,{name:'Tom Berger',phone:'0170 1234567'});const s1=await st();const nm=await p.evaluate(()=>[cd().players[2].name,cd().players[2].phone,document.getElementById('ps-name').textContent,/Tom Berg"/.test(JSON.stringify(G.db))].join('|'));
  ok(s0.start==='2/3'&&s0.min!=='–'&&s0.squad&&nm==='Tom Berger|0170 1234567|Tom Berger|false'&&J({...s1,mvp:0,ban:0,out:0})===J({...s0,mvp:0,ban:0,out:0})&&s1.mvp==='Tom Berger'&&s1.ban==='Tom Berger'&&s1.out==='Tom Berger',tag+': berichtigter Name – Startelf, Minuten, Kader, Wahl und Spieler des Monats bleiben seine ('+J(s1)+')');
  ok(s1.alt===1&&s1.occ===2&&s1.som==='2025-10,2026-10','… auch in der früheren Saison');
  ok(e1.u===1&&/^Spielerdaten geändert \| Tom Berg \| jetzt „Tom Berger“ · Name, Telefon$/.test(e1.a),'… ein Schritt, eine Zeile im Verlauf ('+e1.a+')');
  await p.evaluate(()=>undo());await p.waitForTimeout(250);const s2=await st();ok(J(s2)===J(s0)&&await p.evaluate(()=>cd().players[2].name==='Tom Berg'&&!cd().players[2].phone),'… „Rückgängig“: alles wie vorher');
  // ── B: only this change goes back ──
  await p.evaluate(()=>{maSetStatus(5,1,0);});await edit(7,{phone:'0171 7654321'});await p.evaluate(()=>undo());await p.waitForTimeout(200);ok(await p.evaluate(()=>cd().players[5].s[1]===0&&!cd().players[7].phone),'Telefon geändert und zurück: der Schritt davor bleibt');
  const e2=await edit(7,{});ok(e2.u===0&&e2.a==='','… nichts geändert: kein Schritt, keine Zeile');
  // ── C: nobody twice ──
  const e3=await edit(2,{name:'ali kaya',shortname:'Tommy'});ok(/schon jemanden mit dem Namen/.test(e3.dl)&&await p.evaluate(()=>cd().players[2].name==='Tom Berg'&&cd().players[2].shortname==='Tommy'),'ein Name, den es schon gibt: bleibt, wie er war; das andere ist gespeichert');
  await p.evaluate(()=>{document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id));});
  const add=async o=>{await p.evaluate(()=>{window.__dl=[];if(!document.getElementById('moAddPlayer').classList.contains('open')){initAddPos();openM('moAddPlayer');}});await p.waitForTimeout(150);for(const [k,v] of Object.entries(o))await p.fill('#'+k,v);await p.locator('#moAddPlayer button[onclick^="addPlayer"]').click();await p.waitForTimeout(200);return p.evaluate(()=>({n:cd().players.length,dl:window.__dl.join(' ; '),o:document.getElementById('moAddPlayer').classList.contains('open')}));};
  const n0=await p.evaluate(()=>cd().players.length);const a1=await add({newName:'Ali Kaya'}),a2=await add({newName:'elias roth'});ok(a1.n===n0&&/schon jemanden/.test(a1.dl)&&a1.o&&a2.n===n0&&/nicht mehr dabei/.test(a2.dl),'neu anlegen: doppelt geht nicht, ein Ehemaliger soll zurückgeholt werden ('+a2.dl.slice(0,60)+' …)');
  await p.evaluate(()=>{_addPhoto='data:image/png;base64,iVBORw0KGgo=';});const a3=await add({newName:'Leo Neu',newNr:'33',newBirthdate:'2008-05-06',newPhone:'0172 1'});const L=await p.evaluate(()=>{const q=cd().players[cd().players.length-1];return {n:q.name,nr:q.nr,f:!!q.photo,b:q.birthdate,s:q.s.length===cd().sessions.length,m:cd().sessions.map((x,i)=>sessTookPlace(x,'2026/27')?null:q.s[i]).filter(v=>v!=null).every(v=>v===4),j:q.joinDate};});
  ok(a3.n===n0+1&&!a3.o&&J(L)===J({n:'Leo Neu',nr:33,f:true,b:'2008-05-06',s:true,m:true,j:'2026-11-07'}),'… ein neuer Spieler: mit allen Angaben, ab heute dabei, für alles Kommende angemeldet ('+J(L)+')');
  const a4=await add({newName:'Kim Zwei'});ok(a4.n===n0+2&&await p.evaluate(()=>{const q=cd().players[cd().players.length-1];return !q.photo&&!q.phone&&q.nr===cd().players.length;}),'… der nächste fängt leer an');
  ok(!errs.length,tag+': keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
