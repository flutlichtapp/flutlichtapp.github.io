// Formation wechseln (Aufstellung und Saisonkader): Jeder behält seinen Platz oder nimmt
// den nächsten freien, ins Tor geht nur der Torwart. Bis 1.2.184 entschied die
// Reihenfolge der Liste: Im 3-4-3 stand der Stürmer rechts außen, und fehlte jemand,
// rückten alle anderen einen Platz auf. Dazu: Spieler von einem Platz nehmen, Plan
// leeren, Filter und Reihenfolge der Liste. node tools/tests/t_formation185.js [index.html]
const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const PC={width:1366,height:900},PH={width:393,height:851};
(async()=>{const b=await chromium.launch();
 for(const vp of [PC,PH]){const ph=vp===PH,tag=ph?'Handy':'PC';const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE'});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.clock.resume();await p.waitForTimeout(400);await p.evaluate(`(${setupTrainer.toString()})({})`);
  const F=await p.evaluate(()=>Object.keys(FORMATIONS));
  // ── A: the lineup ──
  await p.evaluate(()=>openLineupPlanner(cd().sessions.findIndex(s=>s.date==='So 08.11')));await p.waitForTimeout(500);
  const all=await p.evaluate(F=>{const bad=[];F.forEach(from=>F.forEach(to=>{if(from===to)return;lpState.formation=from;lpState.customSlots=null;lpState.subs=[];lpState.slots={};const S=FORMATIONS[from];S.forEach((s,i)=>{lpState.slots[s.id]=i;});lpSetFormation(to);const T=FORMATIONS[to],at=i=>{const e=Object.entries(lpState.slots).find(([,v])=>v===i);return e?T.find(t=>t.id===e[0]).lbl:'-';};
    if(Object.keys(lpState.slots).length!==11||lpState.subs.length)bad.push(from+'→'+to+': nicht alle elf');S.forEach((s,i)=>{const n=l=>T.filter(t=>t.lbl===l).length;if(n(s.lbl)>=S.filter(x=>x.lbl===s.lbl).length&&at(i)!==s.lbl)bad.push(from+'→'+to+': '+s.lbl+' steht jetzt '+at(i));});}));return bad;},F);
  ok(F.length>=6&&!all.length,tag+', Aufstellung: von jeder Formation in jede – alle elf bleiben auf dem Feld, wer seinen Platz findet, behält ihn ('+F.length*(F.length-1)+' Wechsel, '+all.slice(0,3)+')');
  const gap=await p.evaluate(()=>{lpState.formation='4-2-3-1';lpState.customSlots=null;lpState.subs=[];lpState.slots={lb:4,cb2:1,st:11,ml:10};lpSetFormation('3-4-3');const a={...lpState.slots};lpSetFormation('4-2-3-1');return [a,{...lpState.slots}];});
  ok(J(gap[0])===J({lwb:4,cb2:1,st:11,lf:10})||(gap[0].lwb===4&&gap[0].st===11&&gap[0].lf===10&&Object.keys(gap[0]).length===4&&gap[0].gk===undefined),'… nur vier aufgestellt: niemand rückt auf, niemand steht im Tor ('+J(gap[0])+')');ok(gap[1].lb===4&&gap[1].st===11&&gap[1].ml===10&&!('gk' in gap[1]),'… und zurück: jeder wieder an seinem Platz');
  // through the control on the screen
  await p.evaluate(()=>{lpState.slots={gk:0,st:11,mc:8};lpRender();});const sel=p.locator('#lp-fmt-btns select');if(await sel.count()&&await sel.first().isVisible()){await sel.first().selectOption('4-4-2');}else await p.evaluate(()=>lpSetFormation('4-4-2'));await p.waitForTimeout(200);const ui=await p.evaluate(()=>({f:lpState.formation,s:lpState.slots}));ok(ui.f==='4-4-2'&&ui.s.gk===0&&/^st/.test(Object.keys(ui.s).find(k=>ui.s[k]===11))&&Object.keys(ui.s).length===3,'… über die Auswahl auf dem Bildschirm ('+J(ui)+')');
  await p.evaluate(()=>{lpState.slots={};lpState.subs=[];closeM('moLineup');});await p.waitForTimeout(300);
  // ── B: the season plan: several players on a place ──
  await p.evaluate(()=>{document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id));openSeasonLineup();});await p.waitForTimeout(500);
  const S=await p.evaluate(()=>{slpState.formation='4-2-3-1';slpState.customSlots=null;slpState.slots={lb:[4],dm1:[5,13],mr:[9],ml:[10],st:[11,12],cb1:[]};slpSetFormation('3-4-3');const a=JSON.stringify(slpState.slots);slpSetFormation('4-2-3-1');return [a,JSON.stringify(slpState.slots)];});const a=JSON.parse(S[0]),z=JSON.parse(S[1]);
  ok(J(a.lwb)==='[4]'&&J(a.st)==='[11,12]'&&J(a.rf)==='[9]'&&J(a.lf)==='[10]'&&!a.gk&&Object.values(a).some(x=>J(x)==='[5,13]')&&J(z.st)==='[11,12]'&&J(z.dm1||z.dm2)==='[5,13]',tag+', Saisonkader: Gruppen bleiben zusammen und auf ihrem Platz ('+S[0]+')');
  await p.evaluate(()=>{slpState.slots={st:[11,12],gk:[0,14]};slpRender();slpRemoveFromSlot('st',0);slpRemoveFromSlot('gk',1);slpRemoveFromSlot('gk',0);});ok(await p.evaluate(()=>JSON.stringify(slpState.slots))==='{"st":[12]}','… „✕“ nimmt einen vom Platz, ein leerer Platz ist leer');
  const no=await p.evaluate(()=>{const c0=window.confirm;window.confirm=()=>false;slpClearAll();const n=Object.keys(slpState.slots).length;window.confirm=c0;slpClearAll();return [n,Object.keys(slpState.slots).length];});ok(J(no)==='[1,0]','… „Gesamten Plan leeren“ fragt vorher');
  // filters and order of the list
  const L=await p.evaluate(()=>{const fs=[...document.querySelectorAll('#slp-roster-filter button')].map(x=>x.getAttribute('data-filter')),so=[...document.querySelectorAll('#slp-roster-sort button')].map(x=>x.getAttribute('data-sort'));slpState.slots={st:[11,12]};slpRender();const n=()=>document.querySelectorAll('#slp-roster [data-pi],#slp-roster .slp-rp,#slp-roster-list > *').length;const r={};fs.forEach(f=>{slpSetRosterFilter(f);r[f]=n()+(document.querySelector('#slp-roster-filter button.active')||{getAttribute:()=>''}).getAttribute('data-filter');});const o={};so.forEach(s=>{slpSetRosterSort(s);const e=document.querySelector('#slp-roster-list > *,#slp-roster .slp-rp');o[s]=e?e.innerText.replace(/\s+/g,' ').trim().slice(0,18):'';});return {fs,so,r,o,keep:[getUserPref('slpRosterFilter',''),getUserPref('slpRosterSort','')]};});
  ok(L.fs.length>=2&&L.so.length>=2&&L.fs.every(f=>L.r[f].endsWith(f))&&L.keep[0]===L.fs[L.fs.length-1]&&L.keep[1]===L.so[L.so.length-1],'… Filter und Reihenfolge der Liste, gemerkt ('+J(L.r)+' '+J(L.o)+')');
  ok(!errs.length,tag+': keine Fehler '+errs.join(' | '));await c.close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
