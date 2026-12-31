// Flutlicht · Übersicht der Bewertungen (nur lesen; ins Protokoll nur Zahlen).
// Je Team die letzten Termine: anwesend, bewertet (am selben Tag / später),
// "nicht dabei", Stimmen für den Spieler des Spiels. Keine Namen, keine einzelnen Werte.
// Seit 26.11.2026 (Artem: „ты учел, что там есть несколько человек без номера
// телефона?“): von den Anwesenden auch, wie viele eine Telefonnummer haben
// und wie viele die App je geöffnet haben — nur wer sie geöffnet hat, kann
// bewerten.
// Seit 30.11.2026 (Artem: „в матче 1 игрок не выходил на поле“): bei Spielen
// zusätzlich „nicht eingesetzt“ — anwesend, aber laut Spielbericht nicht auf
// dem Platz (oder 0 Minuten eingetragen). Sie werden nicht gefragt; ihre
// Bewertung, falls schon abgegeben, zählt nicht bei „bewertet“.
// Seit 07.12.2026 (Artem: „Да, делай“): je Termin der Median und die Spanne
// der Bewertungen, sobald mindestens MED_MIN bewertet haben — ohne Namen und
// ohne einzelne Werte. Die App schätzt damit die Belastung derer, die da
// waren und nicht bewertet haben (1.2.175); hier sieht man, wie eng die
// Bewertungen eines Termins beieinander liegen.
//   node bewertungen.mjs        (FIREBASE_SERVICE_ACCOUNT im Umfeld)
import { decode, sortKey, berlin, metaKey, notUsed, isTur } from './lib.mjs';

export const MED_MIN = 5;   // wie RPE_EST_MIN in der App
const hasTel = p => String((p && p.phone) || '').replace(/\D/g, '').length >= 6;
const opened = p => !!(+(p && p.seen && p.seen.t));
// ohne Geburtsdatum steht er nicht in der Liste des Gruppen-Links (nur über den persönlichen Link)
const hasBd = p => /(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\.(\d{1,2})\.(\d{4})/.test(String((p && p.birthdate) || ''));

// n = 12 (30.11.: so that the matches of 08.11. and 15.11. are still in the list
// when the percentages are recalculated without those who never came on)
export function summary(blk, season, now, n = 12) {
  const S = (blk && blk.sessions) || [], P = ((blk && blk.players) || []).filter(Boolean);
  const today = berlin(now).day;
  const rows = [];
  S.forEach((s, si) => {
    if (!s || !s.date) return;
    const day = sortKey(s.date, season);
    if (!day || day >= today || isTur(s)) return;   // nobody is asked about a tournament
    const k = metaKey(s);
    let here = 0, tel = 0, app = 0, rated = 0, same = 0, later = 0, nd = 0, nu = 0;
    const vals = [];
    for (const p of P) {
      const un = notUsed(s, p, si);
      if (Array.isArray(p.s) && p.s[si] === 1) { here++; if (hasTel(p)) tel++; if (opened(p)) app++; if (un) nu++; }
      if (un) continue;
      const m = p.rpeMeta && k ? p.rpeMeta[k] : null;
      if (Array.isArray(p.rpe) && typeof p.rpe[si] === 'number') {
        rated++; vals.push(p.rpe[si]);
        if (m && m.s === 'p' && m.t) (berlin(m.t).day === day ? same++ : later++);
      } else if (m && m.nd) nd++;
    }
    const votes = s.type === 'match' ? Object.values((s.mvp && s.mvp.c) || {}).reduce((a, v) => a + (+v || 0), 0) : null;
    vals.sort((a, b) => a - b);
    const h = vals.length >> 1;
    const med = vals.length >= MED_MIN ? (vals.length % 2 ? vals[h] : (vals[h - 1] + vals[h]) / 2) : null;
    rows.push({ day, type: s.type === 'match' ? 'Spiel' : 'Training', here, tel, app, rated, same, later, nd, votes, nu: s.type === 'match' ? nu : null,
      med, lo: med == null ? null : vals[0], hi: med == null ? null : vals[vals.length - 1] });
  });
  return rows.sort((a, b) => a.day - b.day).slice(-n);
}

export function usage(blk, now) {
  const D = 864e5, P = ((blk && blk.players) || []).filter(p => p && !p.gone && !p.trial && !(p.probe && !p.joinDate));
  const u = { n: P.length, ever: 0, d7: 0, d14: 0, app: 0, app14: 0, never: 0, tel: 0, noTel: 0, noTelNever: 0, noBd: 0, noBdNever: 0 };
  for (const p of P) {
    if (hasTel(p)) u.tel++; else { u.noTel++; if (!opened(p)) u.noTelNever++; }
    if (!hasBd(p)) { u.noBd++; if (!opened(p)) u.noBdNever++; }
    const t = +(p.seen && p.seen.t) || 0, a = +(p.seen && p.seen.a) || 0;
    if (t) u.ever++; else u.never++;
    if (t && now - t < 7 * D) u.d7++;
    if (t && now - t < 14 * D) u.d14++;
    if (a) u.app++;
    if (a && now - a < 14 * D) u.app14++;
  }
  return u;
}

// Einsatz (perf: 1 stark, 2 normal, 3 schwach) je Monat — nur Zahlen, für
// „Spieler des Monats“ (1.2.114): wie viel ist überhaupt eingetragen?
export function einsatz(blk, season, now) {
  const S = (blk && blk.sessions) || [], P = ((blk && blk.players) || []).filter(Boolean);
  const today = berlin(now).day, M = {};
  S.forEach((s, si) => {
    if (!s || !s.date) return;
    const day = sortKey(s.date, season);
    if (!day || day >= today) return;
    const m = String(day).slice(0, 6), r = M[m] || (M[m] = { t: 0, sp: 0, mit: 0, up: 0, mid: 0, down: 0, top: {} });
    s.type === 'match' ? r.sp++ : r.t++;
    let any = false;
    P.forEach((p, i) => {
      const v = Array.isArray(p.perf) ? p.perf[si] : null;
      if (v === 1) { r.up++; any = true; r.top[i] = (r.top[i] || 0) + 1; } else if (v === 2) { r.mid++; any = true; } else if (v === 3) { r.down++; any = true; }
    });
    if (any) r.mit++;
  });
  return Object.entries(M).sort().map(([m, r]) => {
    const t = Object.values(r.top);
    return `${m.slice(4)}/${m.slice(0, 4)}: Termine ${r.t + r.sp} (T ${r.t}, S ${r.sp}), mit Einsatz ${r.mit}, ▲ ${r.up}, normal ${r.mid}, ▼ ${r.down}, Spieler mit ▲ ${t.length}, max ▲ eines Spielers ${t.length ? Math.max(...t) : 0}`;
  });
}

const svcOf = e => { const h = (String(e || '').match(/^https:\/\/([^/]+)/) || [])[1] || '?';
  return /apple/.test(h) ? 'Apple' : /google|fcm/.test(h) ? 'Google' : /mozilla/.test(h) ? 'Mozilla' : /windows|wns/.test(h) ? 'Microsoft' : 'andere'; };
export function pushTrainer(subs, now) {
  const out = []; let n = 0;
  for (const [o, devs] of Object.entries(subs || {})) {
    if (o[0] !== 't') continue;
    const list = Object.values(devs || {}).filter(d => d && d.e).sort((a, b) => (b.t || 0) - (a.t || 0)).map(d => {
      const ty = d.dev === 'ios' ? 'iPhone' : d.dev === 'android' ? 'Android' : 'Computer';
      const b = d.t ? berlin(d.t) : null, dd = b ? String(b.day).slice(6, 8) + '.' + String(b.day).slice(4, 6) + '.' : '?';
      const days = d.t ? Math.floor((now - d.t) / 864e5) : null;
      return ty + ' (' + svcOf(d.e) + '), zuletzt erneuert ' + dd + (days != null && days > 8 ? ' – seit ' + days + ' Tagen nicht' : '');
    });
    if (!list.length) continue;
    out.push('Trainer ' + (++n) + ': ' + list.length + (list.length === 1 ? ' Gerät' : ' Geräte') + ' – ' + list.join('; '));
  }
  return out;
}

const line = r => `${String(r.day).slice(6, 8)}.${String(r.day).slice(4, 6)}. ${r.type}: anwesend ${r.here} (mit Telefon ${r.tel}, App je geöffnet ${r.app}), bewertet ${r.rated}`
  + ` (selber Tag ${r.same}, später ${r.later}), nicht dabei ${r.nd}` + (r.nu == null ? '' : `, nicht eingesetzt ${r.nu}`) + (r.votes === null ? '' : `, Stimmen ${r.votes}`)
  + (r.med == null ? '' : `, Median ${r.med} (${r.lo}–${r.hi})`);
export { line };

if (import.meta.url === `file://${process.argv[1]}`) {
  const { default: admin } = await import('firebase-admin');
  const DB_URL = 'https://fc-frohlinde-ea23f-default-rtdb.europe-west1.firebasedatabase.app';
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), databaseURL: DB_URL });
  const G = decode((await admin.database().ref('fcf_data/db').get()).val()) || {};
  const now = Date.now(), d = new Date(now), y = d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  const season = y + '/' + String(y + 1).slice(-2);
  for (const [key, blk] of Object.entries(G)) {
    if (!key.endsWith('__' + season) || !blk || !Array.isArray(blk.sessions)) continue;
    const team = key.slice(0, key.indexOf('__'));
    const rows = summary(blk, season, now);
    if (!rows.length) continue;
    rows.forEach(r => console.log(team + ' ' + line(r)));
    console.log(`::notice title=Bewertungen ${team}::` + rows.map(line).join(' || '));
    // App-Nutzung der Spieler (1.2.110): nur Zahlen
    const u = usage(blk, now);
    console.log(`::notice title=Einsatz ${team}::` + einsatz(blk, season, now).join(' || '));
    console.log(`::notice title=Nutzung ${team}::Spieler ${u.n}: je geöffnet ${u.ever}, letzte 7 Tage ${u.d7}, letzte 14 Tage ${u.d14}, als App installiert (je) ${u.app}, als App letzte 14 Tage ${u.app14}, nie geöffnet ${u.never}, mit Telefon ${u.tel}, ohne Telefon ${u.noTel} (davon nie geöffnet ${u.noTelNever}), ohne Geburtsdatum ${u.noBd} (davon nie geöffnet ${u.noBdNever})`);
  }
  // Push: Dienste der Geräte von Spielern (Apple = iPhone/iPad, Google = Android/Chrome)
  const subs = (await admin.database().ref('fcf_push/subs').get()).val() || {};
  const svc = {};
  for (const [o, devs] of Object.entries(subs)) {
    if (o[0] !== 'p') continue;
    for (const d of Object.values(devs || {})) {
      if (!d || !d.e) continue;
      const h = (String(d.e).match(/^https:\/\/([^/]+)/) || [])[1] || '?';
      const k = /apple/.test(h) ? 'Apple' : /google|fcm/.test(h) ? 'Google' : /mozilla/.test(h) ? 'Mozilla' : /windows|wns/.test(h) ? 'Microsoft' : 'andere';
      svc[k] = (svc[k] || 0) + 1;
    }
  }
  console.log('::notice title=Push Spieler::' + (Object.entries(svc).map(([k, c]) => k + ' ' + c).join(', ') || 'keine'));
  // Push der Trainer (26.11.2026, Artem: „у меня только телефон и ноутбук“ —
  // ein Trainer, drei Geräte): je Trainer ohne Namen jedes Gerät mit Art,
  // Dienst und wann die App es zuletzt erneuert hat (beim Start, höchstens
  // einmal pro Woche) — ein Gerät, das seit Wochen nicht erneuert wurde, ist
  // z. B. die alte Adresse vor dem Umzug (16.11.).
  console.log('::notice title=Push Trainer::' + (pushTrainer(subs, Date.now()).join(' || ') || 'keine'));
  process.exit(0);
}
