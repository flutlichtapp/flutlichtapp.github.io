// node test_bewertungen.mjs — Zahlen der Übersicht „Bewertungen“ (erfundene Daten)
import { summary, usage, pushTrainer, line } from './bewertungen.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fails++; };
const now = Date.UTC(2026, 10, 26, 12);
const S = [{ date: '20.11.', type: 'training', start: '18:30' }, { date: '24.11.', type: 'training', start: '18:30' }];
const seen = { t: now - 3 * 864e5 };
const P = [
  { name: 'A', phone: '0170 1234567', birthdate: '2008-03-09', seen, s: [1, 1], rpe: [null, 6] },
  { name: 'B', phone: '+49 171 2345678', birthdate: '09.03.2008', seen, s: [1, 1], rpe: [null, 5] },
  { name: 'C', phone: '', s: [1, 1] },                       // ohne Telefon, nie geöffnet
  { name: 'D', seen, s: [1, 3] },                            // ohne Telefon, geöffnet
  { name: 'E', phone: '0172 3456789', birthdate: '2008-05-01', s: [3, 1] },           // mit Telefon, nie geöffnet
  { name: 'F', phone: '123', birthdate: '2008-07-02', seen, s: [1, 1], rpe: [null, 7] } // keine echte Nummer
];
const r = summary({ sessions: S, players: P }, '2026/27', now);
ok(r.length === 2, 'zwei Termine');
ok(r[0].here === 5 && r[0].tel === 2 && r[0].app === 4 && r[0].rated === 0, '20.11.: anwesend 5, mit Telefon 2, App je geöffnet 4, bewertet 0 – ' + JSON.stringify(r[0]));
ok(r[1].here === 5 && r[1].tel === 3 && r[1].app === 3 && r[1].rated === 3, '24.11.: anwesend 5, mit Telefon 3, App je geöffnet 3, bewertet 3 – ' + JSON.stringify(r[1]));
// Spiel mit Spielbericht: wer nicht auf dem Platz war, zählt als „nicht eingesetzt“, seine Bewertung nicht
{
  const S2 = [{ date: '22.11.', type: 'match', start: '13:00', duration: 90, rep: { st: ['A', 'B'], sub: [{ m: 60, i: 'F', o: 'B' }], off: {} } },
    { date: '15.11.', type: 'match', start: '13:00', duration: 90 }];
  const P2 = [{ name: 'A', seen, s: [1, 1], rpe: [6, 5] }, { name: 'B', seen, s: [1, 1], rpe: [null, null] }, { name: 'F', seen, s: [1, 1], rpe: [4, null] },
    { name: 'G', seen, s: [1, 1], rpe: [3, 2] }, { name: 'H', seen, s: [1, 1], rpe: [null, null] }];
  const r2 = summary({ sessions: S2, players: P2 }, '2026/27', now);
  const m = r2.find(x => x.day % 10000 === 1122), o = r2.find(x => x.day % 10000 === 1115);
  ok(m && m.here === 5 && m.nu === 2 && m.rated === 2, '22.11. Spiel mit Bericht: anwesend 5, nicht eingesetzt 2, bewertet 2 (die Bewertung des Bankspielers zählt nicht) – ' + JSON.stringify(m));
  ok(o && o.here === 5 && o.nu === 0 && o.rated === 2, '15.11. Spiel ohne Bericht: niemand „nicht eingesetzt“ – ' + JSON.stringify(o));
  ok(r[0].nu === null, 'Training: keine Angabe „nicht eingesetzt“');
}
const u = usage({ players: P }, now);
ok(u.noBd === 2 && u.noBdNever === 1, 'ohne Geburtsdatum 2 (davon nie geöffnet 1) – C und D');
ok(u.n === 6 && u.tel === 3 && u.noTel === 3 && u.noTelNever === 1, 'Nutzung: 6 Spieler, mit Telefon 3, ohne 3 (davon nie geöffnet 1) – ' + JSON.stringify(u));
const subs = { tAAA: { a: { e: 'https://fcm.googleapis.com/x', dev: 'android', t: now - 864e5 }, b: { e: 'https://fcm.googleapis.com/y', dev: 'android', t: now - 12 * 864e5 }, c: { e: 'https://wns2-par02p.notify.windows.com/z', dev: 'other', t: now - 2 * 864e5 } },
  pBBB: { a: { e: 'https://web.push.apple.com/q', dev: 'ios', t: now } } };
const pt = pushTrainer(subs, now);
ok(pt.length === 1 && /^Trainer 1: 3 Geräte – Android \(Google\), zuletzt erneuert 25\.11\.; Computer \(Microsoft\), zuletzt erneuert 24\.11\.; Android \(Google\), zuletzt erneuert 14\.11\. – seit 12 Tagen nicht$/.test(pt[0]), 'Push Trainer: ' + pt[0]);
ok(!/BBB|AAA|fcm\.googleapis\.com\/x/.test(pt.join()), 'keine Kennungen, keine Adressen');
// Median und Spanne (07.12.): erst ab fünf Bewertungen, ohne die der nicht Eingesetzten
{
  const mk = (n, v) => ({ name: n, seen, s: [1], rpe: v == null ? [] : [v] });
  const S2 = [{ date: '01.12.', type: 'training', start: '18:30' }];
  const now2 = Date.UTC(2026, 11, 3, 12);
  let q = summary({ sessions: S2, players: [mk('A', 4), mk('B', 6), mk('C', 8), mk('D', 7), mk('E', null)] }, '2026/27', now2)[0];
  ok(q.rated === 4 && q.med === null && !/Median/.test(line(q)), 'vier Bewertungen: kein Median – ' + line(q));
  q = summary({ sessions: S2, players: [mk('A', 4), mk('B', 6), mk('C', 8), mk('D', 7), mk('E', 6), mk('F', null)] }, '2026/27', now2)[0];
  ok(q.med === 6 && q.lo === 4 && q.hi === 8 && /, Median 6 \(4–8\)$/.test(line(q)), 'fünf Bewertungen: Median 6 (4–8) – ' + line(q));
  q = summary({ sessions: S2, players: [mk('A', 4), mk('B', 6), mk('C', 8), mk('D', 7), mk('E', 6), mk('F', 5)] }, '2026/27', now2)[0];
  ok(q.med === 6 && /Median 6 \(4–8\)/.test(line(q)), 'sechs Bewertungen: Median = Mitte der beiden mittleren (6) – ' + line(q));
  q = summary({ sessions: S2, players: [mk('A', 4), mk('B', 5), mk('C', 8), mk('D', 7), mk('E', 6), mk('F', 9)] }, '2026/27', now2)[0];
  ok(q.med === 6.5, 'gerade Zahl: 6 und 7 → 6.5 – ' + line(q));
  // Spiel: die Bewertung eines nicht Eingesetzten zählt nicht in den Median
  const M = [{ date: '29.11.', type: 'match', start: '13:00', rep: { st: ['A', 'B', 'C', 'D', 'E'], sub: [] } }];
  q = summary({ sessions: M, players: [mk('A', 8), mk('B', 8), mk('C', 8), mk('D', 8), mk('E', 8), mk('Bank', 2)] }, '2026/27', now2)[0];
  ok(q.nu === 1 && q.rated === 5 && q.lo === 8 && q.med === 8, 'Spiel: Bank-Bewertung nicht im Median – ' + line(q));
  ok(!/\bA\b|Bank/.test(line(q)), 'keine Namen in der Zeile');
}
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
