// Regeln, die für die Daten immer gelten müssen (läuft in der Seite): sortiert, gleich lang, keine Aufstellung an
// einem Training …, und: was ohne Internet auf dem Gerät liegen würde, ergibt wieder denselben Stand.
module.exports=()=>{
 const J=JSON.stringify,C=x=>JSON.parse(J(x));
 const blank=v=>v==null||v===''||v===false||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length);
 const norm=(x,k)=>{if(Array.isArray(x)){const a=x.map(v=>norm(v));while(a.length&&(a[a.length-1]==null||a[a.length-1]===''))a.pop();return a.length?a:null;}
  if(x&&typeof x==='object'){const o={};Object.keys(x).sort().forEach(f=>{const v=norm(x[f],f);if(!blank(v))o[f]=v;});return Object.keys(o).length?o:null;}return x===undefined?null:x;};
 const first=(a,b,p)=>{if(J(a===undefined?null:a)===J(b===undefined?null:b))return '';if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const r=first(a[k],b[k],p+'/'+k);if(r)return r;}if(!Array.isArray(a)||a.length===b.length)return '';}return p+': '+String(J(a)).slice(0,90)+' ≠ '+String(J(b)).slice(0,90);};
 window.__first=first;window.__norm=norm;
 window.__snap=()=>J(G);
 // 1 the data are as the app itself would read them back
 window.__inv=()=>{const out=[];try{
  const a=C(G),h=sanitizeG(C(G));['db','matchLineups','seasonLineups','slpConfirmations'].forEach(k=>{const r=first(norm(a[k]),norm(h[k]),k);if(r)out.push('sanitize '+r.replace(/\d+/g,'#').slice(0,160)+' ||| '+r.slice(0,200));});
  Object.keys(G.db).forEach(k=>{const D=G.db[k];if(!D||!Array.isArray(D.players)||!Array.isArray(D.sessions))return;const S=k.split('__')[1];
   let last=-1;D.sessions.forEach((s,i)=>{const q=_dbSortKey(s.date,S);if(q<last)out.push('nicht sortiert '+s.date);last=q;if(!/^\S+ \d{1,2}\.\d\d$/.test(s.date))out.push('Datum '+s.date);
     if(s.time&&!/^\d\d:\d\d$/.test(s.time))out.push('Zeit '+s.time);if(s.duration!=null&&!(+s.duration>0))out.push('Dauer '+s.duration);});
   D.players.forEach(p=>{SESS_PLAYER_FIELDS.forEach(f=>{const v=p[f];if(v==null)return;if(!Array.isArray(v)){out.push(f+' keine Liste');return;}if(v.length>D.sessions.length)out.push(f+' länger als die Termine');});
     (p.s||[]).forEach(v=>{if(![0,1,2,3,4,5].includes(v))out.push('Status '+J(v));});(p.rpe||[]).forEach(v=>{if(v!=null&&!(v>=0&&v<=10))out.push('Belastung '+J(v));});
     ['goals','assists'].forEach(f=>(p[f]||[]).forEach(v=>{if(v!=null&&!(Number.isInteger(v)&&v>=0))out.push(f+' '+J(v));}));});
   const keys=D.players.map(p=>J(_idxKeyP(p)));if(new Set(keys).size!==keys.length)out.push('zwei Spieler mit demselben Schlüssel');
  });
  Object.keys(G.matchLineups||{}).forEach(mk=>{const m=_parseMlKey(mk);const D=m&&G.db[m.team+'__'+m.season];const s=D&&D.sessions[m.idx];if(!s)out.push('Aufstellung ohne Termin');else if(s.type!=='match')out.push('Aufstellung an einem Training');});
 }catch(e){out.push('Prüfung: '+e.message);}return [...new Set(out)];};
 // 2 what the app would keep on the device without internet brings the same state back
 window.__way=(bj)=>{const aj=J(G);if(aj===bj)return '';const b=JSON.parse(bj),a=JSON.parse(aj);
  const cnt=g=>Object.keys(g.db).map(k=>{const D=g.db[k];return D&&Array.isArray(D.players)?k+':'+D.players.length:'';}).join();
  // only with a connection: whole teams and seasons, the trash, taking away an event or a player
  if(J([a.teamList,a.seasonList,a.trash])!==J([b.teamList,b.seasonList,b.trash]))return '';
  if((a.trainers||[]).map(t=>t.id).sort().join()!==(b.trainers||[]).map(t=>t.id).sort().join())return '';
  for(const k of Object.keys(b.db)){const x=b.db[k],y=a.db[k];if(!x||!Array.isArray(x.players)||!Array.isArray(x.sessions))continue;if(!y)return '';if((y.sessions||[]).length<x.sessions.length||(y.players||[]).length<x.players.length)return '';}
  for(const k of Object.keys(a.db))if(!(k in b.db)&&a.db[k]&&Array.isArray(a.db[k].players))return '';
  // since 1.2.190 the season's plans, who is confirmed and the calendar have entries of their own
  const TOPS=UQ_TOP.concat(typeof _uqNm==='function'?['seasonLineups','slpConfirmations','calEvents']:[]);
  const L=[];try{_uqDiff(C(b),C(a),e=>L.push(C(e)));}catch(e){return 'zerlegen: '+e.message;}
  const keep=G;let r='';try{G=C(b);const rk=typeof _uqRank==='function'?_uqRank:e=>e.ty==='P'?0:e.ty==='S'?1:2;L.sort((x,y)=>rk(x)-rk(y)||(!!x.fol-!!y.fol));
   L.forEach(e=>{const c=_uqAt_(e);if(!c){r=r||'kein Platz für '+e.id.replace(/\d+/g,'#').slice(0,80);return;}c.put(e.n);});
   const neu={};Object.keys(a.db).forEach(k=>{const x=b.db[k],y=a.db[k];if(x&&y&&Array.isArray(y.sessions)&&Array.isArray(x.sessions)&&Array.isArray(y.players)&&Array.isArray(x.players)){const m=_idxMap(y.sessions.map(_idxKeyS),x.sessions.map(_idxKeyS));neu[k]={s:m.map((j,i)=>j<0?i:-1).filter(i=>i>=0),p:_idxMap(y.players.map(_idxKeyP),x.players.map(_idxKeyP)).map((j,i)=>j<0?i:-1).filter(i=>i>=0)};}});
   // new events and players: the answer rule fills them (4 and ay)
   const ayf=g=>{Object.keys(neu).forEach(k=>{const D=g.db[k];if(!D)return;D.players.forEach((p,pi)=>{if(!p)return;const all=neu[k].p.includes(pi);(all?D.sessions.map((z,i)=>i):neu[k].s).forEach(i=>{if(p.s&&p.s[i]===4)p.s[i]=3;if(p.ay)p.ay[i]=null;});});});return g;};
   const strip=g0=>{const g=ayf(C(g0)),o={};['db','matchLineups','trainers'].concat(TOPS).forEach(k=>o[k]=norm(g[k]));(o.trainers||[]).forEach(t=>{delete t.photo;Object.keys(t).forEach(f=>{if(/^_mid_/.test(f))delete t[f];});});Object.keys(o.db||{}).forEach(k=>{const D=o.db[k];if(D)['heroPhoto','lk','_mid_heroPhoto'].forEach(f=>delete D[f]);if(D&&D.sessions)D.sessions.forEach(s=>{if(s)delete s.month;});if(D&&D.players)D.players.forEach(p=>{if(!p)return;delete p.photo;Object.keys(p).forEach(f=>{if(/^_mid_/.test(f))delete p[f];});if(p.s)p.s=p.s.join('').replace(/3+$/,'');});});
     Object.values(o.matchLineups||{}).forEach(l=>{delete l.sessDate;});return o;};
   if(!r)r=first(strip(G),strip(a),'');
   if(!r){const o={},n={};Object.keys(a).concat(Object.keys(b)).forEach(k=>{if(['db','matchLineups','auditLog','trash','newsSeen','notifSeen','notifDismissed','automationStatus','trainers','adminAuth'].concat(TOPS).includes(k))return;const d=first(norm(b[k]),norm(a[k]),k);if(d)r='nicht dabei: '+d;});}
  }catch(e){r='zurück: '+e.message;}finally{G=keep;}
  return r;};
 // 2b a change of the data that no step has recorded: neither to be undone nor kept without internet
 window.__silent=(bj)=>{const pick=g=>{const o={};Object.keys(g).forEach(k=>{if(!['auditLog','newsSeen','notifSeen','notifDismissed','automationStatus','userAutomation','_appReleaseTs','_appVersion','locationList','locationAddr','adminAuth'].includes(k))o[k]=norm(g[k]);});Object.values(o.db||{}).forEach(D=>{if(!D)return;delete D.lk;(D.sessions||[]).forEach(s=>{if(s)delete s.pid;});(D.players||[]).forEach(p=>{if(p){delete p.confirmToken;delete p.seen;}});});return o;};return first(pick(JSON.parse(bj)),pick(JSON.parse(J(G))),'');};
 // 3 the undo step holds the state before the action
 window.__und=()=>undoStack.length;
 window.__undTop=()=>undoStack[undoStack.length-1]||'';
 // 4 nothing of the trainers in the players' data
 window.__plant=()=>{const D=cd();D.players.forEach(p=>{p.note='GEHEIM1';p.notes=[{by:'Ole',t:1,x:'GEHEIM2'}];p.slv={a:'GEHEIM3'};p.prb=[{n:'GEHEIM4',t:1,by:'Ole'}];p.noSb=p.noSb||undefined;});D.sessions.forEach(s=>{s.comments=[{text:'GEHEIM5',user:'Ole',ts:1}];s.rv={g:1,a:'GEHEIM6',w:'GEHEIM7'};});};
 window.__priv=()=>{try{const r=_pvBuildSync(UI.currentTeam,UI.currentSeason);const t=J(r);const m=t.match(/.{60}GEHEIM\d/);return m?m[0]:'';}catch(e){return 'Spielerdaten: '+e.message;}};
};
