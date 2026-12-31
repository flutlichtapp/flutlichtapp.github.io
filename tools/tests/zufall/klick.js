// Zufällige Bedienung: tippt wie ein Mensch, der nicht aufpasst, und prüft nach jedem Schritt: Fehler auf der
// Seite, „undefined/NaN“ im Text, seitlicher Überstand, die Regeln für die Daten (regeln.js). Gehört nicht zum
// Durchlauf (run.sh) – von Hand, über Nacht oder nach großen Umbauten, mit verschiedenen Startzahlen:
//   node tools/tests/zufall/klick.js index.html <Startzahl> <Schritte> <phone|pc> <Zeit|jetzt> [Trainer | spieler[:do=…]]
//   node tools/tests/zufall/klick.js index.html 7 400 phone 2027-01-08T17:00:00+01:00 "Ole Test"
const {chromium}=require('playwright');const {open,fill,HTML:HTMLF}=require('../winter.js');const INV=require('./regeln.js');
const [, , ,SEED='1',STEPS='200',DEV='phone',WHEN='2027-01-08T17:00:00+01:00',WHO='']=process.argv;
let _s=+SEED*7919+13;const rnd=()=>{_s=(_s*1103515245+12345)&0x7fffffff;return _s/0x7fffffff;};
(async()=>{const b=await chromium.launch();let p;
 if(WHO.startsWith('spieler')){const http=require('http'),fs=require('fs');const raw=fs.readFileSync(HTMLF);const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(raw);}).listen(0);const port=srv.address().port;
  const ctx=await b.newContext({viewport:DEV==='phone'?{width:393,height:851}:{width:1366,height:768},isMobile:DEV==='phone',hasTouch:DEV==='phone',timezoneId:'Europe/Berlin',locale:'de-DE'});
  await ctx.route(/^https?:/,r=>/localhost/.test(r.request().url())?r.continue():r.abort());p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  if(WHEN!=='jetzt'){await p.clock.install({time:new Date(WHEN)});}
  await p.goto('http://localhost:'+port+'/?demo=1&p=d0505050505050505050'+(WHO.split(':')[1]?'&'+WHO.split(':')[1]:''));if(WHEN!=='jetzt')await p.clock.resume();await p.waitForTimeout(1800);}
 else p=await open(b,WHEN,Object.assign({html:HTMLF,who:WHO},DEV==='phone'?{phone:true}:{w:1366,h:768}));
 const used={},wins={};let chg=0;const hist=[],found=new Map();let cons=[];
 p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load|SDK blocked|unsupported MIME/.test(m.text()))cons.push(m.text().slice(0,200));});
 p.on('dialog',async d=>{const t=d.type(),yes=rnd()<0.7;hist.push('  '+t+': '+d.message().slice(0,70).replace(/\n/g,' ')+' → '+(yes?'ja':'nein'));try{if(yes)await d.accept(t==='prompt'?'Test '+Math.floor(rnd()*99):undefined);else await d.dismiss();}catch(e){}});
 p.context().on('page',async q=>{if(q!==p)try{await q.close();}catch(e){}});
 let navs=0;p.on('framenavigated',f=>{if(f===p.mainFrame())navs++;});
 const STUB=()=>{window.print=()=>{};window.open=()=>({document:{write(){},close(){},open(){},title:'',body:{},head:{appendChild(){}},createElement:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],fonts:{ready:Promise.resolve()}},focus(){},print(){},close(){},addEventListener(){},setTimeout(){},location:{},closed:false});
  addEventListener('unhandledrejection',e=>{(window.__rej=window.__rej||[]).push(String(e.reason&&e.reason.message||e.reason).slice(0,200));});
  navigator.share=undefined;};await p.evaluate(STUB);await p.context().addInitScript(STUB);
 const DATA=!WHO.startsWith('spieler')&&!process.env.NODATA;if(DATA){await p.evaluate(fill);
  // two tournaments (1.2.192): one with its results, one still to come
  await p.evaluate(()=>{const D=cd(),n=i=>D.players[i].name,add=(d,l,tur)=>insertSorted(D,Object.assign({date:d,month:moFromDisp(d),type:'match',mk:'tur',homeAway:'away',label:l,time:'10:00',duration:240,comments:[]},tur?{tur}:{}));
   add('So 20.12','Hallencup Lindenau',{g:[{k:1,o:'TuS Lindenau II',f:2,a:1,sc:[n(3),n(5)]},{k:2,o:'SV Westfeld',f:0,a:0},{k:3,f:1,a:4}],pl:3,of:8,t:1,by:'Ole Test'});add('So 17.01','TuS Talblick');_ayApplyAll();render();});
  await p.evaluate(INV);if(process.env.UNPAD!=='0')await p.evaluate(()=>{Object.values(G.db).forEach(D=>{if(D&&Array.isArray(D.sessions))D.sessions.forEach(s=>{if(s&&s.date)s.date=s.date.replace(/ 0(\d)\./,' $1.');});});render();hxGo('home');});}
 const url=p.url();let lastNav=navs;
 const note=(k,x)=>{if(!found.has(k)){found.set(k,{n:0,x,hist:hist.slice(-9)});console.log('## '+k+(x?'  || '+x:'')+'\n'+hist.slice(-9).map(h=>'     '+h).join('\n'));}found.get(k).n++;};
 for(let i=0;i<+STEPS;i++){
  let c;try{c=await p.evaluate(()=>{
    const vis=e=>{const r=e.getBoundingClientRect();if(r.width<4||r.height<4)return false;const s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none'||+s.opacity<.05||s.pointerEvents==='none')return false;return true;};
    const mo=[...document.querySelectorAll('.mo.open,.modal.open,[role=dialog]')].filter(vis);
    let L=[...document.querySelectorAll('button,a[href],[onclick],[role=button],input,select,textarea,summary,[contenteditable=true],[data-si],td,[draggable=true]')].filter(e=>vis(e)&&!e.disabled);
    // reachable: the point in its middle belongs to it
    window.__L=[];const out=[];
    for(const e of L){let r=e.getBoundingClientRect();const inV=r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;let hit=false;
      if(inV){const q=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);hit=!!q&&(e===q||e.contains(q)||q.contains(e)&&q.tagName!=='BODY'&&q.tagName!=='HTML'&&!q.matches('.mo,.mob'));}
      if(inV&&!hit)continue;if(e.tagName==='TD'&&!e.onclick&&!e.hasAttribute('onclick')&&!e.hasAttribute('data-si'))continue;
      window.__L.push(e);out.push({t:e.tagName,ty:e.type||'',id:e.id||'',cl:String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className||'').slice(0,40),x:(e.innerText||e.value||e.getAttribute('aria-label')||e.title||'').replace(/\s+/g,' ').trim().slice(0,40),v:inV,m:!!e.closest('.mo.open')});}
    return {L:out,m:mo.map(e=>e.id)};});}catch(e){note('evaluate: '+e.message.slice(0,120),'');break;}
  if(!c.L.length){note('nichts zu tippen',JSON.stringify(c.m));await p.keyboard.press('Escape');continue;}
  const bef=DATA?await p.evaluate(()=>[__snap(),__und(),__undTop(),redoStack.length]).catch(()=>null):null;
  const r0=rnd();
  if(r0<0.05){const k=['Escape','Control+k','Control+z','Control+Shift+z','ArrowRight','ArrowLeft','Escape','?'][Math.floor(rnd()*8)];hist.push('Taste '+k);await p.keyboard.press(k).catch(()=>{});}
  else if(r0<0.09){if(!c.m.length)continue;hist.push('zurück');await p.evaluate(()=>history.back()).catch(()=>{});await p.waitForTimeout(150);}
  else if(r0<0.12){hist.push('scrollen');await p.evaluate(x=>{const m=[...document.querySelectorAll('.mo.open .mob')].pop()||document.scrollingElement;m.scrollTop=x*m.scrollHeight;},rnd()).catch(()=>{});}
  else{const inM=c.L.map((e,ix)=>[e,ix]).filter(([e])=>e.m),pool=inM.length&&rnd()<0.92?inM:c.L.map((e,ix)=>[e,ix]);const kinds={};pool.forEach(q=>{const k=q[0].t+'.'+q[0].cl.split(' ')[0]+(q[0].id&&!/\d/.test(q[0].id)?'#'+q[0].id:'');(kinds[k]=kinds[k]||[]).push(q);});
   // the less often a kind has been used, the likelier it is
   const ks=Object.keys(kinds),wt=ks.map(k=>1/(1+(used[k]||0))),sum=wt.reduce((a,b)=>a+b,0);let z=rnd()*sum,ki=0;while(ki<ks.length-1&&(z-=wt[ki])>0)ki++;used[ks[ki]]=(used[ks[ki]]||0)+1;
   const [e,ix]=kinds[ks[ki]][Math.floor(rnd()*kinds[ks[ki]].length)];c.m.forEach(m=>wins[m]=(wins[m]||0)+1);
   if(/Anderen Spieler wählen|Abmelden|abmelden|logout|Demo beenden|Beispiel beenden/i.test(e.x+e.id)&&rnd()<0.95)continue;
   hist.push((c.m.slice(-1)[0]||'-')+' › '+e.t.toLowerCase()+(e.id?'#'+e.id:'')+(e.id?'':'.'+e.cl.split(' ')[0])+' „'+e.x+'“');
   try{const h=await p.evaluateHandle(ix=>{const e=window.__L[ix];if(e&&e.scrollIntoView)e.scrollIntoView({block:'center',inline:'center'});return e;},ix);const el=h.asElement();if(!el)continue;
    if(e.t==='INPUT'&&/text|search|email|url|tel|password|number|date|time|month|color|range/.test(e.ty)||e.t==='TEXTAREA'){
      const v={number:String(Math.floor(rnd()*130)-3),date:['2027-01-15','2026-12-24','','2027-06-30'][Math.floor(rnd()*4)],time:['18:45','','09:05'][Math.floor(rnd()*3)],month:'2027-01',email:'a@b.de',url:'https://example.org/x',tel:'0231 1',color:'#aa3300',range:String(Math.floor(rnd()*10))}[e.ty];
      const val=v!==undefined?v:['Test','ä&<b>x</b>"\'','','Anton Meier','13:15','IV'][Math.floor(rnd()*6)];hist[hist.length-1]+=' := '+val;
      await el.evaluate((n,v)=>{n.focus();n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));n.blur();},val);}
    else if(e.t==='SELECT')await el.evaluate((n,r)=>{const o=n.options;if(!o.length)return;n.selectedIndex=Math.floor(r*o.length);n.dispatchEvent(new Event('change',{bubbles:true}));},rnd());
    else if(e.ty==='file')continue;
    else{const bx=await el.boundingBox();if(!bx)continue;const x=bx.x+bx.width/2,y=bx.y+bx.height/2;if(DEV==='phone')await p.touchscreen.tap(x,y);else{await p.mouse.move(x,y);await p.mouse.click(x,y,{button:rnd()<0.03?'right':'left',clickCount:rnd()<0.04?2:1});}}
   }catch(err){if(/closed|crash/i.test(err.message)){note('Seite weg: '+err.message.slice(0,100),'');break;}}}
  await p.waitForTimeout(rnd()<0.12?700:110);
  if(navs!==lastNav){lastNav=navs;hist.push('  (Seite neu: '+p.url().replace(/^.*\?/,'?').slice(0,60)+')');if(/^about:/.test(p.url())){await p.goto(url).catch(()=>{});lastNav=navs;}await p.waitForTimeout(1700);lastNav=navs;}
  if(!p.url().startsWith(url.split('#')[0].split('?')[0])){note('andere Adresse: '+p.url().slice(0,80),'');break;}
  const st=await p.evaluate(()=>{const o={};const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const bad=[];let n;
    while(n=w.nextNode()){const t=n.nodeValue;if(!t||t.length>600||!/undefined|\bNaN\b|\[object|Invalid Date|\bnull\b|Infinity/.test(t))continue;const e=n.parentElement;if(!e||/SCRIPT|STYLE|NOSCRIPT|TEMPLATE/.test(e.tagName))continue;const r=e.getBoundingClientRect();if(r.width<1||r.height<1)continue;bad.push((e.closest('.mo')||{}).id+' '+e.className+': '+t.trim().slice(0,80));}
    o.bad=bad.slice(0,3);o.ov=document.documentElement.scrollWidth-innerWidth;
    o.mov=[...document.querySelectorAll('.mo.open .mob')].filter(m=>m.scrollWidth>m.clientWidth+1&&getComputedStyle(m).overflowX!=='hidden').map(m=>m.parentElement.id+' +'+(m.scrollWidth-m.clientWidth));
    o.rej=(window.__rej||[]).splice(0);o.m=[...document.querySelectorAll('.mo.open')].map(e=>e.id);return o;}).catch(e=>({err:e.message}));
  if(st.err){note('Zustand: '+st.err.slice(0,100),'');break;}
  p.errs.splice(0).forEach(e=>note('FEHLER '+e.slice(0,160),''));cons.splice(0).forEach(e=>note('console '+e.slice(0,160),''));(st.rej||[]).forEach(e=>note('promise '+e,''));
  if(DATA&&bef){const d=await p.evaluate(([bj,un,top,re])=>{const now=__snap();if(now===bj)return null;const o={inv:__inv(),way:__way(bj)};if(__undTop()===top&&top!==bj&&redoStack.length<=re)o.sil=__silent(bj);if(__und()===un+1){const t=__undTop();if(t!==bj){const x=__first(__norm(JSON.parse(bj)),__norm(JSON.parse(t)),'');if(x)o.und=x;}}return o;},bef).catch(e=>({err:e.message}));
   if(d){chg++;if(d.err)note('Daten: '+d.err.slice(0,120),'');(d.inv||[]).forEach(e=>note('DATEN '+e.split(' ||| ')[0],e.split(' ||| ')[1]||''));if(d.way)note('OHNE NETZ '+d.way.replace(/\d+/g,'#').slice(0,110),d.way.slice(0,240));if(d.sil)note('OHNE SCHRITT '+d.sil.replace(/\d+/g,'#').slice(0,110),d.sil.slice(0,240));if(d.und)note('RÜCKGÄNGIG '+d.und.replace(/\d+/g,'#').slice(0,110),d.und.slice(0,240));}}
  st.bad.forEach(e=>note('Text '+e,''));if(st.ov>1){await p.waitForTimeout(500);st.ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth).catch(()=>0);}if(st.ov>1)note('Seite '+st.ov+' px zu breit · '+st.m.join(','),'');st.mov.forEach(e=>note('Fenster zu breit '+e,''));
 }
 console.log('ende seed '+SEED+' '+DEV+' '+WHEN+' '+(WHO||'admin')+': '+found.size+' Auffälligkeiten · '+Object.keys(used).length+' Arten von Knöpfen, '+chg+' Änderungen an den Daten, Fenster: '+Object.keys(wins).join(' '));await b.close();process.exit(0);})();
