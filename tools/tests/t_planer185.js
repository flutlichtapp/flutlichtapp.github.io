// Trainingsplaner, was nach dem 11.11. ohne Test war: Blöcke (Minuten, verdoppeln,
// verschieben, löschen, Rückgängig), Vorlagen und frühere Pläne, Gruppen, „Auf dem
// Platz“ mit laufender Uhr, Auswertung, Druck. Alte Tests: t_grpx*/t_grp2, t_pitch,
// t_stat, t_int. Gefunden: am Computer bis 1440 Punkte ging das Menü ⋯ des Planers
// unter dem Bildschirm auf (Vorlage speichern, Drucken, Rückgängig nicht erreichbar).
// Ohne Firebase (lokal gespeichert), wie t_lib125.
// node tools/tests/t_planer185.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const PID='p20261110_1830',OLD='p20261103_1830';
const SEED={
 [`fcf_plans/U19/plans/${PID}`]:{v:1,upd:5,season:'2026/27',date:'Di 10.11',time:'18:30',blocks:[
   {id:'b1',cat:'Aufwärmen',title:'Koordination',min:15},{id:'b2',cat:'Rondo',title:'Rondo 4 gegen 2',min:25,coach:'Ball flach\nKopf hoch',int:6},{id:'b3',cat:'Spielform',title:'7 gegen 7',min:45,int:8}]},
 [`fcf_plans/U19/idx/${PID}`]:{v:2,n:3,m:85,d:'Di 10.11',s:'2026/27',t:'18:30',cm:'Aufwärmen:15|Rondo:25|Spielform:45',tt:'Koordination:15|Rondo 4 gegen 2:25|7 gegen 7:45',pi:6.5},
 [`fcf_plans/U19/plans/${OLD}`]:{v:1,upd:4,season:'2026/27',date:'Di 03.11',time:'18:30',blocks:[{id:'c1',cat:'Torschuss',title:'Flanken',min:30,int:7},{id:'c2',cat:'Spielform',title:'5 gegen 5',min:40,int:9}]},
 [`fcf_plans/U19/idx/${OLD}`]:{v:2,n:2,m:70,d:'Di 03.11',s:'2026/27',t:'18:30',cm:'Torschuss:30|Spielform:40',tt:'Flanken:30|5 gegen 5:40',pi:8.1,dn:66}};
(async()=>{const b=await chromium.launch();
 const open=async(vp,time)=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time:time||NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);
  await p.evaluate(([seed,pid,old])=>{G.pubCleanedAt=1;const a={};Object.entries(seed).forEach(([k,v])=>{a[k]={v,ts:1};});localStorage.setItem('fcf_plans_local',JSON.stringify(a));const D=cd(),x=d=>D.sessions.findIndex(s=>s.date===d&&s.type==='training');window.__s=x('Di 10.11');D.sessions[window.__s].pid=pid;D.sessions[x('Di 03.11')].pid=old;
   D.players.forEach((p,i)=>{p.rpe=[];p.rpe[x('Di 03.11')]=i%2?8:7;p.s[x('Di 03.11')]=1;});D.players[2].s[window.__s]=0;D.players[3].s[window.__s]=2;D.players[4].s[window.__s]=3;D.players[4].ay[window.__s]=0;},[SEED,PID,OLD]);
  await p.evaluate(()=>tplOpen(window.__s));await p.waitForTimeout(400);return p;};
 const bl=p=>p.evaluate(()=>TPL.plan.blocks.map(b=>(b.title||'–')+' '+b.min));const tot=p=>p.evaluate(()=>document.querySelector('#tplList .tpl-tot').textContent.replace(/\s+/g,' '));
 const saved=p=>p.evaluate(pid=>{if(TPL.saveT)_tplSaveNow();const a=JSON.parse(localStorage.getItem('fcf_plans_local'))['fcf_plans/U19/plans/'+pid];return a&&a.v&&a.v.blocks?_tplArr(a.v.blocks).map(b=>(b.title||'–')+' '+b.min):null;},PID);
 const dlg=p=>p.evaluate(()=>document.getElementById('tplDlg').classList.contains('open')?document.getElementById('tplDlgBox').innerText.replace(/\s+/g,' '):'');
 const PC={width:1440,height:900},PH={width:393,height:851};const w=(p,ms)=>p.waitForTimeout(ms||150);

 // ── A: blocks, templates, earlier plans (computer) ──
 {const p=await open(PC);const cl=(p,s)=>p.evaluate(s=>{const e=[...document.querySelectorAll('#tplOverlay [onclick="'+s+'"]')].find(x=>x.getClientRects().length);if(!e)throw new Error('kein Knopf '+s);e.click();},s);
  ok(J(await bl(p))==='["Koordination 15","Rondo 4 gegen 2 25","7 gegen 7 45"]'&&/85 \/ 90 Min\./.test(await tot(p)),'Ablauf: drei Blöcke, 85 von 90 Minuten');
  await p.locator('#tplList .tpl-blk').nth(1).click();await w(p);await cl(p,'tplStepMin(5)');await cl(p,'tplStepMin(5)');await w(p);ok(/95 \/ 90/.test(await tot(p))&&/5 Min\. mehr, als die Einheit dauert/.test(await p.innerText('#tplList')),'… zweimal +5: 95 Minuten, mit Hinweis');
  await p.fill('#tplMinIn','300');await p.locator('#tplMinIn').dispatchEvent('change');await w(p);const m1=(await bl(p))[1];await p.fill('#tplMinIn','20');await p.locator('#tplMinIn').dispatchEvent('change');await w(p);ok(m1==='Rondo 4 gegen 2 240'&&(await bl(p))[1]==='Rondo 4 gegen 2 20','… von Hand: höchstens 240, sonst wie eingetragen');
  await cl(p,'tplDup()');await cl(p,'tplMove(1)');await w(p);ok(J(await bl(p))==='["Koordination 15","Rondo 4 gegen 2 20","7 gegen 7 45","Rondo 4 gegen 2 20"]'&&await p.evaluate(()=>new Set(TPL.plan.blocks.map(b=>b.id)).size)===4,'… verdoppelt und nach unten geschoben, jeder Block mit eigener Kennung');
  await cl(p,'tplDel()');await w(p);const n3=(await bl(p)).length;await p.evaluate(()=>tplUndo());await w(p);ok(n3===3&&(await bl(p)).length===4,'… gelöscht und „Rückgängig“');
  // drag the last block to the top
  await p.locator('#tplList .tpl-blk').nth(3).dragTo(p.locator('#tplList .tpl-blk').nth(0),{targetPosition:{x:40,y:4}});await w(p,300);ok((await bl(p))[0]==='Rondo 4 gegen 2 20','… mit der Maus nach oben gezogen');
  await w(p,1500);ok(J(await saved(p))===J(await bl(p)),'… und so gespeichert');
  // template
  await p.locator('.tpl-morebtn').click();await w(p);await p.locator('#tplMoreMenu button',{hasText:'Vorlage speichern'}).click();await w(p);await p.fill('#ttName','Mein Dienstag');await p.click('#tplDlgBox .pri');await w(p);await cl(p,'tplLoadTplDlg()');await w(p);ok(/Mein Dienstag 4 Blöcke · 100 Min/.test(await dlg(p)),'Vorlage gespeichert, steht zur Wahl („'+(await dlg(p)).slice(0,90)+'“)');
  await p.locator('#tplDlgBox .tpl-seg button',{hasText:'Hinten anhängen'}).click();await p.locator('#tplDlgBox .tpl-pk',{hasText:'Mein Dienstag'}).click();await w(p);const n8=(await bl(p)).length;await p.evaluate(()=>tplUndo());ok(n8===8&&(await bl(p)).length===4,'… hinten angehängt; „Rückgängig“');
  await cl(p,'tplLoadTplDlg()');await w(p);const del=p.locator('#tplDlgBox .tpl-pk-del').first();await del.click();const a1=await del.innerText();await del.click();await w(p);ok(a1==='Löschen?'&&await p.evaluate(()=>Object.keys(TPL.tpls).length)===0,'… löschen erst beim zweiten Tippen');await p.evaluate(()=>tplDlgClose());
  // an earlier plan
  await cl(p,'tplCopyDlg()');await w(p);ok(/Di\.?,? 0?3\.11|Di 03\.11|3\. Nov/.test(await dlg(p))&&/2 Blöcke · 70 Min/.test(await dlg(p)),'früherer Plan: vom 03.11. mit zwei Blöcken');await p.locator('#tplDlgBox .tpl-seg button',{hasText:'Ablauf ersetzen'}).click();await p.locator('#tplDlgBox .tpl-pk').first().click();await w(p,300);
  ok(J(await bl(p))==='["Flanken 30","5 gegen 5 40"]'&&await p.evaluate(()=>TPL.plan.blocks.every(b=>!/^c\d/.test(b.id))),'… übernommen, der alte bleibt für sich');
  // print
  const [pop]=await Promise.all([p.context().waitForEvent('page'),p.evaluate(()=>tplPrint())]);await pop.waitForTimeout(300);const pt=await pop.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));ok(/Flanken/.test(pt)&&/5 gegen 5/.test(pt)&&/10\.11|10\. November/.test(pt),'Druck: eigenes Blatt mit Datum und beiden Übungen');await pop.close();
  ok(!p.errs.length,'Ablauf: keine Fehler '+p.errs.join(' | '));await p.context().close();}

 // ── B: groups ──
 for(const vp of [PC,PH]){const tag=vp===PC?'PC':'Handy';const p=await open(vp);await p.evaluate(()=>tplTab('g'));await w(p,300);
  const g=()=>p.evaluate(()=>{const v=_tplGrpView(_tplGrpCur());return {n:v.groups.map(x=>x.length),gk:v.gk.map(x=>x.p.name),all:v.groups.flat().concat(v.gk).map(x=>x.p.name).sort(),tw:v.groups.flat().filter(x=>x.p.pos==='TW').length};});
  const a=await g();ok(a.all.length===12&&!a.all.some(n=>/Tom|Max|Finn/.test(n))&&a.gk.length===2&&a.tw===0&&Math.max(...a.n)-Math.min(...a.n)<=1,tag+', Gruppen: wer abgesagt hat, entschuldigt oder offen ist, ist nicht dabei; Torhüter extra; gleich groß ('+J(a.n)+' + '+a.gk.length+')');
  ok(/Entschuldigt Max/.test((await p.innerText('#tplGrp .tpl-gout')).replace(/\s+/g,' '))&&/Fehlt Tom/.test((await p.innerText('#tplGrp .tpl-gout')).replace(/\s+/g,' '))&&/Noch keine Antwort Finn/.test((await p.innerText('#tplGrp .tpl-gout')).replace(/\s+/g,' ')),'… und steht mit dem Grund daneben');
  await p.locator('#tplGrp .tpl-gstep button').last().click();await w(p);const c=await g();ok(c.n.length===a.n.length+1&&c.all.length===12,'… eine Gruppe mehr: neu verteilt, niemand fehlt ('+J(c.n)+')');
  await p.locator('#tplGrp .tpl-chk',{hasText:'Torhüter separat'}).locator('input').uncheck();await w(p);const d=await g();ok(d.gk.length===0&&d.tw===2&&d.all.length===12,'… Torhüter in den Gruppen');
  // one player to the other group by hand; he stays there when somebody new says yes
  const who=await p.evaluate(()=>{const v=_tplGrpView(_tplGrpCur()),x=v.groups[0][0];tplGrpMove(cd().players.indexOf(x.p),1);return x.p.name;});await w(p);const inG=n=>p.evaluate(n=>_tplGrpView(_tplGrpCur()).groups.findIndex(g=>g.some(x=>x.p.name===n)),n);
  await p.evaluate(()=>{const P=cd().players[2];P.s[window.__s]=4;_tplRenderGrp();});await w(p);const e=await g();ok(await inG(who)===1&&e.all.length===13&&e.all.includes('Tom Berg')&&await inG('Tom Berg')>=0,'… von Hand verschoben bleibt; wer nachträglich zusagt, kommt dazu');
  // a second split for one block
  await p.evaluate(()=>{tplTab('a');tplSelect(2);tplBlockGrpSet('+');});await w(p);await p.evaluate(()=>{tplSelect(1);tplBlockGrpSet(_tplGrps()[0].id);});await w(p);const L=await p.evaluate(()=>({n:_tplGrps().map(x=>x.l).join(),b:TPL.plan.blocks.map(b=>(_tplGrps().find(g=>g.id===b.grp)||{}).l||'')}));ok(L.n==='A,B'&&J(L.b)==='["","A","B"]','… zweite Einteilung nur für die Spielform ('+J(L)+')');
  await p.evaluate(()=>{tplTab('g');TPL.gSel=_tplGrps()[1].id;_tplRenderGrp();});await w(p);const db=p.locator('#tplGrp .tpl-gdel');await db.click();const t1=await db.innerText();await db.click();await w(p);ok(/wirklich löschen/.test(t1)&&await p.evaluate(()=>_tplGrps().length===1&&!TPL.plan.blocks[2].grp),'… gelöscht: der Block hat keine mehr');
  ok(!p.errs.length,tag+', Gruppen: keine Fehler '+p.errs.join(' | '));await p.context().close();}

 // ── C: on the pitch, with a clock (phone) ──
 {const p=await open(PH,new Date('2026-11-10T18:25:00+01:00'));await p.evaluate(()=>tplPitchOpen());await w(p,300);const scr=()=>p.evaluate(()=>document.getElementById('tplPitch').innerText.replace(/\s+/g,' '));const tm=()=>p.evaluate(()=>document.getElementById('tpTimer').textContent.trim());const ff=async s=>{await p.clock.runFor(s*1000);await w(p,60);};
  ok(/Block 1 von 3/.test(await scr())&&/Koordination/.test(await scr())&&/^15:00$/.test(await tm())&&/Danach: Rondo 4 gegen 2 · 25′/.test(await scr()),'Auf dem Platz: der erste Block, 15 Minuten, was danach kommt');
  await p.click('#tpPause');await ff(600);const t10=await tm();await p.click('#tpPause');await ff(300);const tp=await tm();await p.click('#tpPause');await ff(360);const over=await p.evaluate(()=>[document.getElementById('tpTimer').textContent.trim(),document.getElementById('tpSub').textContent.trim()]);
  ok(/^0?5:0\d$|^4:59$/.test(t10)&&tp===t10&&/^\+?-?0?1:0\d|0:5\d/.test(over[0].replace('−','-')),'… Start, Pause, weiter: die Uhr hält an und läuft über ('+[t10,tp,over.join(' ')].join(' / ')+')');
  // the phone reloads the page in between: the clock goes on
  const run=await p.evaluate(()=>localStorage.getItem(TPL_RUN_LS));await p.evaluate(()=>{tplPitchClose();tplClose();});await ff(60);await p.evaluate(()=>tplOpen(window.__s,{pitch:1}));await w(p,400);ok(!!run&&/Block 1 von 3/.test(await scr())&&/2:0\d|1:5\d/.test(await tm()),'… geschlossen und wieder geöffnet: sie ist weitergelaufen ('+await tm()+')');
  await p.locator('#tplPitch .tpp-b1').click();await w(p);ok(/Block 2 von 3/.test(await scr())&&/^25:00$/.test(await tm())&&/Ball flach/.test(await scr())&&/Kopf hoch/.test(await scr()),'… nächster Block, mit den Hinweisen für den Trainer');
  await ff(1200);await p.locator('#tplPitch .tpp-b1').click();await ff(1500);await p.locator('#tplPitch .tpp-b1').click();await w(p);const e=await scr();ok(/geplant 85′/.test(e)&&/Koordination 15′ 17′/.test(e)&&/Rondo 4 gegen 2 25′ 20′/.test(e)&&/7 gegen 7 45′ 25′/.test(e),'… am Ende: geplant und wirklich, Block für Block („'+e.slice(0,120)+'“)');
  await p.locator('#tplPitch .tpp-b1').click();await w(p,300);const dn=await p.evaluate(pid=>{if(TPL.saveT)_tplSaveNow();const a=JSON.parse(localStorage.getItem('fcf_plans_local'));return [_tplArr(a['fcf_plans/U19/plans/'+pid].v.done.sec).map(x=>Math.round(x/60)),a['fcf_plans/U19/idx/'+pid].v.dn,localStorage.getItem(TPL_RUN_LS)];},PID);
  ok(J(dn)==='[[17,20,25],62,null]'&&/Auf dem Platz: 62 von 85 Min\. trainiert/.test(await p.innerText('#tplList')),'… gespeichert: 62 von 85 Minuten ('+J(dn)+')');
  ok(!p.errs.length,'Auf dem Platz: keine Fehler '+p.errs.join(' | '));await p.context().close();}

 // ── D: the figures ──
 for(const vp of [PC,PH]){const tag=vp===PC?'PC':'Handy';const p=await open(vp);await p.evaluate(()=>tplTab('s'));await w(p,300);const t=async()=>(await p.innerText('#tplStat')).replace(/\s+/g,' ');const s=await t();
  ok(/Trainings mit Plan 1 \/ \d+/.test(s)&&/Geplant pro Training 78 Min/.test(s)&&/Auf dem Platz 66 Min/.test(s)&&/Intensität 7,3 geplant gefühlt 7,5/.test(s),tag+', Auswertung: Pläne, Minuten, Intensität („'+s.slice(0,200)+'…“)');
  ok(/Spielform/.test(s)&&/Flanken 1 30/.test(s),'… Inhalte und häufigste Übungen');await p.locator('#tplStat .tpl-seg button',{hasText:'4 Wochen'}).click();await w(p);ok(await p.evaluate(()=>document.querySelector('#tplStat .tpl-seg .on').textContent)==='4 Wochen'&&/Geplant pro Training/.test(await t()),'… für vier Wochen');
  if(vp===PC){const el=p.locator('#tplStat [data-tipset="cat"] [data-tip]').first();await el.scrollIntoViewIfNeeded();await el.hover();await w(p);ok(await p.evaluate(()=>{const e=document.getElementById('tplTip');return !e.hidden&&/Min/.test(e.textContent)&&e.getBoundingClientRect().right<=innerWidth;}),'… mit der Maus darauf: die Zahl dazu');}
  ok(!p.errs.length&&await p.evaluate(()=>{const e=document.getElementById('tplStat');return e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll('.tst-kpi,.tst-card')].every(x=>x.getBoundingClientRect().right<=innerWidth);}),tag+', Auswertung: keine Fehler, nichts ragt hinaus '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
