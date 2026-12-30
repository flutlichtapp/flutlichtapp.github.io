// Spieler des Spiels ohne Internet (1.2.187): Die Stimme aus der Kabine kommt an, sobald der Spieler die App
// wieder öffnet. Bis 1.2.186 galt sie auf dem Handy als abgegeben und ist nie angekommen.
// node tools/tests/t_stimme187.js [index.html]
const {chromium}=require('playwright');const {setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const w=ms=>new Promise(r=>setTimeout(r,ms));const PI=2;
(async()=>{const b=await chromium.launch();const errs=[];
 const page=async(c,iso)=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:new Date(iso)});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.clock.resume();return p;};
 const ctx=async()=>{const c=await b.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());return c;};
 // his slice, as the trainers' app writes it: the match of So 08.11 is over, he was there
 const t=await page(await ctx(),'2026-11-08T16:00:00+01:00');await t.evaluate(`(${setupTrainer.toString()})({})`);
 const slice=voted=>t.evaluate(async([pi,voted])=>{const D=cd(),si=D.sessions.findIndex(s=>s.date==='So 08.11');D.players.forEach(p=>{p.s[si]=1;});D.players[pi].rpe=[];D.players[pi].rpe[si]=7;const k=rpeMetaKey(D.sessions[si]);D.players[pi].mvpV=voted?{[k]:1}:undefined;
  const r=_pvBuildSync('U19','2026/27'),q=r.people.find(x=>x.pi===pi);return JSON.parse(JSON.stringify({k,tok:q.tok,x:{pk:await pvKeyOf(q.tok),t:Date.now(),P:Object.assign({},q.obj,{tk:'t'.repeat(64),lk:'abcdef0123456789abcd'}),T:r.shared,mvp:{},inbox:{}}}));},[PI,!!voted]);
 // net: 'ok' = arrives, 'weg' = no connection (no answer at all), 'nein' = the rules refuse it
 const player=async(c,iso,sl,net)=>{const p=await page(c,iso);await p.evaluate(([sl,net])=>{window._hubMode=true;window._hubAction='';window.__w=[];
   fbDb={ref:path=>({set:v=>{if(net==='weg')return new Promise(()=>{});if(net==='nein')return Promise.reject(Object.assign(new Error('PERMISSION_DENIED: Permission denied'),{code:'PERMISSION_DENIED'}));window.__w.push([path,JSON.parse(JSON.stringify(v))]);return Promise.resolve();},update:()=>Promise.resolve(),once:()=>Promise.resolve({val:()=>null}),on:()=>{},off:()=>{}})};
   _pvAdopt(sl.x,sl.tok);_pmEnterSlice(sl.tok);},[sl,net]);await p.waitForTimeout(300);return p;};
 const votes=p=>p.evaluate(()=>window.__w.filter(x=>/^fcf_vote\//.test(x[0])).map(x=>x[0].split('/').pop()+'='+x[1].n)),given=p=>p.evaluate(()=>{const s=cd().sessions.find(s=>s.date==='So 08.11');return mvpVoted(cd().players.find(Boolean),s);}),lying=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('fcf_pv_vout_')).length);
 const vote=p=>p.evaluate(()=>mvpVote(cd().sessions.findIndex(s=>s.date==='So 08.11'),'Paul Richter'));
 const sl=await slice();
 let c=await ctx(),p=await player(c,'2026-11-08T16:10:00+01:00',sl,'ok');ok(await vote(p)&&(await votes(p)).join()===sl.k+'=Paul Richter','mit Netz: die Stimme geht raus');await w(150);ok(await given(p)&&await lying(p)===0,'… gilt als abgegeben, auf dem Gerät bleibt nichts liegen');await c.close();
 c=await ctx();p=await player(c,'2026-11-08T16:10:00+01:00',sl,'weg');await vote(p);await w(200);ok(await given(p)&&await lying(p)===1,'ohne Netz: für ihn abgegeben, sie wartet auf dem Gerät');await p.waitForTimeout(300);
 const keep=await p.evaluate(()=>JSON.stringify(localStorage));const again=async(iso,s,net)=>{const c2=await ctx();await c2.addInitScript(k=>{const o=JSON.parse(k);if(!localStorage.getItem('_k')){Object.keys(o).forEach(x=>localStorage.setItem(x,o[x]));localStorage.setItem('_k','1');}},keep);return player(c2,iso,s,net);};
 p=await again('2026-11-08T19:00:00+01:00',sl,'ok');ok((await votes(p)).join()===sl.k+'=Paul Richter','am Abend geöffnet: jetzt kommt sie an');await w(150);ok(await lying(p)===0&&await given(p),'… und wartet nicht mehr');
 p=await again('2026-11-08T19:00:00+01:00',sl,'nein');await w(200);ok(await lying(p)===0&&await given(p),'die Datenbank hat schon eine: kein weiterer Versuch');
 p=await again('2026-11-08T19:00:00+01:00',await slice(true),'ok');await w(200);ok((await votes(p)).length===0&&await lying(p)===0,'schon gezählt: sie geht kein zweites Mal raus');
 p=await again('2026-11-10T09:00:00+01:00',sl,'ok');await w(200);ok((await votes(p)).length===0&&await lying(p)===0&&!await given(p),'die Wahl ist vorbei: sie geht nicht mehr raus und gilt nicht als abgegeben');
 ok(!errs.length,'keine Fehler '+errs.slice(0,2).join(' | '));await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
