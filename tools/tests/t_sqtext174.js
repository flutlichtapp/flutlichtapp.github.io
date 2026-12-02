// Kader → push to the players: the text the trainer sees in the Kader window
// is the text the job sends (02.12.2026, before the match on 06.12.).
// The old sq/t_sq.js compared _sqMsg (app) with planSquad (job) and was lost
// on 11.11. Here: open the Kader window, read the two message boxes ("im Kader",
// "nicht im Kader" with „Auch ihnen aufs Handy“ ticked), publish, then feed the
// published data to the job's planSquad at the same moment and compare title
// and body word for word. Four moments: Thursday („für Sonntag“), Saturday
// („für morgen“), Sunday morning („für heute“), a week before („für So 08.11.“).
// node tools/tests/t_sqtext174.js [index.html]
const {chromium}=require('playwright');const path=require('path');const {setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};
const SI=29;                       // So 08.11 gegen SG Heidekamp, 13:00
const CASES=[['Do 05.11. 19:00','2026-11-05T19:00:00+01:00','für Sonntag'],['Sa 07.11. 10:00','2026-11-07T10:00:00+01:00','für morgen'],
  ['So 08.11. 09:00','2026-11-08T09:00:00+01:00','für heute'],['So 01.11. 18:00','2026-11-01T18:00:00+01:00','für So 08.11.']];
(async()=>{
 const lib=await import(path.resolve(__dirname,'..','erinnerungen','lib.mjs'));
 const b=await chromium.launch();
 for(const [name,when,word] of CASES){
  const tag=name+': ';
  const c=await b.newContext({viewport:{width:1536,height:864}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date(when)});await p.goto('file://'+HTML);await p.waitForTimeout(600);
  await p.evaluate(`(${setupTrainer.toString()})({})`);
  const r=await p.evaluate(SI=>{
    const D=cd(),s=D.sessions[SI];
    // two who said yes stay out, so the "not in the squad" box has someone
    const yes=D.players.map((x,i)=>i).filter(i=>_sqSt(D.players[i],SI)===4);
    squadOpen(SI);
    const out=yes.slice(-2);out.forEach(i=>sqToggle(i,false));
    sqOutPushSet(true);
    const box=[...document.querySelectorAll('#moKader .sqd-msg')].map(x=>({cls:x.className,t:x.querySelector('b').textContent,b:x.querySelector('span').textContent}));
    sqPublish();
    const q=s.squad;
    return {box,q:JSON.parse(JSON.stringify(q||null)),out,label:s.label,
      sessions:JSON.parse(JSON.stringify(D.sessions)),players:JSON.parse(JSON.stringify(D.players)),ts:Date.now(),season:UI.currentSeason};
  },SI);
  const bin=r.box.find(x=>/\bin\b/.test(x.cls)),bout=r.box.find(x=>/\bout\b/.test(x.cls));
  ok(!!r.q&&r.q.p.length>0&&!!bin&&!!bout,tag+'Kader-Fenster: Text „im Kader“ und „nicht im Kader“, Kader veröffentlicht ('+(r.q?r.q.p.length:0)+')');
  if(!r.q||!bin||!bout){await c.close();continue;}
  ok(bin.t==='Du bist im Kader '+word&&bin.b.startsWith('Treffpunkt '+r.q.meet)&&bin.b.includes('Anstoß 13:00 gegen '+r.label),tag+'Fenster: „'+bin.t+'“ / „'+bin.b+'“');
  ok(bout.t==='Kader '+word+' steht'&&/^Diesmal bist du nicht dabei\. Nächstes Training \w\w \d\d\.\d\d, 18:30\.$/.test(bout.b),tag+'Fenster: „'+bout.t+'“ / „'+bout.b+'“');
  // the job, ten minutes later is when it may send; the words are those of the moment
  const sess=r.sessions;sess[SI].squad.t-=15*60e3;
  const now=lib.berlin(r.ts);
  const owners=new Set(r.players.filter(x=>x&&x.confirmToken).map(x=>lib.ownerOf(x.confirmToken)));
  const got=lib.planSquad({sessions:sess,players:r.players,season:r.season,now,owners,told:{}});
  const ins=got.filter(x=>x.state.startsWith('in|')),outs=got.filter(x=>x.state==='out');
  ok(ins.length===r.q.p.length&&outs.length===r.out.length,tag+'Job: '+ins.length+' „im Kader“, '+outs.length+' „nicht dabei“ (Kader '+r.q.p.length+', draußen '+r.out.length+')');
  ok(ins.length&&ins.every(x=>x.payload.title===bin.t&&x.payload.body===bin.b),tag+'Job „im Kader“ = Fenster'+(ins[0]?' ('+ins[0].payload.title+' / '+ins[0].payload.body+')':''));
  ok(outs.length&&outs.every(x=>x.payload.title===bout.t&&x.payload.body===bout.b),tag+'Job „nicht dabei“ = Fenster'+(outs[0]?' ('+outs[0].payload.title+' / '+outs[0].payload.body+')':''));
  ok(!errs.length,tag+'keine Fehler'+(errs.length?': '+errs[0]:''));
  await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
