// Das neue Aussehen der Fenster (1.2.198, Artem 01.01.: „Улучши дизайн“): Termin, Spieler, Trainer, Einstellungen, Kader,
// kleine Fenster. Was gleich bleiben soll: höchstens EIN gelber Knopf im Kopf, der Kopf zeigt, was unten eingetragen wird,
// keine Großbuchstaben-Etiketten, keine bunten Zeichen, „Nur ansehen“ ohne Stift. Alle Namen erfunden.
// node tools/tests/t_design198.js [index.html]
const {chromium}=require('playwright');const {open}=require('./winter.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
// every visible text below a node: capitals by style, and signs that are pictures
const SCAN=sel=>{const r=document.querySelector(sel);if(!r)return {n:0,up:['fehlt: '+sel],em:[]};const w=document.createTreeWalker(r,4),up=new Set(),em=new Set();let n=0,x;
 while(x=w.nextNode()){const s=x.textContent.trim(),e=x.parentElement;if(!s||!e.getClientRects().length||/^(SCRIPT|STYLE|OPTION)$/.test(e.tagName))continue;const c=getComputedStyle(e);if(c.visibility==='hidden')continue;n++;
  if(c.textTransform==='uppercase'&&/[a-zäöü]{3}/.test(s))up.add(s.slice(0,40));const m=s.match(/[\u231a-\u23ff\u2600-\u26ff\u2705\u270e\u2728\u274c\u2753-\u2757\u2795\u{1f300}-\u{1faff}]/gu);if(m)em.add(m.join('')+' '+s.slice(0,40));}
 return {n,up:[...up],em:[...em]};};
const clean=async(p,sel,msg)=>{const r=await p.evaluate(SCAN,sel);ok(r.n>3&&!r.up.length&&!r.em.length,msg+': nichts in Großbuchstaben, keine bunten Zeichen ('+r.n+' Texte'+(r.up.length?'; groß: '+r.up.slice(0,4).join(' | '):'')+(r.em.length?'; Zeichen: '+r.em.slice(0,4).join(' | '):'')+')');};
const IX=(p,d)=>p.evaluate(d=>cd().sessions.findIndex(s=>s.date===d),d);
const shut=p=>p.evaluate(()=>{document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id));});
const YEL='rgb(242, 194, 48)';
(async()=>{const b=await chromium.launch();const NOW='2027-01-08T10:00:00+01:00';
 for(const o of [{w:1366,h:768},{phone:true},{phone:true,night:true}]){const ph=!!o.phone,tag=ph?(o.night?'Handy, Nacht: ':'Handy: '):'PC: ';const p=await open(b,NOW,o);const w=ms=>p.waitForTimeout(ms||250);
  await p.evaluate(()=>{window.__q=[];window.confirm=t=>{__q.push(t);return true;};window.alert=t=>{__q.push(t);};G.trainers=[{id:'t1',name:'Ole Test',teams:['U19'],role:'Trainer',phone:'0170 555',email:'ole@test.de',since:'2026-07-01'},{id:'t2',name:'Kai',teams:['U19']}];render();});
  const head=()=>p.evaluate(Y=>{const h=document.querySelector('#moSession2 .wn-head'),v=e=>e&&e.getClientRects().length>0,T=q=>{const e=h.querySelector(q);return e?e.textContent.replace(/\s+/g,' ').trim():'';};
   return {n:T('#ss-name'),d:T('#ss-tile'),m:[...h.querySelectorAll('#ss-meta span')].filter(v).map(e=>e.textContent.trim()).filter(Boolean),t:T('#ss-title'),y:[...h.querySelectorAll('button,a')].filter(e=>v(e)&&getComputedStyle(e).backgroundColor===Y).map(e=>e.textContent.trim()||e.getAttribute('aria-label'))};},YEL);

  // ── 1. an event: the head ──
  const ma=await IX(p,'So 10.01'),tr=await IX(p,'Fr 08.01'),alt=await IX(p,'So 06.12');
  const label=await p.evaluate(i=>cd().sessions[i].label,ma);
  for(const [si,what] of [[ma,'Spiel in zwei Tagen'],[tr,'Training heute'],[alt,'gespieltes Spiel']]){await p.evaluate(i=>openSessStats(i),si);await w(300);const h=await head();ok(h.y.length<=1,tag+what+': höchstens ein gelber Knopf im Kopf ('+(h.y.join(' | ')||'keiner')+')');await clean(p,'#moSession2 .mob',tag+what);await shut(p);}
  await p.evaluate(i=>openSessStats(i),ma);await w(300);let h=await head();
  ok(h.n===label&&/10/.test(h.d)&&/Jan/.test(h.d)&&h.m.some(x=>/13:00/.test(x))&&h.t==='So 10.01 – '+label,tag+'Spiel: der Gegner groß, der Tag als Kachel, Zeit als Angabe; vorgelesen „'+h.t+'“ '+J(h.m));
  // ── the head follows the form ──
  await p.click('#ss-edit-toggle');await w();
  const gel=await head();ok(gel.y.length===1&&/Fertig|Bearbeiten/.test(gel.y[0]),tag+'beim Bearbeiten ist „Fertig“ der eine gelbe Knopf ('+J(gel.y)+')');
  const set=(q,v)=>p.evaluate(([q,v])=>{const e=document.querySelector(q);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},[q,v]);
  await p.evaluate(i=>{updSessLabel(i,'FC Neudorf');},ma);h=await head();ok(h.n==='FC Neudorf'&&/FC Neudorf$/.test(h.t),tag+'Gegner geändert: der Kopf sagt es sofort („'+h.n+'“)');
  await p.evaluate(i=>{updSessHA(i,'away');},ma);h=await head();ok(h.m.some(x=>/Auswärts/.test(x))&&!h.m.some(x=>/Heim/.test(x)),tag+'… auswärts auch '+J(h.m));
  await set('#ss-e-date','2027-01-09');await w(300);h=await head();ok(/9/.test(h.d)&&/Sa/.test(h.d)&&/^Sa 0?9\.01/.test(h.t),tag+'… und der Tag in der Kachel ('+h.d+', „'+h.t+'“)');
  await p.click('#ss-edit-toggle');await w(300);h=await head();ok(h.n==='FC Neudorf'&&await p.evaluate(()=>!document.querySelector('#ss-edit-toggle').classList.contains('active')&&document.getElementById('moSession2').classList.contains('open')),tag+'„Fertig“: das Fenster bleibt offen und zeigt das Neue');
  await shut(p);

  // ── 2. a player, a trainer ──
  await p.evaluate(()=>openPlayerStats(2));await w(300);await clean(p,'#moPlayer .mob',tag+'Spieler');
  ok(await p.evaluate(()=>{const n=document.getElementById('ps-name'),r=n.getBoundingClientRect(),c=document.querySelector('#moPlayer .wn-head').getBoundingClientRect();return r.width>40&&r.bottom<=c.bottom+1&&/rgb\(255, 255, 255\)/.test(getComputedStyle(n).color);}),tag+'Spieler: der Name steht weiß im Kopf');
  await p.evaluate(()=>openPlayerStatsExt());await w(300);await clean(p,'#moPlayerStatsExt .mob',tag+'Alle Statistiken');await shut(p);
  await p.evaluate(()=>openTrainerProfile(0));await w(300);await clean(p,'#moTrainerProfile .mob',tag+'Trainer');
  ok(await p.evaluate(()=>{const a=document.querySelectorAll('#moTrainerProfile .wn-act');return [...a].some(x=>/^tel:/.test(x.href))&&[...a].some(x=>/^mailto:/.test(x.href));}),tag+'Trainer: anrufen und schreiben mit einem Tipp');await shut(p);

  // ── 3. settings ──
  for(const s of ['konto','darstellung','benach','team','trainer','verein','verwaltung','daten']){await p.evaluate(s=>openSettings(s),s);await w(220);await clean(p,ph?'#moSettings .mob':'#moSettings .set-pane',tag+'Einstellungen, '+s);}
  if(ph)ok(await p.evaluate(()=>{const n=document.querySelector('#mobNav');if(!n)return false;const r=n.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+24);return innerHeight-r.top>50&&!!e&&n.contains(e);}),tag+'Einstellungen: die Leiste unten bleibt da');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tag+'… nichts ragt zur Seite hinaus');await shut(p);

  // ── 4. squad: the tools are in the head ──
  await p.evaluate(()=>{hxGo('team');switchTab('spieler');});await w(300);await clean(p,'#tab-spieler',tag+'Kader');
  const tools=await p.evaluate(Y=>{const v=e=>e.getClientRects().length>0;return [...document.querySelectorAll('#mgrTools button')].filter(v).map(e=>[(e.textContent.trim()||e.getAttribute('aria-label')||'').slice(0,40),getComputedStyle(e).backgroundColor===Y,e.getBoundingClientRect().top<90]);},YEL);
  ok(tools.filter(x=>x[1]).length===1&&tools.every(x=>x[2]),tag+'Kader: ein gelber Knopf, alle oben im Kopf '+J(tools.map(x=>x[0])));
  if(ph){await p.click('#btn-mgr-multi');await w();const mi=await p.evaluate(()=>[...document.querySelectorAll('#calxMenu .calx-mi')].map(e=>e.textContent.trim()));ok(mi.length===2&&/Link an die Mannschaft/.test(mi[0])&&/Mehrere auswählen/.test(mi[1]),tag+'„⋯“: Link und Auswahl '+J(mi.map(x=>x.slice(0,22))));
   await p.evaluate(()=>hxGo('home'));await w();ok(await p.evaluate(()=>{const m=document.getElementById('calxMenu');return !m||!m.getClientRects().length;}),tag+'… auf einer anderen Seite ist das Menü zu');}
  await shut(p);

  // ── 5. small windows ──
  await p.evaluate(()=>{hxGo('home');openEventTypeChooser(20270114);});await w();await clean(p,'#moEventTypeChooser .mob',tag+'Was möchtest du eintragen?');
  const cols=await p.evaluate(()=>[...document.querySelectorAll('#moEventTypeChooser .etc-b')].map(e=>getComputedStyle(e).backgroundColor));ok(cols.length===3&&new Set(cols).size===1,tag+'… drei Zeilen, eine Farbe');await shut(p);
  await p.evaluate(()=>openCalEvent(null,20270114));await w();await p.click('#ceTeilnHdr [data-sort="name"]');const ce=await p.evaluate(()=>({n:[...document.querySelectorAll('#ceTeilnList .ce-nm')].map(e=>e.textContent),on:[...document.querySelectorAll('#ceTeilnHdr .on')].map(e=>e.textContent),f:[...document.querySelectorAll('#ceTeilnList input')].slice(0,1).map(e=>Math.round(e.getBoundingClientRect().width))[0]}));
  ok(ce.n.length>10&&J(ce.n)===J([...ce.n].sort((a,c)=>a.localeCompare(c,'de')))&&J(ce.on)==='["Name ↑"]'&&ce.f===20,tag+'Neuer Termin: nach Namen sortiert, die Kästchen sind Kästchen '+J([ce.on,ce.f]));await clean(p,'#moCalEvent .mob',tag+'Neuer Termin');await shut(p);
  await p.evaluate(()=>openExportIcs());await w();const ex=await p.evaluate(()=>[...document.querySelectorAll('#moExportIcs .ics-pick label')].map(l=>{const i=l.querySelector('input').getBoundingClientRect(),r=l.getBoundingClientRect();return i.width<24&&i.left-r.left<20;}));ok(ex.length===4&&ex.every(Boolean),tag+'Kalender als Datei: Kästchen vorn, der Text daneben');await shut(p);
  await p.evaluate(()=>openGenSch());await w();const dow=await p.evaluate(()=>{const c=e=>getComputedStyle(e).backgroundColor;return [c(document.querySelector('#dowTr .sel')),c(document.querySelector('#dowMa .sel-m'))];});ok(dow[0]===dow[1],tag+'Saisonplan: gewählt ist gewählt, bei Training und Spiel gleich '+J(dow));await clean(p,'#moGenSch .mob',tag+'Saisonplan');await shut(p);
  // the toast: an icon and the words, long enough to read them
  const fl=await p.evaluate(async()=>{showSaveFlash('✓ Gespeichert');const e=[...document.querySelectorAll('.lp-save-flash')].pop();const a=[e.textContent.trim(),!!e.querySelector('svg')];showSaveFlash('⚠ Nur auf diesem Gerät gespeichert, die Verbindung fehlt gerade');const r=e.getBoundingClientRect();return [...a,e.textContent.trim(),!!e.querySelector('svg'),r.left>=0&&r.right<=innerWidth,Math.abs((r.left+r.right)/2-innerWidth/2)<2];});
  ok(J(fl)===J(['Gespeichert',true,'Nur auf diesem Gerät gespeichert, die Verbindung fehlt gerade',true,true,true]),tag+'Hinweis oben: Symbol und Worte, in der Mitte '+J(fl));

  // ── 6. the overview: who is missing, by name ──
  await p.evaluate(()=>{const i=cd().sessions.findIndex(s=>s.date==='Fr 08.01');cd().players.forEach((q,k)=>{if(!q.trial)q.s[i]=4;});cd().players[3].s[i]=0;cd().players[7].s[i]=2;render();hxGo('home');});await w(300);
  const out=await p.evaluate(()=>{const e=document.querySelector('.hx-a-hero .hx-out');return {v:!!e&&e.getClientRects().length>0,n:e?[...e.querySelectorAll('.hx-chip')].map(x=>x.title+' '+x.textContent.trim()):[],want:[3,7].map(i=>getDisplayName(cd().players[i]))};});
  ok(out.v===!ph&&J(out.n)===J(['Abgesagt '+out.want[0],'Entschuldigt '+out.want[1]]),tag+(ph?'Übersicht: auf dem Handy nur die Zahlen':'Übersicht: wer fehlt, steht mit Namen da '+J(out.n)));
  if(!ph){await p.locator('.hx-out .hx-chip').first().click();await w(300);ok(await p.evaluate(()=>document.getElementById('moPlayer').classList.contains('open')),tag+'… ein Name öffnet den Spieler');await shut(p);}

  // ── 7. looking only ──
  await p.evaluate(()=>{CU={name:'Vera Zuschau',role:'viewer',teams:['U19'],loginAt:Date.now()};applyRoleUI();render();});await w();
  await p.evaluate(i=>openSessStats(i),await IX(p,'Di 12.01'));await w(300);const r1=await p.evaluate(()=>{const v=q=>{const e=document.querySelector(q);return !!e&&e.getClientRects().length>0;};return [v('#ss-edit-toggle'),v('#ss-rollcall-wrap'),v('#ss-comm-add-btn'),v('#ss-name')];});ok(J(r1)==='[false,false,false,true]',tag+'„Nur ansehen“, Termin: kein Stift, nichts einzutragen '+J(r1));await shut(p);
  await p.evaluate(()=>openPlayerStats(2));await w(300);const r2=await p.evaluate(()=>{const v=q=>{const e=document.querySelector(q);return !!e&&e.getClientRects().length>0;};return [v('#ps-edit-toggle'),v('#ps-name')];});ok(J(r2)==='[false,true]',tag+'… Spieler: kein Stift '+J(r2));await shut(p);
  ok(!p.errs.length,tag+'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
