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
h({ t: 'guide', v: true }); assert(g.view(P, t).guideOpen && g.view(P, t).guide.includes('revives')); assert(g.view(H, t).guide);
h({ t: 'guide', v: false }); assert(!g.view(P, t).guideOpen && !g.view(P, t).guide);
// round 1
h({ t: 'team', kind: 'teams', ids: [ids[0], ids[1]] }); h({ t: 'round', n: 1 }); h({ t: 'tile', c: 0, i: 2 });
assert(g.handle(A, { t: 'buzz' }, t)); assert(!g.handle(A, { t: 'buzz' }, t)); g.handle(C, { t: 'buzz' }, t);
h({ t: 'judge', ok: true });
assert.equal(g.s.players[ids[0]].score, 30); assert.equal(g.s.players[ids[1]].score, 30); // correct answer: points go to the player and their partner
// round 2
h({ t: 'round', n: 2 }); h({ t: 'openQ', qi: 1 });
g.handle(A, { t: 'answer', v: true }, t); g.handle(B, { t: 'answer', v: false }, t); h({ t: 'reveal' });
assert.equal(g.s.players[ids[0]].score, 40); assert.deepEqual(g.s.last.wrong, [ids[1]]);
// round 3: elimination
h({ t: 'round', n: 3 }); h({ t: 'openQ', qi: 0 });
g.handle(A, { t: 'answer', v: 'a' }, t); g.handle(B, { t: 'answer', v: 'b' }, t); h({ t: 'reveal' });
assert(g.s.players[ids[1]].elim && !g.s.players[ids[0]].elim);
h({ t: 'round', n: 4 }); assert(!g.s.players[ids[1]].elim); h({ t: 'undo' }); assert(g.s.players[ids[1]].elim); // eliminated in round 3 only
h({ t: 'undo' }); assert(!g.s.players[ids[1]].elim);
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
