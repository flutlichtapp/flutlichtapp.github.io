// Nicht mehr dabei (1.2.196, Artem 01.01.: „в календаре отображаются др тех, кто уже Nicht mehr dabei“): kein Geburtstag
// im Kalender (Computer, Handy, Datei), nicht unter den Teilnehmern eines neuen Termins, nicht „verfügbar“ beim Kader.
// Wer erst später geht, hat bis dahin alles. Am Ende ein Gang durch alle Seiten, auf denen es um heute und morgen geht.
// node tools/tests/t_weg196.js [index.html]
const {chromium}=require('playwright');const {open,fill}=require('./winter.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
// Zacharias and Ypsilon have left, Xaver and Willi leave on 31.01.; Noah stays. Fri 08.01.2027
const prep=()=>{const P=cd().players,set=(i,n,g,bd)=>{const q=P[i];q.name=n;delete q.shortname;if(g)q.gone=g;q.birthdate=bd;q.phone='0151 1';q.note='Notiz';};P.forEach((q,i)=>{q.birthdate='2008-08-'+String(i+1).padStart(2,'0');});
 set(13,'Zacharias Weg','2026-12-10','2008-01-08');set(10,'Ypsilon Fort','2026-10-20','2008-01-10');set(12,'Xaver Bald','2027-01-31','2008-05-20');set(14,'Willi Bald','2027-01-31','2008-01-30');P[5].birthdate='2008-01-12';};
(async()=>{const b=await chromium.launch();
 for(const o of [{w:1366,h:768},{phone:true}]){const ph=!!o.phone,tag=ph?'Handy: ':'PC: ';const p=await open(b,'2027-01-08T17:00:00+01:00',Object.assign({who:'Ole Test'},o));await p.evaluate(prep);await p.evaluate(fill);
  const w=ms=>p.waitForTimeout(ms||250),T=s=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/[\s\u00a0]+/g,' '):'';},s);
  // ══ the calendar ══
  await p.evaluate(()=>{_maSelectedSi=null;render();hxGo('cal');});await w(400);
  if(!ph){const jan=await T('#cal-content');ok(/Noah \(19\)/.test(jan)&&/Willi \(19\)/.test(jan)&&!/Zacharias|Ypsilon/.test(jan),tag+'Januar: wer weg ist, hat keinen Geburtstag mehr, wer erst am 31. geht, schon');
   await p.evaluate(()=>{cd().players[14].birthdate='2008-01-31';renderCalendar();});await w();ok(!/Willi/.test(await T('#cal-content')),tag+'… am Tag, an dem er geht, nicht mehr');
   await p.evaluate(()=>{for(let i=0;i<4;i++)calNavMonth(1);});await w();const mai=await T('#cal-content');ok(!/Xaver/.test(mai)&&/20/.test(mai),tag+'Mai: Xaver ist dann nicht mehr dabei');
   await p.evaluate(()=>{for(let i=0;i<7;i++)calNavMonth(-1);});await w();ok(!/Zacharias|Ypsilon/.test(await T('#cal-content')),tag+'auch in den Monaten davor steht keiner von ihnen');await p.evaluate(()=>{cd().players[14].birthdate='2008-01-30';});}
  else{const l=await T('#cal-content');ok(/Noah wird 19/.test(l)&&/Willi wird 19/.test(l)&&!/Zacharias|Ypsilon|Xaver/.test(l),tag+'Liste: nur, wer an dem Tag dabei ist');
   ok(await p.evaluate(()=>{const c=[...document.querySelectorAll('#cal-content .calm-card')];return c.length>10&&c.every(x=>x.children.length>0);}),tag+'… und keine leere Woche, in der nur sein Geburtstag stand');
   await p.evaluate(()=>{const P=cd().players;P[12].gone='';renderCalendar();});await w();ok(/Xaver wird 19/.test(await T('#cal-content')),tag+'… bleibt er doch, ist er wieder da');await p.evaluate(()=>{cd().players[12].gone='2027-01-31';});}
  // ══ the file for the phone's own calendar ══
  const ics=await p.evaluate(()=>generateICS({birthdays:true}).replace(/\r\n /g,'')),ev=n=>(ics.split('BEGIN:VEVENT').find(x=>x.includes(n))||'');
  ok(!/Zacharias|Ypsilon/i.test(ics)&&/RRULE:FREQ=YEARLY\r\n/.test(ev('Noah'))&&/RRULE:FREQ=YEARLY;UNTIL=20270130\r\n/.test(ev('Xaver')),tag+'Kalenderdatei: wer weg ist, fehlt; wer geht, nur bis dahin '+J((ev('Xaver').match(/RRULE.*/)||[''])[0].trim()));
  // ══ a new event: who can take part ══
  await p.evaluate(()=>{closeM('moCalendar');openCalEvent(null,20270115);});await w();let l=await T('#ceTeilnList');ok(!/Zacharias|Ypsilon/i.test(l)&&/Xaver/i.test(l)&&/Noah/i.test(l),tag+'neuer Termin: Teilnehmer ohne die, die weg sind');
  const kept=await p.evaluate(()=>{closeM('moCalEvent');getCalEvents().push({id:'cevX',date:'Sa 05.12',name:'Weihnachtsfeier',players:[5,13]});openCalEvent('cevX');const t=document.getElementById('ceTeilnList').innerText,c=(document.querySelector('#ceTeilnList input[data-pi="13"]')||{}).checked,y=!!document.querySelector('#ceTeilnList input[data-pi="10"]');ceSortBy('name');saveCalEvent();return [/Zacharias/i.test(t),c,y,getCalEvents().find(e=>e.id==='cevX').players];});
  ok(J(kept)==='[true,true,false,[5,13]]',tag+'… bei einem Termin, bei dem er war, bleibt er stehen '+J(kept));
  // ══ the squad of the next match ══
  const si=await p.evaluate(()=>{const D=cd(),si=D.sessions.findIndex(s=>s.type==='match'&&dispToSortKey(s.date)>todaySK());[10,13].forEach(i=>{D.players[i].s[si]=4;D.players[i].ay[si]=0;});openSessFromMain(si);return si;});await w(400);l=await T('#ss-sq-wrap .sqd-out');
  ok(/^Verfügbar, nicht im Kader: |^Zugesagt, nicht im Kader: /.test(l)&&!/Zacharias|Ypsilon/.test(l)&&/Ali/.test(l),tag+'Kader: „nicht im Kader“ nennt nur, wer noch da ist ('+l.slice(0,60)+')');
  // ══ every page about today and tomorrow ══
  const seen=[],look=async k=>{await w(300);const r=await p.evaluate(()=>{const o=new Set(),t=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=t.nextNode()){if(!/Zachar|Ypsil/i.test(n.data))continue;const e=n.parentElement;if(!e||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;o.add(n.data.trim().slice(0,60));}return [...o];});if(r.length)seen.push(k+': '+r.join(', '));};
  const go=async(k,f,a)=>{await p.evaluate(`(${f.toString()})(${a===undefined?'':a})`);await look(k);},zu=()=>p.evaluate(()=>{document.querySelectorAll('.mo.open').forEach(m=>{try{closeM(m.id);}catch(e){}});});await zu();
  await p.evaluate(()=>{[10,13].forEach(i=>{const q=cd().players[i];delete q.seen;q.ziele=[{id:'z'+i,t:Date.parse('2026-09-10'),txt:'Kopfball',bis:1,st:0}];q.cards=[];let n=0;cd().sessions.forEach((s,si)=>{if(s.type==='match'&&n<4&&q.s[si]===1){q.cards[si]='y';n++;}});});render();});
  await go('Übersicht',()=>{window._hxFlagsAll=true;hxGo('home');homeRender();});await go('Glocke',()=>{const q=[...document.querySelectorAll('[onclick^="hxNotif("]')].find(x=>x.getClientRects().length);hxNotif(q,null);});await p.evaluate(()=>{const n=document.querySelector('.notif-panel.open,#notifPanel.open');if(n)n.classList.remove('open');});
  await go('Anwesenheit',()=>hxGo('table'));for(const q of ['heute','Training','Spiel'])await go('Termin '+q,i=>{hxGo('home');openSessFromMain(i);},await p.evaluate(q=>{const t=todaySK();return cd().sessions.findIndex(s=>{const k=dispToSortKey(s.date);return q==='heute'?k===t:k>t&&(s.type==='match')===(q==='Spiel');});},q));await zu();
  await go('Anwesenheit erfassen',()=>rcOpen(cd().sessions.findIndex(s=>dispToSortKey(s.date)===todaySK())));await p.evaluate(()=>{try{rcClose();}catch(e){}});await go('Kader festlegen',i=>squadOpen(i),si);await zu();await go('Spieltag',i=>openLineupPlanner(i),si);await zu();
  await go('Kader',()=>openTeamMgr('spieler'));await go('Ziele',()=>openTeamMgr('ziele'));await go('Saisonkader',()=>openSeasonLineup());await go('Status',()=>slpOpenStatusList());await zu();await go('Kadertiefe',()=>{openSeasonLineup();depthOpen();});await zu();await go('Wochenbericht',()=>hxGo('week'));await zu();
  ok(!seen.length,tag+'auf keiner Seite, auf der es um heute und morgen geht, steht einer von ihnen '+seen.join(' | '));ok(!p.errs.length,tag+'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
