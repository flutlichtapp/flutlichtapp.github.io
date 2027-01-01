// „Wechsel“ beim Turnier (1.2.196, Artem 01.01.: „а что, если на турнир больше, чем 2 состава? или пары еще не
// определены?“): ohne feste Paare reicht die linke Seite, gewechselt wird mit zwei Tipps; mehr als zwei Fünfer: ein
// dritter, vierter Mann je Platz, am Computer nebeneinander; der Knopf steht während des Turniers immer in der Übersicht.
// node tools/tests/t_wechsel196.js [index.html]
const {chromium}=require('playwright');const {open}=require('./winter.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
// 0 Jan TW, 1 Ali, 2 Tom, 3 Max, 4 Finn, 5 Noah, 6 Leon, 7 Jonas, 8 Emil, 9 Ben, 10 Luca, 11 Paul, 12 Mats …
const prep=o=>{const D=cd(),n=i=>D.players[i].name;insertSorted(D,{date:'So 03.01',month:moFromDisp('So 03.01'),type:'match',homeAway:'away',label:'Hallencup Lindenau',time:'10:00',duration:240,mk:'tur',location:'Sporthalle Lindenau',comments:[]});const si=D.sessions.findIndex(x=>x.mk==='tur'),s=D.sessions[si];
 const f=D.players.map((q,i)=>q.pos==='TW'?-1:i).filter(i=>i>=0),who=[D.players.findIndex(q=>q.pos==='TW'),...f.slice(0,o.n)];D.players.forEach((q,i)=>{q.s[si]=who.includes(i)?(o.run?1:4):0;q.ay[si]=null;});s.squad={p:who.map(n),out:[],meet:'09:00',where:'Bahnhof',t:Date.now()-36e5*5,by:'Kai'};
 G=_padPlayerArrays(sanitizeG(JSON.parse(JSON.stringify(G))));G.auditLog=[];undoStack.length=0;hxGo('home');render();return {si,f};};
(async()=>{const b=await chromium.launch();
 for(const o of [{phone:true},{w:1366,h:768}]){const ph=!!o.phone,tag=ph?'Handy: ':'PC: ';let p,si,f;
  const w=ms=>p.waitForTimeout(ms||200),txt=s=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>e.innerText.replace(/[\s\u00a0]+/g,' ').trim()).join(' | '),s);
  const tap=async l=>{const x=typeof l==='string'?p.locator(l).locator('visible=true').first():l;await x.scrollIntoViewIfNeeded();if(ph)await x.tap();else await x.click();await w(80);},put=i=>tap('#wp-f-'+f[i]),cell=(k,j)=>tap(`#wp-${k}-${j}`);
  const tab=()=>p.evaluate(()=>[...document.querySelectorAll('.wp-r')].map(r=>{const c=[...r.children],t=e=>[...e.querySelectorAll('.wp-p b')].map(x=>x.textContent).join('+');return t(c[0])+'>'+t(c[2]);}).slice(1).join(' ')),mark=()=>p.evaluate(()=>{const e=document.querySelector('.wp-e.to,.wp-p.to,.wp-p.sel');return e?e.id.slice(3):'';});
  const nm=i=>p.evaluate(i=>getDisplayName(cd().players[i]),f[i]),start=async(when,q)=>{if(p)await p.context().close();p=await open(b,when,Object.assign({who:'Ole Test'},o));const r=await p.evaluate(prep,q);si=r.si;f=r.f;await w(400);};
  // ══ in the hall, nobody in the table yet ══
  await start('2027-01-03T12:00:00+01:00',{n:10,run:1});const N=[];for(let i=0;i<10;i++)N.push(await nm(i));
  const hb=await p.evaluate(()=>[...document.querySelectorAll('.hx-a-hero .hx-btn')].map(x=>[x.innerText.replace(/\s+/g,' ').trim().split(' ')[0],Math.round(x.getBoundingClientRect().top),x.scrollWidth<=x.clientWidth+1]));
  ok(hb.map(x=>x[0]).join()==='Anwesenheit,Ergebnisse,Wechsel'&&hb.every(x=>x[2])&&(!ph||new Set(hb.map(x=>x[1])).size===1),tag+'während des Turniers führt die Übersicht zum Wechseln, auch wenn noch nichts eingeteilt ist '+J(hb));
  await tap(p.locator('.hx-a-hero .hx-btn').nth(2));await w(250);ok(await p.evaluate(()=>_sbTab==='w')&&/Ohne feste Paare reicht die linke Seite\./.test(await txt('.wp-in'))&&await mark()==='p1-0',tag+'… und sagt gleich, dass feste Paare nicht sein müssen');
  // the left side first: one tap on the left, then it goes on down by itself
  const way=[];await put(0);way.push(await mark());ok(/^Kein fester Partner\? Dann tippe links auf den nächsten Platz\.$/.test(await txt('.wp-t')),tag+'der Erste steht, der Partner ist gefragt: es steht da, wie es ohne geht');
  await cell('p2',0);for(const i of [1,2,3]){await put(i);way.push(await mark());}
  ok(way.join()==='p1-1,p3-0,p4-0,p1-1'&&await tab()===N.slice(0,4).map(x=>x+'>').join(' '),tag+'einmal links getippt: es geht links weiter, fünf Tipps für die vier '+way.join()+' · '+await tab());
  ok(/^Ohne feste Paare wechselst du so: erst den Spieler auf dem Feld antippen, dann den, der reinkommt\.$/.test(await txt('.wp-t'))&&/^Noch frei 6 /.test(await txt('.wp-f'))&&await p.locator('.wp-x').count()===0,tag+'die linke Seite ist voll: so wird gewechselt');
  await cell('p2',0);await put(5);ok(await tab()===[N[0],N[5],N[2],N[3]].map(x=>x+'>').join(' ')&&(await txt('.wp-f')).includes(N[1]),tag+'zwei Tipps: '+N[5]+' kommt für '+N[1]+', der ist wieder frei');
  await p.evaluate(()=>sbClose());await p.evaluate(si=>openSessFromMain(si),si);await w(400);const c=await txt('.wp-card');
  ok(c.includes(`${N[0]} ${N[5]} ${N[2]} ${N[3]} Bank: `)&&!/Noch frei|⇄/.test(c),tag+'die Karte im Fenster: vier auf dem Feld, die anderen auf der Bank: '+c);
  // three line-ups one after the other: after the left side the bench from the top, then the third ones
  await p.evaluate(si=>{closeM('moSession2');delete cd().sessions[si].tur;turWpOpen(si);},si);await w(300);await cell('p1',0);const w3=[];for(let i=0;i<9;i++){await put(i);w3.push(await mark());}
  ok(w3.join()==='p2-0,p3-0,p4-0,p1-1,p2-1,p3-1,p4-1,p1-2,p2-2'&&await tab()===`${N[0]}>${N[4]}+${N[8]} ${N[1]}>${N[5]} ${N[2]}>${N[6]} ${N[3]}>${N[7]}`,tag+'Vierer für Vierer geht auch: erst die linke Seite, dann die Bank von oben, dann die Dritten '+w3.join());
  // ══ the first one plays through: nobody is led back to him ══
  await p.evaluate(si=>{sbClose();delete cd().sessions[si].tur;turWpOpen(si);},si);await w(300);await put(0);await cell('p2',0);await put(1);await cell('p2',1);await put(4);const w2=[await mark()];for(const i of [2,5]){await put(i);w2.push(await mark());}
  ok(w2.join()==='p3-0,p3-1,p4-0'&&await tab()===`${N[0]}> ${N[1]}>${N[4]} ${N[2]}>${N[5]} >`,tag+'einer ohne Partner: danach geht es Paar für Paar weiter '+w2.join()+' · '+await tab());
  await put(3);await put(6);ok(await mark()==='p1-1'&&/^Noch frei 3 /.test(await txt('.wp-f')),tag+'… sind alle anderen Plätze voll, ist seiner dran');
  ok(await p.evaluate(()=>{sbTab('g');sbTab('w');return true;})&&await mark()==='p1-1',tag+'Reiter hin und zurück');
  // ══ more than two line-ups: twelve for four places ══
  await start('2027-01-02T10:00:00+01:00',{n:12});await p.evaluate(si=>turWpOpen(si),si);await w(300);for(let i=0;i<12;i++)await put(i);const M=[];for(let i=0;i<12;i++)M.push(await nm(i));
  ok(await tab()===[0,2,4,6].map((i,k)=>`${M[i]}>${M[i+1]}+${M[8+k]}`).join(' ')&&await p.locator('.wp-f').count()===0,tag+'drei Vierer: zwölf Tipps, drei je Platz: '+await tab());
  ok(/^Alle eingeteilt\. ⇄ holt den Ersten von der Bank aufs Feld\. Zwei Spieler nacheinander antippen tauscht ihre Plätze\.$/.test(await txt('.wp-t')),tag+'… der Satz darunter erklärt die Reihenfolge');
  const pos=await p.evaluate(()=>{const e=document.getElementById('sb-body'),r=[...document.querySelectorAll('#wp-p1-1,#wp-p1-2')].map(x=>x.getBoundingClientRect());return {same:Math.abs(r[0].top-r[1].top)<2,w:Math.min(r[0].width,r[1].width),h:Math.min(r[0].height,r[1].height),over:e.scrollWidth-e.clientWidth,scroll:e.scrollHeight-e.clientHeight,cut:[...document.querySelectorAll('.wp-m b')].some(x=>x.scrollWidth>x.clientWidth+1)};});
  ok(pos.same===!ph&&pos.w>=70&&pos.h>=44&&pos.over<=0&&!pos.cut&&(ph||pos.scroll<=1),tag+(ph?'untereinander':'nebeneinander, ohne zu scrollen')+' '+J(pos));
  await tap('#wp-x-p1');ok((await tab()).startsWith(`${M[1]}>${M[8]}+${M[0]} `),tag+'⇄: der Erste von der Bank ist drauf, der andere stellt sich hinten an');await tap('#wp-x-p1');await tap('#wp-x-p1');
  // a fourth one; a place is tapped: the small „+“ stands at the end of the row
  await p.evaluate(si=>{const D=cd(),q=D.players.find((x,i)=>x&&x.pos!=='TW'&&x.s[si]===0&&!x.trial&&!x.gone);q.s[si]=4;D.sessions[si].squad.p.push(q.name);window.__q=D.players.indexOf(q);sbRender();},si);await w();await tap('#wp-f-'+await p.evaluate(()=>__q));ok(/^[^ ]+>[^+ ]+\+[^+ ]+\+[^+ ]+ /.test(await tab()),tag+'13 Feldspieler: ein vierter Mann, dort, wo am wenigsten sind: '+await tab());
  await cell('p1',0);const pl=await p.evaluate(()=>{const r=[...document.querySelectorAll('.wp-r')][1].children[2],x=[...r.querySelectorAll('.wp-p')].map(e=>e.getBoundingClientRect()),z=r.querySelector('.wp-e.s').getBoundingClientRect(),e=document.getElementById('sb-body');return {n:x.length,right:Math.max(...x.map(a=>a.right))<=z.left+1,w:Math.min(...x.map(a=>a.width)),over:e.scrollWidth-e.clientWidth};});ok(pl.n===3&&(ph||pl.right)&&pl.w>=60&&pl.over<=0,tag+'… ein Platz angetippt: das „+“ steht am Ende der Zeile '+J(pl));await cell('p1',0);
  // somebody is missing: he is still named
  await p.evaluate(si=>{const D=cd(),n=D.sessions[si].tur.wp.p2[1];D.players.find(q=>q.name===n).s[si]=0;sbRender();},si);await w();ok(/ fehlt$/.test(await txt('.wp-p.off'))&&await p.evaluate(()=>{const e=document.getElementById('sb-body');return e.scrollWidth<=e.clientWidth;}),tag+'sagt einer ab, steht es auch in der engen Zeile: '+await txt('.wp-p.off'));
  ok(!p.errs.length,tag+'keine Fehler '+p.errs.join(' | '));await p.context().close();p=null;}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
