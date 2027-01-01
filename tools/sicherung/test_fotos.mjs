// Tests: photos nobody belongs to any more (fotos.mjs). node test_fotos.mjs — database in memory, no dependencies.
import { fotosAufraeumen, verweise, pvKey, KEEP_DAYS } from './fotos.mjs';
import { kontenPruefen } from './konten.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; }; const J = JSON.stringify, DAY = 864e5, T = Date.UTC(2027, 0, 2, 2, 23);
function mem(init) {
  const root = JSON.parse(J(init)), seg = p => p.split('/').filter(Boolean), at = p => { let o = root; for (const k of seg(p)) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o === undefined ? null : o; };
  const set = (p, v) => { const s = seg(p); let o = root; for (const k of s.slice(0, -1)) { if (typeof o[k] !== 'object' || o[k] == null) o[k] = {}; o = o[k]; } if (v == null) delete o[s.at(-1)]; else o[s.at(-1)] = JSON.parse(J(v)); };
  const reads = [], writes = [];
  return { root, reads, writes, get: async p => { reads.push(p); const v = at(p); return v == null ? null : JSON.parse(J(v)); }, set: async (p, v) => { writes.push(p); set(p, v); }, remove: async p => { writes.push('-' + p); set(p, null); }, keys: async p => Object.keys(at(p) || {}) };
}
const ph = id => 'data:image/jpeg;base64,' + id.repeat(600), arr = v => ({ __arr: 1, v }), pic = (id, v = 5) => ({ photo: { __media: id, v }, _mid_photo: id });
const pl = (n, id, x) => Object.assign({ name: n, confirmToken: 'code-' + n, s: arr([1]) }, id ? pic(id) : {}, x);
// as the app stores it: two seasons (Ali in both with one photo), a trainer, the crest, a title picture, the bin
const data = () => ({ version: 20, db: { 'U19__2025__SL__26': { players: arr([pl('Ali', 'mali'), pl('Alt', 'malt')]), sessions: arr([]) }, 'U19__2026__SL__27': { players: arr([pl('Ali', 'mali'), pl('Tom', 'mtom'), pl('Ohne'), { name: 'Leer', confirmToken: 'code-Leer', _mid_photo: 'mleer' }]), sessions: arr([]) } },
  trainers: arr([Object.assign({ id: 't1', name: 'Ole Test' }, pic('mole'))]), clubLogo: { __media: 'mlogo', v: 1 }, _mid_clubLogo: 'mlogo', __rules: { U19: { heroPhoto: { __media: 'mhero', v: 1 }, _mid_heroPhoto: 'mhero' } },
  trash: arr([{ id: 'tr1', kind: 'player', deletedAt: T - 3 * DAY, payload: pl('Korb', 'mkorb') }, { id: 'tr2', kind: 'session', deletedAt: T - 5 * DAY, payload: { session: { date: 'Di 8.12' } } }]) });
const IDS = ['mali', 'malt', 'mtom', 'mleer', 'mole', 'mlogo', 'mhero', 'mkorb', 'mvorbei', 'mweg1', 'mweg2', 'mneu'];
const world = f => { const w = { fcf_data: data(), fcf_media: { photos: {}, rev: {} }, fcf_pv: {} }; IDS.forEach(i => { w.fcf_media.photos[i] = ph(i); w.fcf_media.rev[i] = T - 90 * DAY; }); w.fcf_media.rev.mneu = T - 3600e3; w.fcf_media.rev.mfort = T - 200 * DAY;
  ['Ali', 'Alt', 'Tom', 'Ohne', 'Korb', 'Vorbei', 'Weg', 'Alter-Link'].forEach(n => { w.fcf_pv[pvKey('code-' + n)] = { t: 1, h: 'x', j: '{"photo":"data:image/jpeg;base64,AA"}' }; }); if (f) f(w); return mem(w); };
const run = async (db, ts = T) => { const l = []; const r = await fotosAufraeumen({ db, ts, log: x => l.push(x) }); return { r, l: l.join(' | ') }; }, left = db => Object.keys(db.root.fcf_media.photos).sort().join();

{ const v = verweise(data()); ok([...v.fotos].sort().join() === 'mali,malt,mhero,mkorb,mleer,mlogo,mole,mtom' && [...v.codes].sort().join() === 'code-Ali,code-Alt,code-Korb,code-Leer,code-Ohne,code-Tom', 'points to: both seasons, trainers, crest, title picture, the bin'); }
{ const db = world(), before = J(db.root.fcf_data), { r, l } = await run(db);
  ok(left(db) === 'mali,malt,mhero,mkorb,mleer,mlogo,mneu,mole,mtom' && r.away === 3 && r.used === 8 && r.young === 1, 'gone: the three nobody belongs to; a photo from an hour ago waits: ' + l);
  ok(J(db.root.fcf_data) === before && !db.writes.some(w => /fcf_data/.test(w)), 'the data themselves are only read');
  ok(Object.keys(db.root.fcf_safe.fotos).sort().join() === 'mvorbei,mweg1,mweg2' && db.root.fcf_safe.fotos.mweg1.ph === ph('mweg1') && db.root.fcf_safe.fotos.mweg1.t === T && !db.root.fcf_media.rev.mweg1, 'they lie in the protected part, with their date');
  ok(!db.reads.includes('fcf_media') && !db.reads.includes('fcf_media/photos') && db.reads.filter(x => /^fcf_media\/photos\//.test(x)).length === 3, 'only the three are fetched, not all photos');
  const k = Object.keys(db.root.fcf_pv); ok(k.length === 5 && ['Ali', 'Alt', 'Tom', 'Ohne', 'Korb'].every(n => k.includes(pvKey('code-' + n))) && r.partsGone === 3, 'players\' own parts: only whoever is in a season or in the bin; an old link is gone too');
  ok(/^8 in Gebrauch, 3 ohne Person weggelegt, 1 noch zu neu, 0 zurückgeholt, 0 nach 30 Tagen gelöscht\. Spieler-Ausschnitte: 5 in Gebrauch, 3 gelöscht$/.test(l) && !/Ali|mweg|code/.test(l), 'the log: numbers only');
  const again = await run(db, T + 3600e3); ok(again.r.away === 0 && again.r.partsGone === 0 && again.r.gone === 0, 'run again: nothing more to do');
  // a copy from these days is restored: one of them is there again
  db.root.fcf_data.db['U19__2026__SL__27'].players.v.push(pl('Weg', 'mweg1')); const b2 = await run(db, T + 2 * DAY);
  ok(b2.r.back === 1 && db.root.fcf_media.photos.mweg1 === ph('mweg1') && db.root.fcf_media.rev.mweg1 === T - 90 * DAY && !db.root.fcf_safe.fotos.mweg1, 'a copy was restored: his photo comes back by itself');
  const b3 = await run(db, T + KEEP_DAYS * DAY - 1); ok(b3.r.gone === 0 && db.root.fcf_safe.fotos.mweg2, 'on the 30th day the copy is still there'); const b4 = await run(db, T + KEEP_DAYS * DAY);
  ok(b4.r.gone === 2 && !Object.keys(db.root.fcf_safe.fotos || {}).includes('mweg2') && left(db).includes('mali'), 'after 30 days it is gone for good: ' + b4.l); }
{ const db = world(w => { w.fcf_data.trash.v[0].deletedAt = T - 40 * DAY; w.fcf_data.trash.v[1] = null; }); const { r } = await run(db); ok(left(db).includes('mkorb') && r.miss === 0, 'past its time in the bin but still there: the photo waits until the app has cleared it');
  db.root.fcf_data.trash = null; const b = await run(db, T + DAY); ok(!left(db).includes('mkorb') && b.r.away === 2 && b.r.partsGone === 1, '… then it goes, and so does his own part'); }
{ const db = world(w => { delete w.fcf_media.photos.mtom; }); const { r, l } = await run(db); ok(r.miss === 1 && / gelöscht, 1 fehlen\. Spieler/.test(l), 'a picture that should be there and is not: the log says how many'); }
{ // nothing that looks half read is acted upon
  for (const [n, f] of [['no data', w => { w.fcf_data = null; }], ['no teams', w => { delete w.fcf_data.db; }], ['no version', w => { delete w.fcf_data.version; }], ['not one photo in use', w => { w.fcf_data = { version: 20, db: { x: { players: arr([{ name: 'A' }]) } } }; }]]) { const db = world(f), b = J(db.root), { r, l } = await run(db); ok(r.ok === false && J(db.root) === b && !db.writes.length && /nichts angefasst$/.test(l), n + ': nothing touched'); }
  const db = world(w => { w.fcf_pv = { abc: { t: 1 }, def: { t: 1 } }; }); const { r } = await run(db); ok(r.partsGone === 0 && Object.keys(db.root.fcf_pv).length === 2, 'not one part known: none deleted'); }
{ const db = world(w => { w.fcf_media = { photos: {}, rev: {} }; w.fcf_pv = {}; }); const { r, l } = await run(db); ok(r.ok && r.used === 0 && r.away === 0, 'a club without photos: ' + l); }
{ const db = world(w => { w.fcf_data.db['U19__2026__SL__27'].players = { __arr: 1, v: { 0: pl('Ali', 'mali'), 7: pl('Tom', 'mtom') } }; }); await run(db); ok(left(db).includes('mtom') && !left(db).includes('mweg1'), 'lists with gaps, as the database returns them'); }
// ── konten.mjs: who can still read the database ──
{ const arrT = { __arr: 1, v: [{ id: 't1', name: 'Ole Test' }, { id: 't2', name: 'Kai Muster' }, { name: 'Alt Ohne' }] }, inv = (role, trainerId, used, x) => Object.assign({ role, trainerId, used, name: 'X' }, x);
  const w = { fcf_data: { trainers: arrT }, fcf_invites: { a: inv('admin', '', 'u1'), b: inv('trainer', 't1', 'u2'), c: inv('admin', 't2', 'u3'), d: inv('trainer', 't9', 'u4'), e: inv('trainer', 't8', 'u5', { revoked: 1 }), f: inv('trainer', '', 'u6', { name: 'alt ohne' }), g: inv('trainer', 't1', 'andere') }, fcf_members: { u1: { code: 'a' }, u2: { code: 'b' }, u3: { code: 'c' }, u4: { code: 'd' }, u5: { code: 'e' }, u6: { code: 'f' }, u7: { code: 'g' }, u8: { code: 'weg' } } };
  const l = [], db = mem(w), k = await kontenPruefen({ db, log: x => l.push(x) }); ok(J(k) === '{"trainer":3,"admin":1,"lost":1}' && /^::warning title=Konten::Zugang haben 3 Trainer und 1 Admin ohne Trainer-Eintrag; ohne Trainer in der Liste: 1$/.test(l[0]) && !db.writes.length, 'accounts: one belongs to a trainer who was removed; counted, nothing changed: ' + l[0]);
  delete w.fcf_members.u4; const l2 = []; await kontenPruefen({ db: mem(w), log: x => l2.push(x) }); ok(/^::notice title=Konten::.*Liste: 0$/.test(l2[0]), '… none left: only a note');
  const l3 = []; ok(await kontenPruefen({ db: mem({ fcf_members: w.fcf_members }), log: x => l3.push(x) }) === null && /nicht gelesen/.test(l3[0]), 'no list of trainers: no verdict'); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
