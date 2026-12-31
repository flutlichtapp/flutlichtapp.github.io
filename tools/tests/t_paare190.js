// Eigene Einträge, auf einen anderen Stand gelegt (1.2.187–1.2.190), ohne Netz und ohne Bibliothek, direkt an den
// Funktionen: 1. Was ohne Internet eingetragen ist, ergibt später genau das Eingetragene – auch da, wo Spieler
// unter ihrer Nummer (Aufstellung, Saisonplan, Kalender) oder mit Namen (Kader, Bericht, Wahl) stehen; auf dem
// Weg vom Gerät (_uqApply) und beim Zusammenführen (_fbTake/_fbPut), mit und ohne persönlichen Link.
// 2. Zwei Trainer ändern zugleich etwas: beides gilt, am richtigen Spieler und Termin.
// node tools/tests/t_paare190.js [index.html]
const {chromium}=require('playwright');const {open}=require('./winter.js');const INV=require('./zufall/regeln.js');
let fails=0;const say=L=>L.forEach(x=>{const good=/^ok/.test(x);console.log((good?'ok   ':'FAIL ')+x.replace(/^(ok|FAIL) +/,''));if(!good)fails++;});
(async()=>{const b=await chromium.launch();const p=await open(b,'2027-01-08T17:00:00+01:00',{w:1366,h:768});await p.evaluate(INV);
 const r1=await p.evaluate(()=>{const out=[],J=JSON.stringify,C=x=>JSON.parse(J(x)),k='U19__2026/27',S='2026/27';_uqOn=()=>true;saveG=()=>{};logAudit=()=>{};
  _ayApplyAll();const D0=G.db[k];
  // a tournament (1.2.192): two games, in the second one player 5 has scored
  insertSorted(D0,{date:'So 03.01',month:moFromDisp('So 03.01'),type:'match',mk:'tur',homeAway:'away',label:'Hallencup Lindenau',time:'10:00',duration:240,comments:[],tur:{g:[{k:1,o:'Erster',f:1,a:0},{k:2,o:'Zweiter',f:2,a:2,sc:[D0.players[5].name,D0.players[3].name]}],t:1,by:'Ole'}});
  const ms=D0.sessions.map((s,i)=>s.type==='match'&&s.mk!=='tur'?i:-1).filter(i=>i>=0),fut=ms.filter(i=>_rpeStartMs(D0.sessions[i])>Date.now()),past=ms.filter(i=>!fut.includes(i)),nm=i=>D0.players[i].name;
  G.matchLineups={};[...past.slice(-2),...fut.slice(0,2)].forEach((i,n)=>{G.matchLineups[_mlKey('U19',S,i)]={sessDate:D0.sessions[i].date,formation:'4-4-2',slots:{tw:0,iv1:3+n,iv2:5,zm1:9},subs:[11,12],guests:[13],vars:{Ole:{formation:'4-3-3',slots:{tw:0,iv1:5},subs:[7],by:'Ole',t:1}}};});
  D0.sessions[fut[0]].squad={p:[0,3,5,9,11,12].map(nm),out:[nm(7)],t:1,by:'Ole'};D0.sessions[past[past.length-1]].mvp={c:{[nm(5)]:4,[nm(3)]:2},n:6};D0.sessions[past[past.length-1]].mvpWin=[nm(5)];
  G.db['U19__som']={'2026-11':{n:nm(5),why:'immer da',t:1,by:'Ole'}};G.seasonLineups=[{id:'sp1',teamSeason:k,name:'Plan',slots:{a:[5,9],b:[3]}}];G.slpConfirmations={[k]:{confirmed:{5:true,9:true}}};G.calEvents={[k]:[{id:'c1',date:'Mi 13.01',name:'Essen',players:[3,5,9]}]};
  G=_padPlayerArrays(sanitizeG(C(G)));const G0=C(G);
  const ops={
   'Name berichtigt (überall)':D=>_plRename(D.players[5].name,D.players[5].birthdate||'','Anders Geschrieben'),
   'Geburtsdatum berichtigt':D=>{D.players[5].birthdate='2008-01-02';},
   'zwei Namen berichtigt':D=>{_plRename(D.players[5].name,D.players[5].birthdate||'','Anders Eins');_plRename(D.players[9].name,D.players[9].birthdate||'','Anders Zwei');},
   'Name berichtigt und umgestellt':D=>{_plRename(D.players[5].name,D.players[5].birthdate||'','Anders Geschrieben');const l=G.matchLineups[_mlKey('U19',S,fut[0])];l.slots.zm1=5;l.slots.iv2=9;l.subs=[5,12];},
   'neuer Spieler, gleich aufgestellt und im Plan':D=>{D.players.push({name:'Ganz Neu',nr:60,pos:'ST',birthdate:'2008-08-08',s:D.sessions.map(()=>3)});const n=D.players.length-1;G.matchLineups[_mlKey('U19',S,fut[0])].slots.st=n;G.seasonLineups[0].slots.a.push(n);G.calEvents[k][0].players.push(n);G.slpConfirmations[k].confirmed[n]=true;},
   'neuer Spieler, danach umbenannt':D=>{D.players.push({name:'Ganz Neu',nr:60,pos:'ST',s:D.sessions.map(()=>3)});__step();D.players[D.players.length-1].name='Doch Anders';G.matchLineups[_mlKey('U19',S,fut[0])].slots.st=D.players.length-1;},
   'neuer Termin davor, Name berichtigt, Haken':D=>{insertSorted(D,{date:'Mi 13.01',month:'Januar',type:'training',focus:'x',time:'10:00',duration:60,comments:[]});_plRename(D.players[5].name,D.players[5].birthdate||'','Anders Geschrieben');D.players[5].s[D.sessions.findIndex(s=>s.date==='Mi 13.01')]=2;},
   'Kader neu festgelegt':D=>{D.sessions[fut[0]].squad={p:[0,1,2].map(i=>D.players[i].name),out:[],t:2,by:'Kai'};},
   'Bericht: Tore und Wechsel':D=>{const s=D.sessions[past[past.length-1]];s.rep=Object.assign({},s.rep,{f:4,sub:[...((s.rep||{}).sub||[]),{m:80,i:D.players[7].name,o:D.players[3].name}]});D.players[7].goals[past[past.length-1]]=2;},
   'Turnier: noch ein Spiel, eines berichtigt, der Platz':D=>{const t=D.sessions.find(s=>s.mk==='tur').tur;t.g.push({k:3,o:'Dritter',f:0,a:1});t.g[0].f=4;t.g[0].sc=[D.players[9].name];t.pl=3;t.of=8;t.t=2;t.by='Kai';},
   'Turnier: Wechselpaare eingeteilt':D=>{const t=D.sessions.find(s=>s.mk==='tur').tur;t.wp={n:5,tw:[D.players[0].name],p1:[D.players[5].name,D.players[3].name],p2:['',D.players[9].name]};t.t=2;t.by='Kai';},
   'Turnier: Wechselpaare eingeteilt, dann ein Name berichtigt':D=>{const t=D.sessions.find(s=>s.mk==='tur').tur;t.wp={n:4,p1:[D.players[5].name,D.players[3].name]};__step();_plRename(D.players[5].name,D.players[5].birthdate||'','Anders Geschrieben');},
   'Plan der Saison geändert':D=>{G.seasonLineups[0].slots={a:[5],c:[9,3]};},
   'bestätigt und zurückgenommen':D=>{delete G.slpConfirmations[k].confirmed[5];G.slpConfirmations[k].confirmed[3]=true;},
   'Ende im Verein, Pause, Probetraining':D=>{D.players[5].leftDate='2027-01-07';D.players[7].pauses=[{f:'2027-01-08',t:'2027-01-20'}];D.players[9].joinDate='2026-10-01';}};
  window.__step=()=>{};
  for(const link of [true,false])for(const n of Object.keys(ops))for(const all of [false,true]){
   const Q=C(G0);if(!link)Q.db[k].players.forEach(p=>{delete p.confirmToken;});G=C(Q);_uqE={};_uqSt=[];let prev=J(G);window.__step=()=>{const a=J(G);_uqSt.push({b:prev,a,t:Date.now()-3000,q:1});prev=a;if(!all)_uqLook();};
   try{ops[n](cd());}catch(e){out.push('FEHLER '+n+': '+e.message);continue;}__step();const A=C(G);let L0=Object.keys(_uqE).length,mode;
   if(all){mode='zusammenführen';_fbBase=fbEncode(C(Q));_fbDebounce=null;const L=_fbTake();if(!L){out.push('FAIL '+n+' ('+mode+', '+(link?'mit':'ohne')+' Link): nicht zu fassen');continue;}L0=L.length;G=C(Q);_uqE={};_fbPut(L);}
   else{mode='Gerät';_uqLook();L0=Object.keys(_uqE).length;G=C(Q);_uqFirst=true;_uqApply();}
   _ayApplyAll();const G1=G;G=C(A);_ayApplyAll();const A2=G;G=G1;const ask=Object.values(_uqE).filter(e=>e.ask).length,skip=x=>{const y=C(x);delete y.auditLog;return y;},d=__first(__norm(skip(G)),__norm(skip(A2)),'');
   out.push((d||ask?'FAIL ':'ok   ')+n+' ('+mode+', '+(link?'mit':'ohne')+' Link, '+L0+' Einträge)'+(d?': '+d:'')+(ask?' Fragen '+ask:''));}
  return out;});
 say(r1);
 const q=await open(b,'2027-01-08T17:00:00+01:00',{w:1366,h:768});await q.evaluate(INV);
 const r2=await q.evaluate(()=>{const out=[];_uqOn=()=>true;const J=JSON.stringify,C=x=>JSON.parse(J(x));_ayApplyAll();
  insertSorted(cd(),{date:'So 03.01',month:moFromDisp('So 03.01'),type:'match',mk:'tur',homeAway:'away',label:'Hallencup Lindenau',time:'10:00',duration:240,comments:[],tur:{g:[{k:1,o:'Erster',f:1,a:0}],t:1,by:'Ole'}});
  G=_padPlayerArrays(sanitizeG(C(G)));const G0=C(G),T=D=>D.sessions.find(s=>s.mk==='tur').tur,og=D=>_turG(T(D)).map(x=>x.o+' '+x.f+':'+x.a).join(', ');
  const name=i=>G.db['U19__2026/27'].players[i].name;
  const t=(n,mine,theirs,want)=>{G=C(G0);delete G.db['U19__gegner'];delete G.db['U19__som'];try{theirs(G.db['U19__2026/27']);}catch(e){out.push('FEHLER ihre '+n+': '+e.message);}const data=fbDecode(C(fbEncode(G)));
   G=C(G0);delete G.db['U19__gegner'];delete G.db['U19__som'];_fbBase=fbEncode(C(G));_uqE={};try{mine(cd());_ayApplyAll();}catch(e){out.push('FEHLER meine '+n+': '+e.message);}
   const A=C(G);let L=null;try{L=_fbTake();}catch(e){out.push('FEHLER take '+n+': '+e.message);return;}
   if(!L){ // why
     const B=_padPlayerArrays(sanitizeG(fbDecode(C(_fbBase)))),mv=[true,true];let why='';if(mv[0]||mv[1]){const l=[];_uqDiff(B,A,e=>l.push(C(e)),true);G=B;_fbPut(C(l),true);const T=C(G);why=__first(__norm(T),__norm(A),'')+' — '+l.length+' Einträge';}
     out.push((mv[0]||mv[1]?'FAIL ':'ok   ')+n+': '+(mv[0]||mv[1]?'nicht zu fassen: '+why.slice(0,260):'Nummern gelten, wie bisher'));return;}
   G=sanitizeG(data);_fbPut(L);_ayApplyAll();let w='';try{w=want(cd());}catch(e){w='FEHLER '+e.message;}
   const iv=__inv();out.push((w===true&&!iv.length?'ok   ':'FAIL ')+n+(w===true?'':' → '+w)+(iv.length?' '+iv.join(' | ').slice(0,200):''));};
  const add=(D,n)=>D.players.push({nr:77,name:n,pos:'ST',birthdate:'2008-05-05',s:D.sessions.map(()=>3)}),has=(D,n)=>D.players.filter(q=>q.name===n).length===1,ev=(D,d,tm)=>insertSorted(D,{date:d,month:moFromDisp(d),type:'training',focus:'x',time:tm,duration:90,comments:[]}),si=(D,d,tm)=>D.sessions.findIndex(s=>s.date===d&&(!tm||s.time===tm)),pi=(D,n)=>D.players.findIndex(q=>q.name===n);
  const n5=name(5),n9=name(9),n2=name(2),n1=name(1),n6=name(6),n7=name(7),n8=name(8),wpS=o=>J(Object.keys(o).sort().map(z=>[z,o[z]]));
  G0.db['U19__2026/27'].sessions.find(s=>s.mk==='tur').tur.wp={n:4,p1:[n6,n7],p2:[n8,n1]};
  t('beide ein neuer Spieler',D=>add(D,'Mein Neuer'),D=>add(D,'Ihr Neuer'),D=>has(D,'Mein Neuer')&&has(D,'Ihr Neuer')||'fehlt');
  t('ich hake ab, sie fügen davor einen Termin ein',D=>{D.players[5].s[si(D,'Di 19.01')]=2;},D=>ev(D,'Mi 13.01','10:00'),D=>D.players[pi(D,n5)].s[si(D,'Di 19.01')]===2&&D.players[pi(D,n5)].s[si(D,'Mi 20.01')-1]!==9&&si(D,'Mi 13.01')>0||'falsch');
  t('ich füge einen Termin ein, sie schreiben eine Notiz dahinter',D=>ev(D,'Mi 13.01','10:00'),D=>{D.sessions[si(D,'Di 19.01')].comments=[{id:'q',text:'ihre'}];},D=>si(D,'Mi 13.01')>0&&D.sessions[si(D,'Di 19.01')].comments.length===1||'falsch');
  t('ich lösche einen Termin, sie haken dahinter ab',D=>{const i=si(D,'Di 12.01');D.sessions.splice(i,1);D.players.forEach(q=>_sessRemoveAt(q,i));shiftMatchLineupsIndices('U19',i,-1);},D=>{D.players[5].s[si(D,'Di 19.01')]=2;},D=>si(D,'Di 12.01')<0&&D.players[pi(D,n5)].s[si(D,'Di 19.01')]===2||'falsch');
  t('ich lösche einen Spieler, sie haken einen dahinter ab',D=>{D.players.splice(2,1);cleanPlayerFromLineups('U19',2);},D=>{D.players[9].s[si(D,'Di 19.01')]=2;},D=>pi(D,n2)<0&&D.players[pi(D,n9)].s[si(D,'Di 19.01')]===2||'falsch');
  t('beide verschieden: ich Uhrzeit, sie löschen davor',D=>{D.sessions[si(D,'Di 19.01')].time='19:00';},D=>{const i=si(D,'Di 12.01');D.sessions.splice(i,1);D.players.forEach(q=>_sessRemoveAt(q,i));shiftMatchLineupsIndices('U19',i,-1);},D=>si(D,'Di 12.01')<0&&D.sessions[si(D,'Di 19.01')].time==='19:00'||'falsch');
  t('beide löschen denselben Spieler',D=>{D.players.splice(2,1);cleanPlayerFromLineups('U19',2);},D=>{D.players.splice(2,1);cleanPlayerFromLineups('U19',2);},D=>pi(D,n2)<0&&D.players.length===G0.db['U19__2026/27'].players.length-1||'falsch '+D.players.length);
  t('ich verschiebe einen Termin, sie einen anderen',D=>_sessMoveTo(D,si(D,'Di 19.01'),'Mi 20.01'),D=>_sessMoveTo(D,si(D,'Di 12.01'),'Mi 13.01'),D=>si(D,'Mi 20.01')>0&&si(D,'Mi 13.01')>0&&si(D,'Di 12.01')<0&&si(D,'Di 19.01')<0||'falsch');
  t('Saisonplan mit Spielern, sie löschen einen davor',D=>{G.seasonLineups=[{id:'s1',teamSeason:'U19__2026/27',name:'p',slots:{a:[5,9]}}];G.slpConfirmations={'U19__2026/27':{confirmed:{9:true}}};},D=>{D.players.splice(2,1);cleanPlayerFromLineups('U19',2);},D=>J(G.seasonLineups[0].slots.a)===J([pi(D,n5),pi(D,n9)])&&G.slpConfirmations['U19__2026/27'].confirmed[pi(D,n9)]===true||'falsch '+J(G.seasonLineups[0].slots));
  t('Kalender-Termin mit Teilnehmern, sie löschen einen davor',D=>{getCalEvents().push({id:'c1',date:'Mi 13.01',name:'Essen',players:[5,9]});},D=>{D.players.splice(2,1);cleanPlayerFromLineups('U19',2);},D=>J(getCalEvents()[0].players)===J([pi(D,n5),pi(D,n9)])||'falsch '+J(getCalEvents()));
  t('Foto und neuer Spieler, sie auch einer',D=>{add(D,'Mein Neuer');D.players[3].photo='data:image/png;base64,'+'A'.repeat(2000);},D=>add(D,'Ihr Neuer'),D=>has(D,'Mein Neuer')&&has(D,'Ihr Neuer')&&/^data/.test(D.players[3].photo||'')||'falsch');
  t('Papierkorb und Trainer dazu, sie ein Spieler',D=>{G.trash=[{id:'t1',label:'x'}];G.trainers=(G.trainers||[]).concat({id:'tn',name:'Neu',teams:['U19']});},D=>add(D,'Ihr Neuer'),D=>G.trash.some(z=>z.id==='t1')&&G.trainers.some(z=>z.id==='tn')&&has(D,'Ihr Neuer')||'falsch');
  t('neue Saison, sie ein Spieler',D=>{G.seasonList.push('2027/28');G.db['U19__2027/28']={sessions:[],players:[{name:'Z',nr:1,s:[]}]};},D=>add(D,'Ihr Neuer'),D=>!!G.db['U19__2027/28']&&G.seasonList.includes('2027/28')&&has(D,'Ihr Neuer')||'falsch');
  t('beide die erste Notiz zum selben Gegner, sie noch ein Spieler',D=>{G.db['U19__gegner']={o:{x:{n:'X',platz:'eng',t:5,by:'Ole'}}};add(D,'Mein Neuer');},D=>{G.db['U19__gegner']={o:{x:{n:'X',wie:'tief',t:4,by:'Kai'}}};add(D,'Ihr Neuer');},D=>{const g=G.db['U19__gegner'].o.x;return g.wie==='tief'&&g.platz==='eng'&&has(D,'Ihr Neuer')||'falsch '+J(g);});
  t('beide ein Spieler des Monats, verschiedene Monate, dazu ein Termin',D=>{G.db['U19__som']={'2026-12':{n:'A',t:1,by:'Ole'}};ev(D,'Mi 13.01','10:00');},D=>{G.db['U19__som']={'2026-11':{n:'B',t:1,by:'Kai'}};},D=>!!(G.db['U19__som']['2026-12']&&G.db['U19__som']['2026-11'])||'falsch '+J(G.db['U19__som']));
  t('Turnier: jeder trägt ein anderes Spiel ein',D=>{T(D).g.push({k:20,o:'Mein',f:2,a:0});},D=>{T(D).g.push({k:10,o:'Ihr',f:0,a:3});},D=>og(D)==='Erster 1:0, Ihr 0:3, Mein 2:0'||'falsch '+og(D));
  t('Turnier: ich berichtige das erste, sie tragen das zweite ein',D=>{T(D).g[0].f=2;},D=>{T(D).g.push({k:10,o:'Ihr',f:0,a:3});},D=>og(D)==='Erster 2:0, Ihr 0:3'||'falsch '+og(D));
  t('Turnier: ich die Wechselpaare, sie ein Spiel und den Platz',D=>{T(D).wp={n:4,p1:[n5,n9]};},D=>{T(D).g.push({k:10,o:'Ihr',f:0,a:3});T(D).pl=2;},D=>J(T(D).wp)===J({n:4,p1:[n5,n9]})&&T(D).pl===2&&og(D)==='Erster 1:0, Ihr 0:3'||'falsch '+J(T(D)));
  t('Turnier: ich ein Spiel, sie die Wechselpaare und einen Spieler weg',D=>{T(D).g.push({k:10,o:'Mein',f:1,a:1});},D=>{T(D).wp={n:5,p1:['',n5]};D.players.splice(2,1);cleanPlayerFromLineups('U19',2);},D=>J(T(D).wp)===J({n:5,p1:['',n5]})&&og(D)==='Erster 1:0, Mein 1:1'&&D.players.length===G0.db['U19__2026/27'].players.length-1||'falsch '+J(T(D)));
  // the pairs row by row (1.2.195)
  t('Turnier: beide wechseln, jeder eine andere Zeile',D=>{T(D).wp.p1.reverse();},D=>{T(D).wp.p2.reverse();},D=>wpS(T(D).wp)===wpS({n:4,p1:[n7,n6],p2:[n1,n8]})||'falsch '+J(T(D).wp));
  t('Turnier: ich stelle das Format um und setze jemanden dazu, sie wechseln',D=>{T(D).wp.n=5;T(D).wp.p3=[n5];},D=>{T(D).wp.p1.reverse();},D=>wpS(T(D).wp)===wpS({n:5,p1:[n7,n6],p2:[n8,n1],p3:[n5]})||'falsch '+J(T(D).wp));
  t('Turnier: ich leere eine Zeile, sie wechseln in der anderen und tragen ein Spiel ein',D=>{delete T(D).wp.p2;},D=>{T(D).wp.p1.reverse();T(D).g.push({k:10,o:'Ihr',f:0,a:3});},D=>wpS(T(D).wp)===wpS({n:4,p1:[n7,n6]})&&og(D)==='Erster 1:0, Ihr 0:3'||'falsch '+J(T(D)));
  t('Turnier: ich den Platz, sie ein Spiel',D=>{T(D).pl=3;T(D).of=8;},D=>{T(D).g.push({k:10,o:'Ihr',f:0,a:3});},D=>T(D).pl===3&&T(D).of===8&&og(D)==='Erster 1:0, Ihr 0:3'||'falsch '+J(T(D)));
  t('nur Haken auf beiden Seiten',D=>{D.players[5].s[3]=2;},D=>{D.players[6].s[3]=0;},D=>D.players[pi(D,n5)].s[3]===2&&D.players[6].s[3]===0||'falsch');
  t('beide tragen dasselbe neue Training ein',D=>ev(D,'Mi 13.01','10:00'),D=>ev(D,'Mi 13.01','10:00'),D=>D.sessions.filter(s=>s.date==='Mi 13.01').length===1||'falsch '+D.sessions.filter(s=>s.date==='Mi 13.01').length);
  t('beide denselben neuen Spieler',D=>add(D,'Der Neue'),D=>add(D,'Der Neue'),D=>has(D,'Der Neue')||'falsch');
  t('beide am selben Tag ein anderes Training',D=>ev(D,'Mi 13.01','10:00'),D=>ev(D,'Mi 13.01','18:00'),D=>D.sessions.filter(s=>s.date==='Mi 13.01').length===2||'falsch');
  t('sie verschieben den Termin, ich hake darin ab',D=>{D.players[5].s[si(D,'Di 19.01')]=2;},D=>_sessMoveTo(D,si(D,'Di 19.01'),'Mi 20.01'),D=>si(D,'Di 19.01')<0&&D.players[pi(D,n5)].s[si(D,'Mi 20.01')]===2||'falsch: '+J([si(D,'Di 19.01'),D.players[pi(D,n5)].s[si(D,'Mi 20.01')]]));
  t('sie ändern die Uhrzeit, ich hake darin ab',D=>{D.players[5].s[si(D,'Di 19.01')]=2;},D=>{D.sessions[si(D,'Di 19.01')].time='17:45';},D=>D.sessions[si(D,'Di 19.01')].time==='17:45'&&D.players[pi(D,n5)].s[si(D,'Di 19.01')]===2||'falsch');
  t('sie ändern den Namen, ich hake bei ihm ab',D=>{D.players[5].s[si(D,'Di 19.01')]=2;},D=>{D.players[5].name='Anders Geschrieben';},D=>{const i=pi(D,'Anders Geschrieben');return i>=0&&D.players[i].s[si(D,'Di 19.01')]===2||'falsch '+J([i,i>=0&&D.players[i].s[si(D,'Di 19.01')]]);});
  t('ich ändere den Namen, sie haken bei ihm ab und löschen einen davor',D=>{D.players[5].name='Anders Geschrieben';},D=>{D.players[5].s[si(D,'Di 19.01')]=2;D.players.splice(2,1);cleanPlayerFromLineups('U19',2);},D=>{const i=pi(D,'Anders Geschrieben');return i>=0&&D.players[i].s[si(D,'Di 19.01')]===2&&pi(D,n5)<0||'falsch';});
  t('sie löschen den Termin, in dem ich abhake',D=>{D.players[5].s[si(D,'Di 19.01')]=2;D.players[5].s[si(D,'Di 12.01')]=2;},D=>{const i=si(D,'Di 19.01');D.sessions.splice(i,1);D.players.forEach(q=>_sessRemoveAt(q,i));shiftMatchLineupsIndices('U19',i,-1);},D=>si(D,'Di 19.01')<0&&D.players[pi(D,n5)].s[si(D,'Di 12.01')]===2||'falsch');
  t('Aufstellung bei mir, sie löschen einen Spieler davor und ein Training davor',D=>{const i=D.sessions.findIndex((s,x)=>s.type==='match'&&x>si(D,'Di 12.01'));window.__md=D.sessions[i].date;G.matchLineups[_mlKey('U19','2026/27',i)]={sessDate:D.sessions[i].date,formation:'4-4-2',slots:{a:5,b:9},subs:[7]};},D=>{D.players.splice(2,1);cleanPlayerFromLineups('U19',2);const i=si(D,'Di 12.01');D.sessions.splice(i,1);D.players.forEach(q=>_sessRemoveAt(q,i));shiftMatchLineupsIndices('U19',i,-1);},D=>{const i=si(D,window.__md),l=G.matchLineups[_mlKey('U19','2026/27',i)];return !!l&&l.slots.a===pi(D,n5)&&l.slots.b===pi(D,n9)&&l.subs[0]===pi(D,G0.db['U19__2026/27'].players[7].name)||'falsch '+J(l);});
  t('Spielbericht bei mir, bei ihnen ein Termin davor',D=>{const i=D.sessions.findIndex(s=>s.type==='match');window.__m2=D.sessions[i].date;Object.assign(D.sessions[i],{result:'3:1'});D.sessions[i].rep={min:{},t:1,by:'Ole'};},D=>ev(D,'Mo 03.08','10:00'),D=>D.sessions[si(D,window.__m2)].result==='3:1'&&!!D.sessions[si(D,window.__m2)].rep||'falsch');
  return out;});
 say(r2);
 const e=[...p.errs,...q.errs];say([(e.length?'FAIL ':'ok   ')+'keine Fehler auf der Seite '+e.join(' | ')]);
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
