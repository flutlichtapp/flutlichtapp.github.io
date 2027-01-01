// Das eigene Foto unten im Menü (1.2.196, Artem 01.01.: „внизу, где меню главное, нет фото тренера“): links in der
// Navigation, auch eingeklappt, und am Handy unter „Mehr“. Ohne Foto der Buchstabe; „Admin“ ist kein Trainer: Buchstabe.
// node tools/tests/t_ich196.js [index.html]
const {chromium}=require('playwright');const {open}=require('./winter.js');
let fails=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++;};const J=JSON.stringify;
const pic=c=>{const x=document.createElement('canvas');x.width=120;x.height=160;const g=x.getContext('2d');g.fillStyle=c;g.fillRect(0,0,120,160);return x.toDataURL('image/jpeg',.8);};
(async()=>{const b=await chromium.launch();
 for(const o of [{w:1366,h:768},{phone:true},{w:1366,h:768,night:true}]){const ph=!!o.phone,tag=ph?'Handy: ':o.night?'PC, Nacht: ':'PC: ';const p=await open(b,'2027-01-02T10:00:00+01:00',Object.assign({who:'Ole Test'},o));const w=ms=>p.waitForTimeout(ms||200);
  await p.evaluate(`window.__pic=${pic.toString()};G.trainers=[{id:'a',name:'Kai Muster',teams:['U19'],photo:__pic('#c02020')},{id:'b',name:'Ole Test',teams:['U19']}];render();`);await w();
  // what stands there: the letter, or the colour in the middle of the picture, and its shape
  const see=async()=>{if(ph){await p.evaluate(()=>mobSheetOpen());await w(350);}const r=await p.evaluate(async ph=>{const a=document.querySelector(ph?'#ms-acct .ms-av':'#hxUserAv'),i=a.querySelector('img'),q=a.getBoundingClientRect();if(!i)return {t:a.textContent,w:Math.round(q.width),h:Math.round(q.height)};await i.decode();const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.drawImage(i,i.naturalWidth/2,i.naturalHeight/2,1,1,0,0,1,1);const d=x.getImageData(0,0,1,1).data,z=i.getBoundingClientRect();
    return {c:d[0]>d[1]&&d[0]>d[2]?'rot':d[1]>d[2]?'grün':'blau',w:Math.round(z.width),h:Math.round(z.height),box:Math.round(q.width),r:getComputedStyle(i).borderRadius,fit:getComputedStyle(i).objectFit,alt:i.getAttribute('alt'),vis:z.width>0&&z.right<=innerWidth&&z.bottom<=innerHeight};},ph);if(ph){await p.evaluate(()=>mobSheetClose());await w(250);}return r;};
  let r=await see();ok(r.t==='O'&&r.w===r.h,tag+'ohne Foto der erste Buchstabe, nicht das Foto eines anderen '+J(r));
  // the photo arrives after the data, as with the real database
  await p.evaluate(()=>{G.trainers[1].photo=__pic('#208040');render();});await w();r=await see();const n=ph?34:32;ok(r.c==='grün'&&r.w===n&&r.h===n&&r.box===n&&r.r==='50%'&&r.fit==='cover'&&r.alt===''&&r.vis,tag+'mit Foto: rund, in derselben Größe, nicht verzerrt '+J(r));
  if(!ph){await p.evaluate(()=>hxNavFold());await w(350);r=await see();ok(r.c==='grün'&&r.w===32&&r.vis,tag+'eingeklappte Navigation: auch');await p.evaluate(()=>hxNavFold());await w(350);
   ok(await p.evaluate(()=>{const a=document.getElementById('hxUserAv').firstChild;render();render();return a===document.getElementById('hxUserAv').firstChild;}),tag+'wird nicht bei jedem Zeichnen neu gesetzt');
   await p.click('.hx-user-btn');await w();ok(await p.evaluate(()=>document.getElementById('userDropdown').classList.contains('open')),tag+'ein Klick auf das Foto öffnet das Menü');await p.evaluate(()=>document.getElementById('userDropdown').classList.remove('open'));}
  else{await p.evaluate(()=>mobSheetOpen());await w(350);await p.locator('#ms-acct .ms-av').tap();await w(300);ok(await p.evaluate(()=>!!document.querySelector('#moSettings.open')),tag+'ein Tipp darauf öffnet das Konto');await p.evaluate(()=>document.querySelectorAll('.mo.open').forEach(m=>closeM(m.id)));}
  // changed and removed in his own profile: the menu follows at once
  await p.evaluate(()=>{window.confirm=()=>true;window.pickPlayerPhoto=f=>f(__pic('#2040c0'));openTrainerProfile(1);_tpEditing=true;tpPhotoPick();});await w();r=await see();ok(r.c==='blau',tag+'neues Foto im Profil: unten steht es sofort');
  await p.evaluate(()=>tpRemovePhoto());await w();r=await see();ok(r.t==='O',tag+'… entfernt: wieder der Buchstabe');
  ok(await p.evaluate(()=>{G.trainers[1].photo='javascript:alert(1)';const a=_meAv();G.trainers[1].photo='https://x.test/a.png';const c=_meAv();G.trainers[1].photo={__media:'x'};const d=_meAv();return [a,c,d].join()==='O,O,O';}),tag+'nur ein eingelesenes Bild, keine fremde Adresse');
  // the admin's account is no trainer
  await p.evaluate(()=>{G.trainers[1].photo=__pic('#208040');CU={name:'Admin',role:'admin',teams:[],loginAt:Date.now()};render();});await w();r=await see();ok(r.t==='A',tag+'Admin: der Buchstabe');
  ok(!p.errs.length,tag+'keine Fehler '+p.errs.join(' | '));await p.context().close();}
 await b.close();console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0);})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
