// Turnier (1.2.192) in den Aufträgen: die Texte aufs Handy und im Kalender, keine Frage nach Belastung und
// Abstimmung. node test_turnier.mjs
import { plan, planSquad, berlin, ownerOf, lastSession, anyDue } from './lib.mjs';
import { rollCall, cancellations, lineup, rpeAskDue, rpeAsk, birthdays } from './trainer.mjs';
import { buildIcs } from './kalender.mjs';
import { summary } from './bewertungen.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fails++; };
const at = (d, h, m) => berlin(Date.UTC(2027, 0, d, h - 1, m || 0)), season = '2026/27', team = 'U19';
const mk = (label, extra) => Object.assign({ date: 'So 3.01', type: 'match', mk: 'tur', label, time: '10:00', duration: 240, homeAway: 'away', location: 'Sporthalle Lindenau' }, extra || {});
const W = (label, extra) => { const sessions = [{ date: 'Fr 11.12', type: 'training', time: '18:30', duration: 90 }, mk(label, extra), { date: 'Di 5.01', type: 'training', time: '18:30', duration: 90 }];
  const players = ['Max', 'Ali', 'Tom'].map((name, i) => ({ name, confirmToken: 'tok' + i, birthdate: i ? '2008-05-05' : '2008-01-03', s: [1, [4, 3, 0][i], 3] }));
  return { team, season, sessions, players, owners: new Set(players.map(p => ownerOf(p.confirmToken))), sent: {} }; };
const texts = l => l.map(x => x.payload.title + ' | ' + x.payload.body);

// the evening before: who has not answered
let w = W('Hallencup Lindenau'); let r = texts(plan({ ...w, now: at(2, 18, 0) }));
ok(r.length === 1 && r[0] === 'Morgen Hallencup Lindenau, 10:00 | Bist du dabei? Sag kurz zu oder ab.', 'Abend davor: ' + r.join(' // '));
w = W('TuS Musterstadt'); r = texts(plan({ ...w, now: at(2, 18, 0) }));
ok(/^Morgen Turnier TuS Musterstadt, 10:00/.test(r[0]), 'ein Name ohne „Turnier“: ' + r[0]);
w = W('Hallencup Lindenau', { remind: { t: at(1, 17, 0).ts, by: 'Ole' } }); r = texts(plan({ ...w, now: at(1, 17, 5) }));
ok(r.length === 1 && /^Hallencup Lindenau am So 3\.01, 10:00/.test(r[0]), '„Erinnern“: ' + r.join(' // '));

// the squad
w = W('Hallencup Lindenau', { squad: { p: ['Max'], out: [], meet: '09:00', where: 'Bahnhof', t: at(2, 10, 0).ts, by: 'Ole' } });
r = texts(planSquad({ ...w, told: {}, now: at(2, 11, 0) }));
ok(r.length === 1 && r[0] === 'Du bist im Kader für morgen | Treffpunkt 09:00, Bahnhof. Beginn 10:00, Hallencup Lindenau.', 'Kader: ' + r.join(' // '));
w = W('', { squad: { p: ['Max'], out: [], meet: '09:00', t: at(2, 10, 0).ts, by: 'Ole' } }); r = texts(planSquad({ ...w, told: {}, now: at(2, 11, 0) }));
ok(/Treffpunkt 09:00\. Beginn 10:00\.$/.test(r[0]), 'ohne Namen: ' + r[0]);

// afterwards: nothing about the load, no vote – the training two days later as always
const cfg = undefined;
w = W('Hallencup Lindenau'); w.players.forEach(p => { p.s[1] = 1; });
r = []; for (let h = 8; h < 22; h++) for (const d of [3, 4]) for (const m of [0, 30]) r.push(...plan({ ...w, now: at(d, h, m), cfg }).filter(x => x.key.endsWith('m')));
ok(!r.length, 'am Tag selbst und danach keine Frage nach Belastung und Abstimmung');
ok(!anyDue(w.sessions, season, at(3, 15, 0)) && !anyDue(w.sessions, season, at(4, 12, 0)) === !anyDue(w.sessions.slice(2), season, at(4, 12, 0)), 'die Spieler werden dafür nicht gelesen');
r = plan({ ...w, now: at(5, 20, 45) }).map(x => x.kind); ok(r.length === 3 && r.every(x => x === 'rpe'), 'das Training danach fragt wie immer ' + r.join());
w.sessions[1].mk = 'test'; r = plan({ ...w, now: at(3, 15, 0) }).map(x => x.kind); ok(r.length === 3 && r.every(x => x === 'rpe'), 'zum Vergleich ein Testspiel: Belastung wird gefragt');

// the trainers
w = W('Hallencup Lindenau'); let t = rollCall(w, at(4, 9, 0)); ok(t.length === 1 && /^Hallencup Lindenau So 3\.01/.test(t[0].body), 'Anwesenheit fehlt: ' + (t[0] && t[0].body));
t = lineup(w, at(3, 8, 15)); ok(t.length === 1 && t[0].title === 'Hallencup Lindenau heute 10:00', 'wer kommt: ' + (t[0] && t[0].title));
t = cancellations(w, at(3, 8, 15), { 'k0103-1000m': { Max: 4, Ali: 3, Tom: 4 } }).items; ok(t.length === 1 && /^Absage: Turnier heute 10:00/.test(t[0].title), 'Absage: ' + (t[0] && t[0].title));
t = birthdays(w, at(2, 19, 0), true); ok(/Morgen Turnier um 10:00\./.test(t.body), 'Geburtstag am Turniertag: ' + t.body);
w.players.forEach(p => { p.s[1] = 1; }); ok(!rpeAskDue(w, at(4, 10, 5)).length && !rpeAsk(w, at(4, 10, 5)).length, 'keine Erinnerung an die Trainer, nach der Belastung zu fragen');
w.sessions[1].mk = 'liga'; ok(rpeAsk(w, at(4, 10, 5)).length === 1, '… bei einem Spiel schon');

// calendar feed, the evaluation of the ratings, the last event
w = W('Hallencup Lindenau', { squad: { p: ['Max'], out: [], meet: '09:00', where: 'Bahnhof', t: 1 } });
const ics = buildIcs({ team, season, sessions: w.sessions, events: [], now: at(1, 12, 0), club: 'Demo' }).replace(/\r\n /g, '');
ok(/SUMMARY:Hallencup Lindenau/.test(ics) && /Beginn 10:00/.test(ics) && /Treffpunkt 09:00/.test(ics) && !/Anstoß|Auswärtsspiel|Spiel gegen/.test(ics) && /DTSTART[^\n]*20270103T100000/.test(ics) && /DTEND[^\n]*20270103T140000/.test(ics), 'Kalender: ' + (ics.match(/SUMMARY:Hall.*/) || [''])[0]);
w.players.forEach(p => { p.s[1] = 1; }); r = summary(w, season, at(6, 12, 0).ts); ok(r.every(x => x.day !== 20270103) && r.some(x => x.day === 20270105), 'die Auswertung der Bewertungen lässt das Turnier weg');
const l = lastSession({ ...w, now: at(3, 15, 0) }); ok(l && l.tur === true && l.match === true, 'der letzte Termin ist als Turnier erkannt');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
