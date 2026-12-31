// In der Halle ohne Empfang (1.2.195, Generalprobe für den 3. Januar), mit der echten Firebase-Bibliothek: zwei Trainer,
// der eine ohne Netz. Anwesenheit, Ergebnisse und Wechselpaare kommen an, auch wenn das Handy die App beendet hat; was
// der andere inzwischen eingetragen hat, bleibt. Wechselpaare Zeile für Zeile: gefragt wird nur, wenn beide in derselben
// Zeile verschiedene Spieler haben, und dann mit Namen.
// node tools/tests/t_halle195.js [index.html]     braucht das Paket „firebase“ (npm install)
const {chromium}=require('playwright');const {Server,device,again,closed}=require('./realfb.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const w=ms=>new Promise(r=>setTimeout(r,ms)),upTo=async(f,ms)=>{const e=Date.now()+(ms||12000);for(;;){if(await f())return true;if(Date.now()>e)return false;await w(100);}};
const off=async(S,p)=>{S.net(p.name,false);await p.context().setOffline(true);await w(250);},on=async(S,p)=>{S.net(p.name,true);await p.context().setOffline(false);};
const chip=p=>p.evaluate(()=>{const e=document.getElementById('uqChip');return e&&e.classList.contains('on')?e.innerText.replace(/\s+/g,' '):'';}),act=p=>p.evaluate(()=>{_userActAt=Date.now();});
// 0 Jan · 1 Ali · 2 Tom · 3 Max · 4 Finn · 5 Noah · 6 Leon · 7 Jonas · 8 Emil · 9 Ben in the squad; Sa 07.11., the tournament is on
const prep=()=>{const D=G.db['U19__2026/27'],n=i=>D.players[i].name;insertSorted(D,{date:'Sa 07.11',month:moFromDisp('Sa 07.11'),type:'match',homeAway:'away',label:'Hallencup Lindenau',time:'09:00',duration:240,mk:'tur',location:'Sporthalle',comments:[]});const si=D.sessions.findIndex(s=>s.mk==='tur'),s=D.sessions[si];D.players.forEach((q,i)=>{while(q.s.length<D.sessions.length)q.s.push(3);q.s[si]=i<11?4:0;});
 s.squad={p:[0,1,2,3,4,5,6,7,8,9].map(n),out:[],meet:'08:00',where:'Bahnhof',t:Date.now()-864e5,by:'Ole Test'};s.tur={wp:{n:4,tw:[n(0)],p1:[n(1),n(2)],p2:[n(3),n(4)],p3:[n(5),n(6)],p4:[n(7),n(8)]},t:1,by:'Ole Test'};};
const dec=v=>v&&typeof v==='object'?(v.__arr?(Array.isArray(v.v)?v.v:Object.values(v.v||{})).map(dec):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,dec(x)]))):v;
const pairs=t=>t&&t.wp?['tw','p1','p2','p3','p4','p5'].map(k=>(t.wp[k]||[]).map(n=>String(n).split(' ')[0]).join('>')).filter(Boolean).join(' '):'';
(async()=>{const b=await chromium.launch(),S=new Server();let A=await device(b,S,'A',{first:true,phone:true,who:'Ole Test',prep});const B=await device(b,S,'B',{who:'Kai B.',phone:true});
 const si=await A.evaluate(()=>cd().sessions.findIndex(s=>s.mk==='tur')),tur=p=>p.evaluate(si=>JSON.parse(JSON.stringify(cd().sessions[si].tur||null)),si),srv=()=>dec((S.get('fcf_data/db/U19__2026__SL__27/sessions/v/'+si)||{}).tur),asks=p=>p.evaluate(()=>document.getElementById('moUq').classList.contains('open')?document.getElementById('uq-body').innerText.replace(/[\s\u00a0]+/g,' '):'');
 const g=(p,i)=>p.locator('#sb-body .tur-g').nth(i),stp=(p,i,side,k)=>g(p,i).locator('.tur-s').nth(side).locator('button').nth(k),tab=(p,k)=>p.locator(`#sb-tabs [data-t=${k}]`).tap(),done=async p=>{await p.locator('#sbOverlay .rc-fb-done').tap();await w(200);};
 ok(await upTo(async()=>pairs(await tur(B))==='Jan Ali>Tom Max>Finn Noah>Leon Jonas>Emil'),'zu Hause eingeteilt: der andere Trainer sieht die Paare');
 // ── with a network: both within a moment, each his own row ──
 await act(A);await act(B);await Promise.all([A.evaluate(si=>{turWpOpen(si);wpTurn('p1');},si),B.evaluate(si=>{turWpOpen(si);wpTurn('p4');},si)]);
 ok(await upTo(async()=>pairs(srv())==='Jan Tom>Ali Max>Finn Noah>Leon Emil>Jonas'&&pairs(await tur(A))===pairs(srv())&&pairs(await tur(B))===pairs(srv())),'mit Empfang, beide im selben Augenblick: beide Wechsel gelten, bei beiden ('+pairs(srv())+')');
 await A.evaluate(()=>wpTurn('p1'));await w(1500);await B.evaluate(()=>{wpTurn('p4');sbClose();});await w(1500);await A.evaluate(()=>sbClose());await w(2200);
 // ── no reception in the hall for Ole: attendance, the first game, two changes; the phone closes the app ──
 await off(S,A);await act(A);await A.evaluate(si=>rcOpen(si),si);await w(300);await A.locator('#rcOverlay button',{hasText:'Rest anwesend'}).tap();await w(200);await A.locator('#rcOverlay button',{hasText:'Fertig'}).tap();await w(300);
 await A.evaluate(si=>sbOpen(si),si);await w(300);await g(A,0).locator('.tur-o').fill('SV Westfeld');await stp(A,0,0,1).tap();await stp(A,0,0,1).tap();await stp(A,0,1,1).tap();await g(A,0).locator('select').selectOption({index:3});await w(200);await tab(A,'w');await w(150);await A.locator('#wp-x-p1').tap();await w(120);await A.locator('#wp-x-p3').tap();await w(150);await done(A);
 ok(await upTo(async()=>/Einträge warten auf Empfang/.test(await chip(A))),'ohne Empfang: die App sagt, dass etwas wartet („'+await chip(A)+'“)');
 A=await again(S,A,{who:'Ole Test'});let t=await tur(A);ok(t.g&&t.g.length===1&&t.g[0].f===2&&t.g[0].sc.length===1&&pairs(t)==='Jan Tom>Ali Max>Finn Leon>Noah Jonas>Emil'&&await A.evaluate(si=>cd().players.slice(0,10).every(q=>q.s[si]===1),si),'App geschlossen und ohne Empfang wieder geöffnet: Anwesenheit, Ergebnis und Wechsel sind da');
 // ── meanwhile Kai, with a network: the second game, a change of his own, and the same as Ole in the third row ──
 await act(B);await B.evaluate(si=>sbOpen(si,'g'),si);await w(300);await g(B,0).locator('.tur-o').fill('TuS Lindenau II');await stp(B,0,0,0).tap();await stp(B,0,1,1).tap();await w(200);await tab(B,'w');await w(150);await B.locator('#wp-x-p2').tap();await w(120);await B.locator('#wp-x-p3').tap();await w(120);await B.locator('#wp-x-p3').tap();await w(200);await done(B);await w(1700);
 await on(S,A);ok(await upTo(async()=>(srv().g||[]).length===2&&pairs(srv())==='Jan Tom>Ali Finn>Max Leon>Noah Jonas>Emil'),'wieder Empfang: beide Spiele und die Wechsel von beiden sind am Server ('+pairs(srv())+')');
 ok(await upTo(async()=>J(await tur(A))===J(await tur(B)))&&await B.evaluate(si=>cd().players.slice(0,10).every(q=>q.s[si]===1),si),'… und auf beiden Handys, die Anwesenheit auch');await w(1500);ok(await asks(A)==='','… ohne Rückfrage');
 // ── both have put somebody else in the same row ──
 await w(1500);await off(S,A);await act(A);await A.evaluate(si=>{turWpOpen(si);wpCell('p1',1);wpPut(9);sbClose();},si);await w(2200);ok(pairs(await tur(A)).startsWith('Jan Tom>Ben '),'Ole ohne Empfang: Ben statt Ali');
 await act(B);await B.evaluate(si=>{turWpOpen(si);wpCell('p1',1);wpOut();sbClose();},si);await w(1800);ok(pairs(await tur(B)).startsWith('Jan Tom Finn>Max'),'Kai inzwischen: Ali heraus');for(let i=0;i<4;i++)await A.clock.runFor(8000);
 await on(S,A);await upTo(async()=>!!await asks(A));const q=await asks(A);ok(/Turnier Sa 07\.11 Wechselpaare Deins Tom ⇄ Ben Inzwischen Tom( |$)/.test(q)&&!/dein Eintrag|anderer Eintrag/.test(q),'jetzt fragt die App, mit Namen: „'+q+'“');
 ok(await A.evaluate(()=>{const e=document.querySelector('#moUq .mob');return e.scrollWidth<=e.clientWidth+1&&[...document.querySelectorAll('#uq-body .uq-c button')].every(z=>z.scrollWidth<=z.clientWidth+1);}),'… und es passt auf das Handy');
 await A.evaluate(()=>{uqSet(0,true);uqSave();});ok(await upTo(async()=>pairs(srv()).startsWith('Jan Tom>Ben ')&&pairs(await tur(B))===pairs(srv())),'… „Deins“ gewählt: gilt bei beiden');
 // ── the rule itself ──
 const m=await A.evaluate(()=>{const o={n:4,tw:['J'],p1:['a','b'],p2:['c','d'],p3:['e','f']},x=(n,c,z)=>_wpMix(z===undefined?o:z,n,c),W=(...k)=>Object.assign({},o,...k),S=JSON.stringify;return {
  mine:S(x(W({p1:['b','a']}),o)),theirs:S(x(o,W({p2:['d','c']}))),both:S(x(W({p1:['b','a']}),W({p2:['d','c'],n:5}))),order:S(x(W({p1:['b','a']}),W({p1:['','a','b']}))),gone:S(x({n:4,tw:['J'],p1:['a','b'],p2:['c','d']},W({p1:['b','a']}))),
  ask:[x(W({p1:['a','x']}),W({p1:['a','y']})),x(W({n:5}),W({n:3})),x({n:4,p1:['a','b']},{n:4,p1:['c','d']},null),x(W({p1:['a','g']}),W({p2:['c','g']})),x(null,o)]};});
 ok(m.mine==='{"tw":["J"],"p1":["b","a"],"p2":["c","d"],"p3":["e","f"],"n":4}'&&/"p2":\["d","c"\]/.test(m.theirs)&&/"p1":\["b","a"\],"p2":\["d","c"\]/.test(m.both)&&/"n":5/.test(m.both),'Regel: jede Zeile von dem, der sie angefasst hat, das Format auch');
 ok(/"p1":\["","a","b"\]/.test(m.order)&&!/p3/.test(m.gone)&&/"p1":\["b","a"\]/.test(m.gone),'… dieselben Spieler, nur anders herum: der Stand, den die anderen sehen; eine geleerte Zeile bleibt leer');ok(m.ask.every(v=>v===null),'… andere Spieler, ein anderes Format oder einer an zwei Stellen: gefragt '+J(m.ask));
 ok(!A.errs.length&&!B.errs.length,'keine Fehler '+[...A.errs,...B.errs].join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message.slice(0,600));process.exit(1);});
