import { Game } from '../src/game.js';
import assert from 'node:assert';
const g = new Game(); let t = 1000;
const mk = (n) => { const m = { role: null, pid: null }; g.hello(m, { role: 'player', realName: n, gameName: n }); return m; };
const A = mk('A'), B = mk('B'), C = mk('C'), D = mk('D');
const H = { role: 'host' }; assert(g.hello(H, { role: 'host', pin: '7747' }) && H.role === 'host');
assert(g.hello({}, { role: 'host', pin: '0000' }).err === 'badpin');
const h = (m) => g.handle(H, m, t);
const ids = [A, B, C, D].map((x) => x.pid);
// round 1
h({ t: 'team', kind: 'teams', ids: [ids[0], ids[1]] }); assert(!h({ t: 'team', kind: 'teams', ids: [ids[1], ids[2]] })); assert(!h({ t: 'team', kind: 'teams', ids: [ids[2], ids[2], ids[3]] }) || g.s.teams.length === 2); h({ t: 'unteam', kind: 'teams', i: 1 }); h({ t: 'team', kind: 'teams', ids: [ids[2]] }); assert.deepEqual(g.teamOf(ids[2]), [ids[2]]); h({ t: 'unteam', kind: 'teams', i: 1 }); h({ t: 'round', n: 1 }); h({ t: 'tile', c: 0, i: 2 });
assert(g.handle(A, { t: 'buzz' }, t)); assert(!g.handle(A, { t: 'buzz' }, t)); g.handle(C, { t: 'buzz' }, t);
h({ t: 'judge', ok: true });
assert.equal(g.s.players[ids[0]].score, 30); assert.equal(g.s.players[ids[1]].score, 30);
// close / reset / replay guard
h({ t: 'closeQ' }); assert.equal(g.s.q, null); assert.equal(g.view(A, t).cq, null);
h({ t: 'tile', c: 0, i: 2 }); assert.equal(g.s.q.done, true); assert(!g.handle(C, { t: 'buzz' }, t)); assert(!h({ t: 'judge', ok: true }));
assert.equal(g.s.players[ids[0]].score, 30); assert.equal(g.view(A, t).cq.a !== undefined, true);
h({ t: 'closeQ' }); h({ t: 'resetQ' }); assert.deepEqual(g.s.used, {}); h({ t: 'tile', c: 0, i: 2 }); assert(g.s.q.done !== true && g.s.open);
h({ t: 'closeQ' });
// round 2
h({ t: 'round', n: 2 }); h({ t: 'openQ', qi: 1 });
g.handle(A, { t: 'answer', v: true }, t); g.handle(B, { t: 'answer', v: false }, t); h({ t: 'reveal' });
assert.equal(g.s.players[ids[0]].score, 40); assert.deepEqual(g.s.last.wrong, [ids[1]]);
// round 3: elimination
h({ t: 'round', n: 3 }); assert(g.s.intro && g.view(A, t).intro && g.view(A, t).rules.length); h({ t: 'openQ', qi: 0 });
g.handle(A, { t: 'answer', v: 'a' }, t); g.handle(B, { t: 'answer', v: 'b' }, t); h({ t: 'reveal' });
assert(g.s.players[ids[1]].elim && !g.s.players[ids[0]].elim);
h({ t: 'undo' }); assert(!g.s.players[ids[1]].elim);
h({ t: 'openQ', qi: 0 }); g.handle(B, { t: 'answer', v: 'b' }, t); h({ t: 'reveal' }); assert(g.s.players[ids[1]].elim && !g.s.intro);
h({ t: 'round', n: 4 }); assert(!g.s.players[ids[1]].elim); h({ t: 'startRound' }); assert(!g.s.intro); h({ t: 'round', n: 3 });
// round 5 pairs
h({ t: 'round', n: 5 }); h({ t: 'team', kind: 'pairs', ids: [ids[0], ids[2]] });
for (let q = 0; q < 5; q++) { h({ t: 'openQ', qi: q }); g.handle(A, { t: 'answer', v: 1 }, t); g.handle(C, { t: 'answer', v: q < 2 ? 1 : 0 }, t); h({ t: 'reveal' }); }
const before = g.s.players[ids[0]].score; h({ t: 'finalize5' });
assert.deepEqual(g.s.r5grid[0].per, ['TT', 'TT', 'TF', 'TF', 'TF']); assert.equal(g.s.players[ids[0]].score, before + 20);
// views hide secrets
const vp = g.view(A, t); assert(!('pairs' in vp) && !vp.bank);
h({ t: 'round', n: 4 }); h({ t: 'openQ', qi: 0 }); assert.equal(g.view(A, t).cq.ans, undefined); assert.equal(g.view(H, t).cq.ans, 379);
// finalize6
h({ t: 'finalize6' }); assert.equal(g.s.finalists.length, 4);
console.log('sim ok');
