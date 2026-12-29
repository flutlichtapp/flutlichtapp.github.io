// Zeichenbrett im Trainingsplaner: zeichnen, auswählen, verschieben, drehen, kopieren,
// Tasten, Menü (Rechtsklick, langes Drücken), Rückgängig, Bild. Mit echten Klicks auf
// das Feld. Die alten Tests (t_dg*) gingen am 11.11. verloren; danach lief das Brett
// in keinem Test. Ohne Firebase (lokal gespeichert).
// node tools/tests/t_brett185.js [index.html]
const fs=require('fs');const {chromium}=require('playwright');const {NOW,setupTrainer,HTML}=require('./fx.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
(async()=>{const b=await chromium.launch();
 const open=async vp=>{const ph=vp.width<500;const c=await b.newContext({viewport:vp,isMobile:ph,hasTouch:ph,timezoneId:'Europe/Berlin',locale:'de-DE',acceptDownloads:true});await c.route(/^https?:/,r=>r.abort());const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.clock.install({time:NOW});await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(`(${setupTrainer.toString()})({})`);await p.clock.resume();
  await p.evaluate(async()=>{G.pubCleanedAt=1;window.__s=cd().sessions.findIndex(s=>s.date==='Di 10.11');await tplOpen(window.__s);tplStdClear();tplAddBlock();tplSetF('title','Rondo');tplAddBlock();tplSetF('title','Spielform');tplSelect(0);});await p.waitForTimeout(400);return p;};
 const it=p=>p.evaluate(()=>_dgItems(_tplCur().dia).map(x=>JSON.parse(JSON.stringify(x))));const sel=p=>p.evaluate(()=>_dgSelIdx().slice().sort((a,b)=>a-b).join());
 // a point of the field (640 × 400) on the screen
 const at=(p,x,y)=>p.evaluate(([x,y])=>{const s=document.getElementById('dgSvg');const r=s.getBoundingClientRect();return [r.left+x/640*r.width,r.top+y/400*r.height];},[x,y]);
 const near=(a,b,d)=>Math.abs(a-b)<=(d||2);

 // ── A: computer ──
 {const p=await open({width:1440,height:1000});await p.evaluate(()=>document.getElementById('dgSvg').scrollIntoView({block:'center'}));const w=ms=>p.waitForTimeout(ms||80);
  const click=async(x,y,o)=>{const [a,c]=await at(p,x,y);await p.mouse.move(a,c);await p.mouse.click(a,c,o);await w();};
  const drag=async(x1,y1,x2,y2)=>{const [a,c]=await at(p,x1,y1),[d,e]=await at(p,x2,y2);await p.mouse.move(a,c);await p.mouse.down();await p.mouse.move((a+d)/2,(c+e)/2,{steps:3});await p.mouse.move(d,e,{steps:3});await p.mouse.up();await w();};
  const tool=async k=>{await p.click('#dgWrap .dg-tb[data-tool="'+k+'"]');await w(50);};
  await tool('pa');await click(100,100);await click(200,100);await tool('pb');await click(300,100);await tool('c');await click(100,300);await tool('b');await click(120,120);let I=await it(p);
  ok(I.length===5&&J(I.slice(0,3).map(x=>[x.k,+x.n]))==='[["a",1],["a",2],["b",1]]'&&near(I[1].x,200)&&near(I[1].y,100)&&I[3].t==='c'&&I[4].t==='b','Zeichnen: zwei Spieler A mit Nummer, einer B, Hütchen, Ball – wo geklickt wurde ('+I.map(x=>x.t+(x.k||'')+(x.n||'')).join(' ')+')');
  await tool('pass');await drag(100,150,300,150);await tool('z');await drag(400,200,560,330);await tool('row');await drag(80,360,320,360);await tool('pass');await click(500,60);I=await it(p);
  ok(I.length===8&&I[5].t==='l'&&I[5].k==='pass'&&near(I[5].x2,300,3)&&I[6].t==='z'&&near(I[6].w,160,3)&&near(I[6].h,130,3)&&I[7].t==='r'&&I[7].n>=3,'… Pass, Fläche und eine Reihe gezogen ('+I[7].n+' Hütchen); ein bloßer Klick mit dem Pfeil lässt nichts zurück');
  await tool('tx');await click(500,40);await p.keyboard.type('Tor');await p.keyboard.press('Enter');await w();ok((await it(p))[8].s==='Tor'&&await p.evaluate(()=>DG.tool)==='sel','… Text: gleich zum Schreiben, danach liegt das Werkzeug weg');
  // select, move, borders
  await click(200,100);const s1=await sel(p);await drag(200,100,240,180);I=await it(p);ok(s1==='1'&&near(I[1].x,240,3)&&near(I[1].y,180,3)&&I[0].x===(await it(p))[0].x,'Auswählen und verschieben: nur dieser Spieler');
  await drag(235,184,900,-50);I=await it(p);ok(I[1].x===640&&I[1].y===0,'… über den Rand hinaus geht es nicht');await p.keyboard.press('Control+z');await w();ok(near((await it(p))[1].x,240,3),'… Strg+Z nimmt es zurück');
  // the curve, the direction
  await click(200,150);await drag(200,150,200,220);I=await it(p);ok(I[5].cx!=null&&near((I[5].y1+I[5].y2)/4+I[5].cy/2,220,4),'ein Pfeil wird am mittleren Punkt zur Kurve');await p.locator('#dgBar button',{hasText:'Umkehren'}).click();await p.locator('#dgBar button',{hasText:'Laufweg'}).click();await w();I=await it(p);ok(I[5].k==='run'&&near(I[5].x1,300,3),'… umgekehrt, und aus dem Pass ein Laufweg');
  // several
  await click(620,380);await drag(60,60,340,205);const s2=await sel(p);const b4=await it(p);await p.keyboard.press('ArrowRight');await p.keyboard.press('Shift+ArrowDown');await w();I=await it(p);
  ok(s2==='0,1,2,4'&&I[0].x===b4[0].x+1&&I[0].y===b4[0].y+10&&I[3].x===b4[3].x&&I[2].x-I[0].x===b4[2].x-b4[0].x,'ein Rahmen wählt mehrere ('+s2+'), die Pfeiltasten schieben sie zusammen');await p.keyboard.press('Control+z');await w();ok(J(await it(p))===J(b4),'… ein Strg+Z für die ganze Bewegung');
  await drag(60,60,340,205);await drag(240,180,-300,-300);I=await it(p);const mv=[0,1,2,4].map(i=>[I[i].x-b4[i].x,I[i].y-b4[i].y]);ok(new Set(mv.map(x=>x.join())).size===1&&[0,1,2,4].every(i=>I[i].x>=0&&I[i].y>=0)&&mv[0][0]<0,'… mit der Maus gezogen bleiben sie beieinander und im Feld ('+mv[0]+')');await p.keyboard.press('Control+z');await w();
  await drag(60,60,340,205);await p.keyboard.press('Control+c');await p.keyboard.press('Control+v');await w();I=await it(p);ok(I.length===13&&I[9].x-b4[0].x===18&&await sel(p)==='9,10,11,12','kopiert und eingefügt, etwas versetzt, die Kopie ist gewählt');await p.keyboard.press('Delete');await w();ok((await it(p)).length===9,'… Entf löscht sie');
  await p.keyboard.press('Control+z');await w();const n1=(await it(p)).length;await p.keyboard.press('Control+y');await w();ok(n1===13&&(await it(p)).length===9,'… Strg+Z und Strg+Y');
  // the row: one more, split
  await click(80,360);await p.locator('#dgBar [title="Eins mehr"]').click();await w();const rn=(await it(p))[7].n;await p.locator('#dgBar button',{hasText:'Einzeln'}).click();await w();I=await it(p);ok(I.filter(x=>x.t==='c').length===rn+1&&!I.some(x=>x.t==='r'),'Reihe: eins mehr, dann in einzelne aufgelöst ('+rn+')');
  // right click
  await click(100,100,{button:'right'});const m=await p.evaluate(()=>{const e=document.getElementById('dgCm');const r=e.getBoundingClientRect();return {t:e.innerText.replace(/\s+/g,' '),in:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight};});await p.locator('#dgCm .dg-cmi',{hasText:'Nach vorne'}).click();await w();I=await it(p);
  ok(m.in&&/Nummer ändern/.test(m.t)&&/Löschen/.test(m.t)&&I[I.length-1].t==='p'&&+I[I.length-1].n===1&&I[I.length-1].k==='a','Rechtsklick auf einen Spieler: sein Menü; „Nach vorne“ legt ihn obenauf');
  await click(600,30,{button:'right'});await p.locator('#dgCm .dg-cmq-b',{hasText:'Ball'}).click();await w();I=await it(p);ok(I[I.length-1].t==='b'&&near(I[I.length-1].x,600,3)&&near(I[I.length-1].y,30,3),'… auf das leere Feld: genau dort hinzufügen');
  // kept with the block, shown in the list, on paper, as a picture
  await w(1600);const st=await p.evaluate(()=>{if(TPL.saveT)_tplSaveNow();const a=JSON.parse(localStorage.getItem('fcf_plans_local')),k=Object.keys(a).find(k=>/\/plans\//.test(k));return [_tplArr(a[k].v.blocks).map(b=>_dgItems(b.dia).length),document.querySelectorAll('#tplList .tpl-blk svg').length,_tplPrintHtml(cd().sessions[window.__s]).split('<svg').length-1];});
  ok(st[0][0]===I.length&&st[0][1]===0&&st[1]>=1&&st[2]>=1,'gespeichert bei dieser Übung, klein in der Liste und im Druck ('+J(st)+')');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>dgImage())]);const png=fs.readFileSync(await dl.path());ok(dl.suggestedFilename()==='Skizze Rondo.png'&&png.readUInt32BE(16)===1280&&png.readUInt32BE(20)===800,'… als Bild: „'+dl.suggestedFilename()+'“, 1280 × 800');
  // the other block has its own; clearing can be undone
  await p.evaluate(()=>tplSelect(1));await w();const o=await it(p),z=await sel(p);await p.evaluate(()=>tplSelect(0));await w();const n=(await it(p)).length;await p.evaluate(()=>{DG.focus=true;dgClear();});const e0=(await it(p)).length;await p.evaluate(()=>dgUndo());ok(!o.length&&!z&&!e0&&(await it(p)).length===n,'die nächste Übung hat ihr eigenes Blatt; geleert lässt sich zurücknehmen');
  await p.evaluate(()=>{CU={name:'Ole Test',role:'trainer',teams:['U19'],loginAt:Date.now()};G.trainers[0].plan=false;});await p.evaluate(()=>tplOpen(window.__s));await w(400);ok(await p.evaluate(()=>!_tplEditor()&&!document.querySelector('#dgWrap .dg-tb')),'Trainer ohne Freigabe: kein Werkzeug');
  ok(!p.errs.length,'Computer: keine Fehler '+p.errs.join(' | '));await p.context().close();}

 // ── B: phone ──
 {const p=await open({width:393,height:851});const w=ms=>p.waitForTimeout(ms||80);await p.evaluate(()=>{document.getElementById('dgSvg').scrollIntoView({block:'center'});});await w(200);
  const tap=async(x,y)=>{const [a,c]=await at(p,x,y);await p.touchscreen.tap(a,c);await w();};const cdp=await p.context().newCDPSession(p);
  const hold=async(x,y,ms)=>{const [a,c]=await at(p,x,y);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a,y:c}]});await w(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await w(150);};
  await p.evaluate(()=>dgTool('pa'));await tap(120,120);await tap(320,200);let I=await it(p);ok(I.length===2&&near(I[0].x,120,3)&&near(I[1].y,200,3),'Handy: tippen setzt Spieler, wo der Finger war');
  await p.evaluate(()=>dgTool('sel'));await hold(320,200,700);const m=await p.evaluate(()=>{const e=document.getElementById('dgCm');if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return [e.innerText.includes('Löschen'),r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight];});ok(J(m)==='[true,true]','… lange drücken öffnet das Menü, ganz im Bild ('+J(m)+')');
  if(m){await w(300);await p.locator('#dgCm .dg-cmi',{hasText:'Löschen'}).tap();await w();}ok((await it(p)).length===1,'… und löscht genau diesen');
  const [a,c]=await at(p,120,120),[d,e]=await at(p,220,260);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a,y:c}]});for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a+(d-a)*i/6,y:c+(e-c)*i/6}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await w(150);I=await it(p);ok(near(I[0].x,220,4)&&near(I[0].y,260,4),'… mit dem Finger ziehen verschiebt, die Seite rollt nicht mit ('+I[0].x+','+I[0].y+')');
  ok(!p.errs.length,'Handy: keine Fehler '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})();
