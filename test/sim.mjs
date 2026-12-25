import { Game } from '../src/game.js';
import assert from 'node:assert';
const g = new Game(); let t = 1000;
const mk = (n) => { const m = { role: null, pid: null }; g.hello(m, { role: 'player', realName: n, gameName: n }); return m; };
const A = mk('A'), B = mk('B'), C = mk('C'), D = mk('D');
const H = { role: 'host' }; assert(g.hello(H, { role: 'host', pin: '7747' }) && H.role === 'host');
assert(g.hello({}, { role: 'host', pin: '0000' }).err === 'badpin');
const h = (m) => g.handle(H, m, t);
const ids = [A, B, C, D].map((x) => x.pid);
// photos: a screen is only given a photo URL when that photo exists, and players only see their own
const g2 = new Game(); g2.photos = new Set(['ishita']); const m2 = { role: null, pid: null }; g2.hello(m2, { role: 'player', realName: 'Ishita Shah', gameName: 'Tinsel' });
const o2 = { role: null, pid: null }; g2.hello(o2, { role: 'player', realName: 'Bob', gameName: 'Bobby' }); const P2 = { role: 'presenter' }; g2.hello(P2, { role: 'presenter', pin: '7747' });
assert.equal(g2.view(P2, 1).players.find((p) => p.gameName === 'Tinsel').photo, 'img/ishita.jpg?v=0');
assert.equal(g2.view(P2, 1).players.find((p) => p.gameName === 'Bobby').photo, undefined);
assert.equal(g2.view(o2, 1).players.find((p) => p.gameName === 'Tinsel').photo, undefined);
// newlywed guide: host opens it, presenter sees it, host closes it
const P = { role: 'presenter' }; g.hello(P, { role: 'presenter', pin: '7747' });
h({ t: 'round', n: 3 }); assert(!g.view(P, t).guideOpen && !g.view(P, t).guide);
h({ t: 'guide', v: true }); assert(g.view(P, t).guideOpen && g.view(P, t).guide.includes('revive')); assert(g.view(H, t).guide);
h({ t: 'guide', v: false }); assert(!g.view(P, t).guideOpen && !g.view(P, t).guide);
// round 1
h({ t: 'team', kind: 'teams', ids: [ids[0], ids[1]] }); h({ t: 'round', n: 1 }); h({ t: 'tile', c: 0, i: 2 });
assert(g.handle(A, { t: 'buzz' }, t)); assert(!g.handle(A, { t: 'buzz' }, t)); g.handle(C, { t: 'buzz' }, t);
h({ t: 'judge', ok: true });
assert.equal(g.s.players[ids[0]].score, 30); assert.equal(g.s.players[ids[1]].score, 30); // correct answer: points go to the player and their partner
// round 2
h({ t: 'round', n: 2 }); h({ t: 'openQ', qi: 1 });
{ const qa = (await import('../src/questions.js')).default.tf[1].a; g.handle(A, { t: 'answer', v: qa }, t); g.handle(B, { t: 'answer', v: !qa }, t); } h({ t: 'reveal' });
assert.equal(g.s.players[ids[0]].score, 40); assert.deepEqual(g.s.last.wrong, [ids[1]]);
// round 3: elimination
h({ t: 'round', n: 3 }); h({ t: 'openQ', qi: 0 });
{ const ta = (await import('../src/questions.js')).default.taller[0].ans; g.handle(A, { t: 'answer', v: ta }, t); g.handle(B, { t: 'answer', v: ta === 'a' ? 'b' : 'a' }, t); } h({ t: 'reveal' });
assert(g.s.players[ids[1]].elim && !g.s.players[ids[0]].elim);
h({ t: 'round', n: 4 }); assert(!g.s.players[ids[1]].elim); h({ t: 'undo' }); assert(g.s.players[ids[1]].elim); // eliminated in round 3 only
h({ t: 'undo' }); assert(!g.s.players[ids[1]].elim);
// round 5 pairs
h({ t: 'round', n: 5 }); h({ t: 'team', kind: 'pairs', ids: [ids[0], ids[2]] });
const QF = (await import('../src/questions.js')).default.film;
for (let q = 0; q < QF.length; q++) { h({ t: 'openQ', qi: q }); g.handle(A, { t: 'answer', v: QF[q].ans }, t); g.handle(C, { t: 'answer', v: q < 2 ? QF[q].ans : (QF[q].ans + 1) % 4 }, t); h({ t: 'reveal' }); }
const before = g.s.players[ids[0]].score; h({ t: 'finalize5' });
assert.deepEqual(g.s.r5grid[0].per, ['TT', 'TT', 'TF', 'TF', 'TF', 'TF', 'TF']); assert.equal(g.s.players[ids[0]].score, before + 20);
// views hide secrets
const vp = g.view(A, t); assert(!('pairs' in vp) && !vp.bank);
h({ t: 'round', n: 4 }); h({ t: 'openQ', qi: 0 }); assert.equal(g.view(A, t).cq.ans, undefined); assert.equal(g.view(H, t).cq.ans, (await import('../src/questions.js')).default.guess[0].ans);
// finalize6
h({ t: 'finalize6' }); assert.equal(g.s.finalists.length, 4);

// ---- host flow safety, solo players, two-note guide, finale winner ----
{
  const g3 = new Game(); const H3 = { role: 'host' }; g3.hello(H3, { role: 'host', pin: '7747' }); const P3 = { role: 'presenter' }; g3.hello(P3, { role: 'presenter', pin: '7747' });
  const pl = ['A', 'B', 'C', 'D', 'E'].map((n) => { const m = { role: null, pid: null }; g3.hello(m, { role: 'player', realName: n, gameName: n }); return m; });
  const pid = pl.map((x) => x.pid); const hh = (m) => g3.handle(H3, m, 5000);
  // odd number of players: everyone is placed, the last one plays solo
  hh({ t: 'autopair', kind: 'teams', all: true });
  assert.equal(g3.s.teams.flat().length, 5); assert.equal(g3.s.teams.filter((t) => t.length === 1).length, 1);
  hh({ t: 'autopair', kind: 'pairs', all: true }); assert.equal(g3.s.pairs.flat().length, 5);
  // a teammate's photo is visible on your phone, a stranger's is not
  g3.photos = new Set(['a', 'b', 'c', 'd', 'e']);
  const t0 = g3.s.teams.find((t) => t.length === 2); const meP = pl.find((x) => x.pid === t0[0]); const otherId = pid.find((x) => !t0.includes(x));
  const vv = g3.view(meP, 1).players; assert(vv.find((p) => p.id === t0[1]).photo); assert(!vv.find((p) => p.id === otherId).photo);
  // round 1: a solo player scores alone, a double "Correct" scores once
  const solo = g3.s.teams.find((t) => t.length === 1)[0]; const sm = pl.find((x) => x.pid === solo);
  hh({ t: 'round', n: 1 }); hh({ t: 'intro', v: false }); hh({ t: 'tile', c: 0, i: 0 }); assert(!hh({ t: 'tile', c: 0, i: 1 })); // second tile refused while a question is open
  g3.handle(sm, { t: 'buzz' }, 5000); assert(hh({ t: 'judge', ok: true })); assert(!hh({ t: 'judge', ok: true }));
  assert.equal(g3.s.players[solo].score, 10);
  hh({ t: 'closeQ' });
  // double-tapping "Next round" / "Next question" cannot skip ahead
  assert(hh({ t: 'round', n: 2, from: 1 })); assert(!hh({ t: 'round', n: 3, from: 1 })); assert.equal(g3.s.round, 2);
  assert(hh({ t: 'openQ', qi: 0, from: -1 })); assert(!hh({ t: 'openQ', qi: 1, from: -1 })); assert.equal(g3.s.qi, 0);
  // a refused action does not use up an Undo step
  const depth = g3.undo.length; hh({ t: 'openQ', qi: 1, from: -1 }); assert.equal(g3.undo.length, depth);
  // round 4: one winner per question
  hh({ t: 'round', n: 4, from: 2 }); hh({ t: 'openQ', qi: 0, from: -1 }); g3.handle(pl[0], { t: 'answer', v: '5' }, 5000); hh({ t: 'reveal' });
  assert(hh({ t: 'award', pid: pid[0] })); assert(!hh({ t: 'award', pid: pid[1] })); assert.equal(g3.s.players[pid[0]].score, 10 + (pid[0] === solo ? 10 : 0));
  // round 5: a solo player is scored on their own
  hh({ t: 'round', n: 5, from: 4 }); hh({ t: 'intro', v: false }); hh({ t: 'openQ', qi: 0, from: -1 });
  const sp = g3.s.pairs.findIndex((t) => t.length === 1); const sp1 = pl.find((x) => x.pid === g3.s.pairs[sp][0]);
  g3.handle(sp1, { t: 'answer', v: 0 }, 5000); hh({ t: 'reveal' }); hh({ t: 'r5partners', i: sp });
  const rm = g3.view(sp1, 1).r5me; assert(rm && rm.solo && rm.partner === null);
  hh({ t: 'r5answers', i: sp }); assert(g3.view(sp1, 1).r5me.rows.length > 0); assert.equal(g3.view(P3, 1).r5.show.names.length, 1);
  // round 6 has two separate notes; the host can show one at a time; round 7 winner
  hh({ t: 'round', n: 6, from: 5 }); assert.equal(g3.view(H3, 1).notes.length, 2);
  hh({ t: 'guide', v: 1 }); const gv = g3.view(P3, 1); assert(gv.guideOpen && gv.guideIdx === 1 && gv.guide.startsWith('(ii)') && gv.guideN === 2);
  hh({ t: 'guide', v: 0 }); assert(g3.view(P3, 1).guide.startsWith('(i)')); hh({ t: 'guide', v: false }); assert(!g3.view(P3, 1).guideOpen);
  hh({ t: 'round', n: 7, from: 6 }); assert.equal(g3.view(P3, 1).winner, null); assert(hh({ t: 'winner', pid: pid[2] }));
  assert.equal(g3.view(P3, 1).winner, pid[2]); assert.equal(g3.view(pl[0], 1).winner, pid[2]); hh({ t: 'winner', pid: null }); assert.equal(g3.view(P3, 1).winner, null);
}

// ---- team board: solo, clear, and nobody left out of Round 5 ----
{
  const g4 = new Game(); const H4 = { role: 'host' }; g4.hello(H4, { role: 'host', pin: '7747' }); const hh = (m) => g4.handle(H4, m, 9000);
  const pl = ['A', 'B', 'C', 'D', 'E'].map((n) => { const m = { role: null, pid: null }; g4.hello(m, { role: 'player', realName: n, gameName: n }); return m; }); const id = pl.map((x) => x.pid);
  hh({ t: 'team', kind: 'pairs', ids: [id[0], id[1]] }); hh({ t: 'team', kind: 'pairs', ids: [id[0], id[2]] }); // re-pairing A leaves B on their own
  assert.deepEqual(g4.s.pairs.map((t) => t.length).sort(), [1, 2]);
  hh({ t: 'solo', kind: 'pairs', pid: id[2] }); assert(g4.s.pairs.some((t) => t.length === 1 && t[0] === id[2])); assert(!g4.s.pairs.some((t) => t.includes(id[0]) && t.includes(id[2])));
  hh({ t: 'clearteams', kind: 'pairs' }); assert.equal(g4.s.pairs.length, 0);
  // "pair the waiting players" never undoes a player the host put on their own
  hh({ t: 'clearteams', kind: 'pairs' }); hh({ t: 'solo', kind: 'pairs', pid: id[4] }); hh({ t: 'autopair', kind: 'pairs' });
  assert(g4.s.pairs.some((t) => t.length === 1 && t[0] === id[4])); assert.equal(g4.s.pairs.flat().length, 5);
  hh({ t: 'clearteams', kind: 'pairs' }); hh({ t: 'team', kind: 'pairs', ids: [id[0], id[1]] }); hh({ t: 'round', n: 5 }); hh({ t: 'intro', v: false }); hh({ t: 'openQ', qi: 0, from: -1 });
  assert.equal(g4.s.pairs.flat().length, 5); assert.equal(g4.s.pairs.filter((t) => t.length === 1).length, 3); // C, D, E each play as a team of one
  const late = { role: null, pid: null }; g4.hello(late, { role: 'player', realName: 'F', gameName: 'F' }); g4.handle(late, { t: 'answer', v: 0 }, 9000);
  assert(g4.s.pairs.some((t) => t.length === 1 && t[0] === late.pid));
}
// round 1: a player judged wrong cannot buzz again on the same question; a teammate still can
{
  const g5 = new Game(); const H5 = { role: 'host' }; g5.hello(H5, { role: 'host', pin: '7747' }); const hh = (m) => g5.handle(H5, m, 7000);
  const pl = ['A', 'B', 'C'].map((n) => { const m = { role: null, pid: null }; g5.hello(m, { role: 'player', realName: n, gameName: n }); return m; });
  hh({ t: 'team', kind: 'teams', ids: [pl[0].pid, pl[1].pid] }); hh({ t: 'round', n: 1 }); hh({ t: 'intro', v: false }); hh({ t: 'tile', c: 0, i: 0 });
  g5.handle(pl[0], { t: 'buzz' }, 7000); hh({ t: 'judge', ok: false });
  assert(!g5.handle(pl[0], { t: 'buzz' }, 7000)); assert.equal(g5.view(pl[0], 7000).myWrong, true);
  assert(g5.handle(pl[1], { t: 'buzz' }, 7000)); assert.deepEqual(g5.s.buzz, [pl[1].pid]);
  hh({ t: 'closeQ' }); hh({ t: 'tile', c: 0, i: 1 }); assert(g5.handle(pl[0], { t: 'buzz' }, 7000)); // new question: everyone is back in
}
// round 5: a solo player gets +10 per right answer and 0 per wrong answer, never a minus
{
  const g6 = new Game(); const H6 = { role: 'host' }; g6.hello(H6, { role: 'host', pin: '7747' }); const hh = (m) => g6.handle(H6, m, 8000);
  const pl = ['A', 'B', 'C'].map((n) => { const m = { role: null, pid: null }; g6.hello(m, { role: 'player', realName: n, gameName: n }); return m; });
  hh({ t: 'team', kind: 'pairs', ids: [pl[0].pid, pl[1].pid] }); hh({ t: 'round', n: 5 }); hh({ t: 'intro', v: false }); hh({ t: 'openQ', qi: 0, from: -1 });
  const wrong = (Q0) => (Q0 + 1) % 4; const Q = (await import('../src/questions.js')).default;
  g6.handle(pl[2], { t: 'answer', v: wrong(Q.film[0].ans) }, 8000); g6.handle(pl[0], { t: 'answer', v: wrong(Q.film[0].ans) }, 8000); g6.handle(pl[1], { t: 'answer', v: wrong(Q.film[0].ans) }, 8000);
  const si = g6.s.pairs.findIndex((t) => t.length === 1), pi = g6.s.pairs.findIndex((t) => t.length === 2);
  assert(g6.r5team(si).rows.every((r) => r.pt >= 0)); assert.equal(g6.r5team(si).rows[0].pt, 0); assert.equal(g6.r5team(pi).rows[0].pt, -10); // pair both wrong: -10, solo wrong: 0
  hh({ t: 'openQ', qi: 1, from: 0 }); g6.handle(pl[2], { t: 'answer', v: Q.film[1].ans }, 8000); assert.equal(g6.r5team(si).rows[1].pt, 10);
}
// finale: finalists get helpers (players who are out), one helper per finalist
{
  const g7 = new Game(); const H7 = { role: 'host' }; g7.hello(H7, { role: 'host', pin: '7747' }); const P7 = { role: 'presenter' }; g7.hello(P7, { role: 'presenter', pin: '7747' }); const hh = (m) => g7.handle(H7, m, 9500);
  const pl = ['A', 'B', 'C', 'D', 'E', 'F'].map((n) => { const m = { role: null, pid: null }; g7.hello(m, { role: 'player', realName: n, gameName: n }); return m; }); const id = pl.map((x) => x.pid);
  hh({ t: 'finalist', pid: id[0], v: true }); hh({ t: 'finalist', pid: id[1], v: true });
  hh({ t: 'round', n: 7 }); assert.deepEqual(g7.view(P7, 1).helpers, {});
  hh({ t: 'helper', fid: id[0], hid: id[5] }); assert.deepEqual(g7.view(P7, 1).helpers, {}); assert.equal(g7.view(P7, 1).helpersOn, false); // nothing shows until the guide is opened
  hh({ t: 'guide', v: 0 }); assert.equal(g7.view(P7, 1).helpersOn, true); hh({ t: 'clearhelpers' });
  assert(hh({ t: 'helper', fid: id[0], hid: id[2] })); assert(hh({ t: 'helper', fid: id[1], hid: id[2] })); // C moves to B: one helper, one finalist
  assert.deepEqual(g7.view(P7, 1).helpers, { [id[1]]: id[2] }); assert(!hh({ t: 'helper', fid: id[0], hid: id[0] }));
  hh({ t: 'autohelpers' }); const hv = g7.view(pl[3], 1).helpers; assert.equal(Object.keys(hv).length, 2); assert.equal(hv[id[1]], id[2]); assert(![id[0], id[1]].includes(hv[id[0]]));
  hh({ t: 'helper', fid: id[1], hid: null }); assert(!g7.view(P7, 1).helpers[id[1]]); hh({ t: 'clearhelpers' }); assert.deepEqual(g7.view(P7, 1).helpers, {});
  hh({ t: 'helper', fid: id[0], hid: id[4] }); hh({ t: 'round', n: 6, from: 7 }); assert.deepEqual(g7.view(P7, 1).helpers, {}); // only shown in the Finale
}
// the host's question list remembers which questions were revealed (rounds 2-5)
{
  const g8 = new Game(); const H8 = { role: 'host' }; g8.hello(H8, { role: 'host', pin: '7747' }); const p8 = { role: null, pid: null }; g8.hello(p8, { role: 'player', realName: 'Z', gameName: 'Z' }); const hh = (m) => g8.handle(H8, m, 9700);
  hh({ t: 'round', n: 2 }); hh({ t: 'openQ', qi: 0 }); assert.deepEqual(g8.view(H8, 1).asked, []); hh({ t: 'reveal' }); hh({ t: 'openQ', qi: 3 }); hh({ t: 'reveal' }); hh({ t: 'openQ', qi: 1 });
  assert.deepEqual(g8.view(H8, 1).asked, [0, 3]); hh({ t: 'round', n: 3, from: 2 }); assert.deepEqual(g8.view(H8, 1).asked, []); hh({ t: 'round', n: 2, from: 3 }); assert.deepEqual(g8.view(H8, 1).asked, [0, 3]); // remembered per round
}
// undo keeps late joiners; kicked phones are told; no minus in Round 1; +10s after time is up
{
  const g9 = new Game(); const H9 = { role: 'host' }; g9.hello(H9, { role: 'host', pin: '7747' }); const hh = (m, at = 1000) => g9.handle(H9, m, at);
  const join = (n) => { const m = { role: null, pid: null }; g9.hello(m, { role: 'player', realName: n, gameName: n }); return m; };
  const a = join('A'), b = join('B');
  hh({ t: 'round', n: 1 }); const late = join('Late'); hh({ t: 'undo' }); assert.equal(g9.s.round, 0); assert(g9.s.players[late.pid]);
  hh({ t: 'kick', pid: b.pid }); assert.deepEqual(g9.view(b, 1), { t: 'gone' });
  const again = join('B'); hh({ t: 'undo' }); assert(g9.s.players[b.pid] && !g9.s.players[again.pid]); // undoing a kick never leaves two of them
  hh({ t: 'team', kind: 'teams', ids: [a.pid, b.pid] }); hh({ t: 'round', n: 1 }); hh({ t: 'tile', c: 0, i: 4 }); g9.handle(a, { t: 'buzz' }, 1000); hh({ t: 'judge', ok: false });
  assert.equal(g9.s.players[a.pid].score, 0); assert.equal(g9.s.players[b.pid].score, 0); assert.equal(g9.s.players[late.pid].score, 0);
  hh({ t: 'round', n: 2 }); hh({ t: 'openQ', qi: 0 }); const after = g9.s.timer.endsAt + 60000; hh({ t: 'timer', op: 'add', ms: 10000 }, after); assert.equal(g9.s.timer.endsAt, after + 10000); assert(g9.canAnswer(after + 9000));
}
// finale puzzle: title slide first, then the puzzle; only the host ever gets the answer, phones get the puzzle when it starts
{
  const g10 = new Game(); const H = { role: 'host' }, P = { role: 'presenter' }, p = { role: null, pid: null }; g10.hello(H, { role: 'host', pin: '7747' }); g10.hello(P, { role: 'presenter', pin: '7747' }); g10.hello(p, { role: 'player', realName: 'Z', gameName: 'Z' });
  g10.handle(H, { t: 'round', n: 7 }, 1); assert(!g10.view(P, 1).puzzle); assert(g10.view(H, 1).puzzle.answer);
  g10.handle(H, { t: 'intro', v: false }, 1); assert(g10.view(P, 1).puzzle.title); assert.equal(g10.view(P, 1).puzzle.answer, undefined); assert(g10.view(p, 1).puzzle.facts.length); assert.equal(g10.view(p, 1).puzzle.answer, undefined);
}
// Blind Date pairs cannot be changed once an answer has been revealed
{
  const g11 = new Game(); const H = { role: 'host' }; g11.hello(H, { role: 'host', pin: '7747' }); const hh = (m) => g11.handle(H, m, 1);
  const id = ['A', 'B', 'C', 'D'].map((n) => { const p = { role: null, pid: null }; g11.hello(p, { role: 'player', realName: n, gameName: n }); return p.pid; });
  hh({ t: 'round', n: 5 }); hh({ t: 'team', kind: 'pairs', ids: [id[0], id[1]] }); hh({ t: 'openQ', qi: 0 }); assert(hh({ t: 'autopair', kind: 'pairs', all: true })); // still open before the reveal
  hh({ t: 'reveal' }); const before = JSON.stringify(g11.s.pairs);
  for (const m of [{ t: 'team', ids: [id[0], id[2]] }, { t: 'unteam', i: 0 }, { t: 'autopair', all: true }, { t: 'solo', pid: id[0] }, { t: 'clearteams' }]) assert(!hh({ ...m, kind: 'pairs' }), m.t);
  assert.equal(JSON.stringify(g11.s.pairs), before); assert(g11.view(H, 1).pairsLocked);
  assert(hh({ t: 'team', kind: 'teams', ids: [id[0], id[2]] })); // Round 1 teams are not affected
  hh({ t: 'round', n: 6 }); assert(!hh({ t: 'clearteams', kind: 'pairs' })); hh({ t: 'reset' }); assert(!g11.view(H, 1).pairsLocked);
}
console.log('sim ok');
