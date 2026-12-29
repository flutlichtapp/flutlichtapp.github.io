// Firebase im Speicher für die Sync-Tests: ein „Server“ mit Baum, Listenern und
// den Schreibweisen, die die App benutzt (on/once/set/update/push/remove/
// transaction). Wie die echte Realtime Database feuern die eigenen Listener
// eines Geräts sofort beim Schreiben (lokales Ereignis), das Promise kommt
// danach (__FB.delay ms). Andere Geräte: __FB.remote(pfad, wert).
// Wie dort (seit 29.12.2026; vorher blieb unbemerkt, was nur daran schiefging):
// – null, {} und [] gibt es nicht, eine Liste mit Lücken kommt als Objekt zurück;
// – einmal lesen (once), wo ein Listener schon zuhört, kommt aus dessen Kopie, nicht vom Server –
//   auch ohne Netz. Nur ein Pfad daneben fragt wirklich nach;
// – __FB.dead=true: Die Leitung ist tot, ohne dass es jemand merkt. Der Server antwortet nicht,
//   eigenes Schreiben gilt nur auf dem Gerät. goOffline() + goOnline() baut sie neu auf
//   (mit __FB.noNet=true bleibt sie tot).
//
//   await page.evaluate(`(${installFake.toString()})()`);
//   await page.evaluate(`(${startSync.toString()})(${JSON.stringify(opt)})`);
//
// Beide Funktionen laufen IN der Seite (toString) und dürfen nichts von außen benutzen.
function installFake(){
  const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
  const seg=p=>String(p||'').split('/').filter(Boolean);
  const F=window.__FB={tree:{},ls:[],writes:[],delay:0,hold:{},log:[],dead:false,noNet:false,queue:[],wait:[],dials:0};
  // like the real database: null, {} and [] do not exist; a list with gaps comes back as an object
  const norm=v=>{
    if(v===null||v===undefined)return undefined;
    if(typeof v!=='object')return v;
    const ks=Object.keys(v),o={};let n=0;
    ks.forEach(k=>{const x=norm(v[k]);if(x!==undefined){o[k]=x;n++;}});
    if(!n)return undefined;
    const kk=Object.keys(o);
    if(kk.every(k=>/^(0|[1-9]\d*)$/.test(k))){const mx=Math.max(...kk.map(Number));if(n>(mx+1)/2){const A=[];for(let i=0;i<=mx;i++)A.push(o[i]===undefined?null:o[i]);return A;}}
    return o;
  };
  F.norm=norm;
  F.get=p=>{let o=norm(F.tree)||{};for(const k of seg(p)){if(o==null||typeof o!=='object')return null;o=o[k];}return o===undefined?null:clone(o);};
  F.put=(p,v)=>{
    const s=seg(p);if(!s.length){F.tree=v==null?{}:clone(v);return;}
    let o=F.tree;for(const k of s.slice(0,-1)){if(o[k]==null||typeof o[k]!=='object')o[k]={};o=o[k];}
    const last=s[s.length-1];
    if(v==null){if(Array.isArray(o))o[+last]=null;else delete o[last];}else o[last]=clone(v);
  };
  // a picture of the value as it was handed out
  const snapV=(p,v,key)=>({val:()=>clone(v),exists:()=>v!=null,key:key||seg(p).pop()||null,
    forEach:fn=>{const o=v||{};Object.keys(o).forEach(k=>fn(snapV(p+'/'+k,o[k],k)));}});
  const snap=(p,key)=>snapV(p,F.get(p),key);
  const within=(a,b)=>{const A=seg(a),B=seg(b);return A.length<=B.length&&A.every((x,i)=>x===B[i]);};
  const dig=(v,ks)=>{for(const k of ks){if(v==null||typeof v!=='object')return null;v=v[k];}return v===undefined?null:v;};
  const tell=(l,v)=>{l.got=true;l.cache=v;try{l.cb(snapV(l.p,v));}catch(e){console.error('[fake listener]',e);}};
  F.notify=p=>{F.ls.slice().forEach(l=>{if(l.ev==='value'&&(within(l.p,p)||within(p,l.p)))tell(l,F.get(l.p));});};
  F.deliver=p=>{F.hold[p]=false;F.ls.filter(l=>l.p===p&&l.ev==='value').forEach(l=>tell(l,F.get(l.p)));};
  F.remote=(p,v)=>{F.put(p,v);F.log.push({remote:p});if(!F.dead)F.notify(p);};
  const done=()=>new Promise(r=>setTimeout(r,F.delay||0));
  // own writes: [[path, value] …]. On a dead line only the copy on the device changes
  const write=list=>{
    if(!F.dead){list.forEach(([q,v])=>F.put(q,v));return;}
    F.queue.push(...list);
    F.ls.slice().forEach(l=>{if(l.ev!=='value'||!l.got)return;let hit=false,box={r:clone(l.cache)};
      list.forEach(([q,v])=>{if(within(l.p,q)){hit=true;const ks=['r',...seg(q).slice(seg(l.p).length)];let o=box;ks.slice(0,-1).forEach(k=>{if(o[k]==null||typeof o[k]!=='object')o[k]={};o=o[k];});if(v==null)delete o[ks[ks.length-1]];else o[ks[ks.length-1]]=clone(v);}
        else if(within(q,l.p)){hit=true;box.r=clone(dig(v,seg(l.p).slice(seg(q).length)));}});
      if(hit){const n=norm(box.r);tell(l,n===undefined?null:n);}});
  };
  const acked=p=>F.dead?new Promise(r=>F.wait.push(r)):(F.notify(p),done());
  F.online=()=>{
    F.dials++;if(F.noNet)return;
    F.dead=false;F.queue.splice(0).forEach(([q,v])=>F.put(q,v));
    F.ls.slice().forEach(l=>{if(l.ev==='value'&&l.got){const v=F.get(l.p);if(JSON.stringify(v)!==JSON.stringify(l.cache))tell(l,v);}});
    F.wait.splice(0).forEach(r=>r());
  };
  let pushN=0;
  const ref=p=>{
    p=seg(p).join('/');
    const R={
      key:seg(p).pop()||null,
      child:c=>ref(p+'/'+c),
      get parent(){return ref(seg(p).slice(0,-1).join('/'));},   // __backups lies next to fcf_data
      on:(ev,cb,err)=>{const l={p,ev,cb};F.ls.push(l);if(ev==='value'&&!F.hold[p])setTimeout(()=>{if(!F.hold[p]&&!l.got&&F.ls.includes(l)){if(F.dead)F.wait.push(()=>tell(l,F.get(p)));else tell(l,F.get(p));}},0);return cb;},
      off:(ev,cb)=>{F.ls=F.ls.filter(l=>!(l.p===p&&(!cb||l.cb===cb)));},
      once:(ev,cb)=>{
        const l=F.ls.find(l=>l.ev==='value'&&l.got&&within(l.p,p)),give=s=>{if(typeof cb==='function')cb(s);return s;};
        if(l)return Promise.resolve(give(snapV(p,dig(l.cache,seg(p).slice(seg(l.p).length)))));
        if(F.dead)return new Promise(r=>F.wait.push(()=>r(give(snap(p)))));
        return Promise.resolve(give(snap(p)));
      },
      set:v=>{F.writes.push({p,set:clone(v)});write([[p,v]]);return acked(p);},
      update:o=>{F.writes.push({p,update:clone(o)});write(Object.keys(o).map(k=>[p+'/'+k,o[k]]));return acked(p);},
      remove:()=>R.set(null),
      push:v=>{const k='-k'+String(++pushN).padStart(6,'0');const c=ref(p+'/'+k);const pr=v===undefined?Promise.resolve():c.set(v);c.then=(a,b)=>pr.then(a,b);return c;},
      transaction:(fn,cb,applyLocally)=>{
        const cur=F.get(p);const nv=fn(cur);
        if(nv===undefined){const r={committed:false,snapshot:snap(p)};if(cb)cb(null,false,r.snapshot);return Promise.resolve(r);}
        F.writes.push({p,tx:clone(nv)});F.put(p,nv);F.notify(p);
        const r={committed:true,snapshot:snap(p)};if(cb)cb(null,true,r.snapshot);return done().then(()=>r);
      },
      onDisconnect:()=>({set:()=>Promise.resolve(),remove:()=>Promise.resolve(),cancel:()=>Promise.resolve(),update:()=>Promise.resolve()}),
      orderByChild:()=>R,orderByKey:()=>R,limitToLast:()=>R,limitToFirst:()=>R,startAt:()=>R,endAt:()=>R,equalTo:()=>R
    };
    return R;
  };
  F.db={ref:p=>ref(p||''),goOffline:()=>{F.dead=true;},goOnline:()=>F.online()};
  // writes to the data node only (not slices, inbox, journal pushes …)
  F.dataWrites=()=>F.writes.filter(w=>w.p==='fcf_data'&&(w.update||w.set));
}
// Start the trainer app's sync on a device whose copy is `local` (a G object),
// against a server holding `server` (a G object). opt.hold: the first snapshot
// only comes with __FB.deliver('fcf_data').
function startSync(opt){
  const F=window.__FB;
  F.tree={fcf_data:fbEncode(JSON.parse(JSON.stringify(opt.server)))};
  F.hold={fcf_data:!!opt.hold};
  F.writes.length=0;F.log.length=0;
  // the device starts with its cached copy, as loadG() leaves it
  G=sanitizeG(JSON.parse(JSON.stringify(opt.local)));
  _bootJSON=JSON.stringify(G);
  _fbBase=null;_fbShadow=null;_fbBaseAt=0;_fbLateRaw=undefined;
  _fbInitialLoaded=false;fbListening=false;_pendingSave=false;_fbSaving=false;
  clearTimeout(_fbDebounce);_fbDebounce=null;
  _fbNeedsAcct=()=>false;
  fbDb=F.db;fbRef=F.db.ref('fcf_data');
  window.__renders=0;
  if(!window.__renderWrapped){const r=render;render=function(){window.__renders++;return r.apply(this,arguments);};window.__renderWrapped=true;}
  try{render();}catch(e){}
  if(opt.bootSave)saveG(false);   // an automatic save at start, before anyone touched anything
  startFbListener();
}
module.exports={installFake,startSync};
