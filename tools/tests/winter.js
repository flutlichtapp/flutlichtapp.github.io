// Die Demo-Mannschaft an einem beliebigen Tag: Trainings Di/Fr, Spiele sonntags, Pause vom 14.12. bis 04.01.,
// Testspiele am 10.01. und 24.01., Meisterschaft ab 21.02. (alle Namen erfunden).
//   const {open}=require('./winter.js');const p=await open(browser,'2027-01-08T17:00:00+01:00',{phone:true});
const {setupTrainer,HTML}=require('./fx.js');
async function open(browser,when,opt){
  opt=opt||{};const c=await browser.newContext(Object.assign({timezoneId:'Europe/Berlin',locale:'de-DE'},opt.phone?{viewport:{width:393,height:851},isMobile:true,hasTouch:true,deviceScaleFactor:opt.dpr||1}:{viewport:{width:opt.w||1280,height:opt.h||860}}));
  await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time:new Date(when)});await p.goto('file://'+(opt.html||HTML));await p.clock.resume();await p.waitForTimeout(400);
  await p.evaluate(`(${setupTrainer.toString()})(${JSON.stringify({night:!!opt.night})})`);
  await p.evaluate(o=>{
    G=_demoData();const dp=G.__dp;G=sanitizeG(G);const S='2026/27',K='U19__'+S;UI.currentTeam='U19';UI.currentSeason=S;const D=G.db[K];
    // the real rhythm: from September to June, winter break, friendlies in January, league from 21.02.
    const old=D.sessions.map(s=>s.date),ss=[],opp=['SV Westfeld','TuS Lindenau','SC Bergheim','FC Grünau','DJK Talblick','SpVg Ostring','VfL Mühlenbach','BV Kreuzweg','TSV Auental','SG Heidekamp','RW Seefeld','FC Schlossberg'];let mi=0,ti=0;
    for(let t=Date.UTC(2026,8,1);t<=Date.UTC(2027,4,30);t+=864e5){const d=new Date(t),dw=d.getUTCDay(),iso=d.toISOString().slice(0,10),disp=DOW[dw]+' '+iso.slice(8,10)+'.'+iso.slice(5,7),br=iso>='2026-12-14'&&iso<='2027-01-04';if(br)continue;
      if(dw===2||dw===5)ss.push({date:disp,month:moFromDisp(disp),type:'training',focus:['Pressing','Spielaufbau','Umschalten','Torabschluss','Standards'][ti++%5],time:'18:30',duration:90,location:'Kunstrasen'});
      if(dw===0&&(iso<='2026-12-06'||['2027-01-10','2027-01-24'].includes(iso)||iso>='2027-02-21')){const h=mi%2===0,o=opp[mi%opp.length];ss.push({date:disp,month:moFromDisp(disp),type:'match',homeAway:h?'home':'away',label:o,time:'13:00',duration:90,location:h?'Kunstrasen':'Sportplatz '+o.split(' ').pop()});mi++;}}
    const st=ss.map(s=>_rpeStartMs(s)),now=Date.now();D.sessions=ss;
    D.players.forEach((q,pi)=>{const tr=q.trial;q.s=[];q.ay=[];q.rpe=[];q.perf=[];q.goals=[];q.assists=[];q.excOK=[];q.abw=undefined;q.physio=undefined;ss.forEach((s,si)=>{const past=st[si]+90*6e4<now,r=_demoRnd(pi,si);if(past&&now-st[si]>26*36e5){q.s[si]=r<0.86?1:(r<0.91?0:2);q.ay[si]=null;if(q.s[si]===1&&_demoRnd(pi+40,si)<0.7)q.rpe[si]=s.type==='match'?6+Math.floor(_demoRnd(pi+60,si)*4):3+Math.floor(_demoRnd(pi+60,si)*5);}else{q.s[si]=4;q.ay[si]=1;}});});
    ss.forEach((s,si)=>{if(s.type!=='match'||now-st[si]<26*36e5)return;const there=D.players.filter(p=>p.s[si]===1&&!p.trial),gk=there.find(p=>p.pos==='TW'),field=there.filter(p=>p!==gk),x=[gk,...field.slice(0,10)].filter(Boolean),bench=field.slice(10);const f=Math.floor(_demoRnd(si,1)*4),a=Math.floor(_demoRnd(si,2)*3);s.rep={f,a,st:x.map(p=>p.name),sub:bench.slice(0,2).map((b,i)=>({m:60+i*15,i:b.name,o:x[x.length-1-i].name})),ban:{},t:st[si]+3*36e5,by:'Demo-Trainer'};for(let g=0;g<f;g++){const sc=field[Math.floor(_demoRnd(si,10+g)*Math.min(field.length,10))];if(sc)sc.goals[si]=(sc.goals[si]||0)+1;}const top=field[Math.floor(_demoRnd(si,30)*Math.min(field.length,10))];if(top)s.mvp={c:{[top.name]:5}};});
    G.matchLineups={};G.trash=[];G.auditLog=[];CU={name:o.who||'Admin',role:o.who?'trainer':'admin',teams:o.who?['U19']:[],loginAt:Date.now()};
    try{const a=document.getElementById('homeOverlay');if(a)a.style.display='';}catch(e){}
    if(typeof _idxBef!=='undefined')_idxBef=null;initUI();UI.currentTeam='U19';UI.currentSeason=S;hxGo('home');render();
  },{who:opt.who||''});
  await p.waitForTimeout(300);return p;}
// dazu alles, was Spieler nennt: Aufstellungen (auch eigene der Trainer), Kader, Saisonplan, Bestätigte, Kalender (läuft in der Seite)
function fill(){
  const k='U19__2026/27',S='2026/27',D=G.db[k],ms=D.sessions.map((s,i)=>s.type==='match'?i:-1).filter(i=>i>=0),fut=ms.filter(i=>_rpeStartMs(D.sessions[i])>Date.now()),past=ms.filter(i=>!fut.includes(i)),nm=i=>D.players[i].name;
  [...past.slice(-2),...fut.slice(0,2)].forEach((i,n)=>{G.matchLineups[_mlKey('U19',S,i)]={sessDate:D.sessions[i].date,formation:'4-4-2',slots:{gk:0,lb:3+n,rb:5,st1:9},subs:[11,12],guests:[],vars:{ole:{formation:'4-3-3',slots:{gk:0,lb:5},subs:[7],by:'Ole Test',t:1}}};});
  if(fut[0]!=null)D.sessions[fut[0]].squad={p:[0,3,5,9,11,12].map(nm),out:[nm(7)],t:1,by:'Ole Test'};
  G.seasonLineups=[{id:'sp1',teamSeason:k,name:'Plan',slots:{a:[5,9],b:[3]}}];G.slpConfirmations={[k]:{confirmed:{5:true,9:true}}};G.calEvents={[k]:[{id:'c1',date:'Mi 13.01',name:'Essen',players:[3,5,9]}]};
  G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));render();
}
module.exports={open,fill,HTML};
