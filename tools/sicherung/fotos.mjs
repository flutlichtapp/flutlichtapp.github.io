// Flutlicht · Sicherung — photos of people who are gone for good (1.2.197; Artem 01.01.2027: photos of players
// and trainers who have been deleted for good are to go from the database, the earlier ones too).
//
// The photos lie apart from the data: fcf_media/photos/<id> and rev/<id>, the data only point to them. Whoever is
// deleted stays in the bin for 30 days (the app clears it, _tidyOnce). After that – or deleted there, or a trainer
// removed, a whole team – nothing points to his photo any more, but it stayed in the database. After the night's
// copy this job looks for those:
//   – a photo nothing points to goes to fcf_safe/fotos/<id> {t, rev, ph}, which only this job can read, and is
//     deleted there after KEEP_DAYS, like all the other copies. Does something point to it again by then (a copy
//     was restored), it comes back with the next run.
//   – a photo younger than a day stays: it goes up before the data that point to it.
//   – a player's own part (fcf_pv/<key>, his link) has his picture in it too: it goes when his code is in no team,
//     no season and not in the bin. The app writes it again as soon as it is needed.
// The log shows numbers only: the repository is public.
import crypto from 'node:crypto';

export const KEEP_DAYS = 30, YOUNG_MS = 864e5;
const DAY = 864e5;
export const pvKey = token => crypto.createHash('sha256').update('fcf-pv|' + token).digest('hex');

// What the data point to: ids of photos (shown: those with a picture to show), codes of players. All that is in the
// data counts, the bin too: a photo taken away while something points to it would make every device ask for all
// photos again with each change.
export function verweise(fcf_data) {
  const fotos = new Set(), shown = new Set(), codes = new Set();
  const walk = o => {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v !== 'string') walk(v);
      else if (!v) continue;
      else if (k === '__media') { fotos.add(v); shown.add(v); } else if (k.startsWith('_mid_')) fotos.add(v);
      else if (k === 'confirmToken') codes.add(v);
    }
  };
  walk(fcf_data);
  return { fotos, shown, codes };
}

// db: get, set, remove, keys (the names one level below a path, without what is in them)
export async function fotosAufraeumen({ db, ts = Date.now(), log = console.log }) {
  const fcf_data = await db.get('fcf_data');
  if (!fcf_data || !fcf_data.db || !fcf_data.version) { log('Daten unvollständig gelesen – nichts angefasst'); return { ok: false }; }
  const { fotos, shown, codes } = verweise(fcf_data);
  const ids = await db.keys('fcf_media/photos'), rev = (await db.get('fcf_media/rev')) || {}, safe = await db.keys('fcf_safe/fotos');
  const used = ids.filter(id => fotos.has(id)), out = { ok: true, used: used.length, away: 0, young: 0, back: 0, gone: 0, parts: 0, partsGone: 0,
    miss: [...shown].filter(id => !ids.includes(id) && !safe.includes(id)).length };
  // Photos there, and not one in use: then something is wrong with what was read, not with the photos
  if (ids.length && !used.length) { log(`${ids.length} da, keines in Gebrauch – nichts angefasst`); return { ok: false }; }

  for (const id of safe) {
    const t = +(await db.get('fcf_safe/fotos/' + id + '/t')) || 0;
    if (fotos.has(id) && !ids.includes(id)) {
      const r = await db.get('fcf_safe/fotos/' + id);
      await db.set('fcf_media/photos/' + id, r.ph); await db.set('fcf_media/rev/' + id, r.rev || ts);
      await db.remove('fcf_safe/fotos/' + id); out.back++;
    } else if (fotos.has(id) || t <= ts - KEEP_DAYS * DAY) { await db.remove('fcf_safe/fotos/' + id); out.gone++; }
  }
  for (const id of ids) {
    if (fotos.has(id)) continue;
    if (+rev[id] > ts - YOUNG_MS) { out.young++; continue; }
    const ph = await db.get('fcf_media/photos/' + id);
    if (typeof ph === 'string') await db.set('fcf_safe/fotos/' + id, { t: ts, rev: +rev[id] || 0, ph });
    await db.remove('fcf_media/photos/' + id); await db.remove('fcf_media/rev/' + id); out.away++;
  }

  const parts = await db.keys('fcf_pv'), ok = new Set([...codes].map(pvKey)), mine = parts.filter(k => ok.has(k));
  out.parts = mine.length;
  if (mine.length) for (const k of parts) if (!ok.has(k)) { await db.remove('fcf_pv/' + k); out.partsGone++; }

  log(`${out.used} in Gebrauch, ${out.away} ohne Person weggelegt${out.young ? `, ${out.young} noch zu neu` : ''}, ${out.back} zurückgeholt, ${out.gone} nach ${KEEP_DAYS} Tagen gelöscht${out.miss ? `, ${out.miss} fehlen` : ''}. Spieler-Ausschnitte: ${out.parts} in Gebrauch, ${out.partsGone} gelöscht`);
  return out;
}
